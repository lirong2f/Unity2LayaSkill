// tools/_lib/common.mjs — 全部命令行工具共用的确定性基础函数(零外部依赖)
import fs from 'node:fs';
import path from 'node:path';

/* ---------- 命令行参数 ---------- */
// parseArgs(['--config','x.json','--force','pos']) → { _: ['pos'], config: 'x.json', force: true }
export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq > -1) { out[a.slice(2, eq)] = a.slice(eq + 1); continue; }
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { out[key] = next; i++; }
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

/* ---------- JSON / 文件 ---------- */
export function readJson(file) {
  // 剥 UTF-8 BOM:Windows 记事本/PowerShell 写的文件常带,JSON.parse 不容忍
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
}
export function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
}
export function readText(file) { return fs.readFileSync(file, 'utf8').replace(/^﻿/, ''); }
export function writeText(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, 'utf8');
}
export function exists(p) { return p != null && p !== '' && fs.existsSync(p); }

// 递归列文件(返回绝对路径),exts 形如 ['.cs'];skipDirs 命中即剪枝
export function walk(dir, exts = null, skipDirs = ['node_modules', '.git', 'Library', 'Temp', 'obj', 'bin', 'dist']) {
  const out = [];
  if (!exists(dir)) return out;
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, ent.name);
      if (ent.isDirectory()) {
        if (!skipDirs.includes(ent.name)) stack.push(full);
      } else if (!exts || exts.includes(path.extname(ent.name).toLowerCase())) {
        out.push(full);
      }
    }
  }
  return out.sort();
}

/* ---------- YAML 子集解析(够解析 porting-task.yaml;不支持锚点/多行字符串) ---------- */
function parseScalar(raw) {
  let s = raw.trim();
  if (s === '' || s === '~' || s === 'null') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) return s.slice(1, -1);
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return splitTopLevel(inner, ',').map(parseScalar);
  }
  if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(s)) return Number(s);
  return s;
}
// 按分隔符切分,但跳过引号内的分隔符
function splitTopLevel(s, sep) {
  const parts = []; let cur = '', q = null;
  for (const ch of s) {
    if (q) { cur += ch; if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if (ch === sep) { parts.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}
// 去掉行内注释(# 前必须有空白,且不在引号内)
function stripComment(line) {
  let q = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") { q = ch; continue; }
    if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
}
export function parseYaml(text) {
  const lines = text.split(/\r?\n/)
    .map(l => stripComment(l))
    .filter(l => l.trim() !== '' && l.trim() !== '---');
  let idx = 0;
  function indentOf(l) { return l.length - l.trimStart().length; }
  function parseBlock(indent) {
    // 列表块
    if (idx < lines.length && lines[idx].trim().startsWith('- ') && indentOf(lines[idx]) === indent) {
      const arr = [];
      while (idx < lines.length && indentOf(lines[idx]) === indent && lines[idx].trim().startsWith('- ')) {
        arr.push(parseScalar(lines[idx].trim().slice(2)));
        idx++;
      }
      return arr;
    }
    // 映射块
    const obj = {};
    while (idx < lines.length) {
      const line = lines[idx];
      const ind = indentOf(line);
      if (ind < indent) break;
      if (ind > indent) { idx++; continue; } // 容错:意外缩进
      const m = line.trim().match(/^([^:]+):(.*)$/);
      if (!m) { idx++; continue; }
      const key = m[1].trim().replace(/^["']|["']$/g, '');
      const rest = m[2];
      idx++;
      if (rest.trim() === '') {
        // 嵌套块
        const childIndent = idx < lines.length ? indentOf(lines[idx]) : indent;
        obj[key] = childIndent > indent ? parseBlock(childIndent) : null;
      } else {
        obj[key] = parseScalar(rest);
      }
    }
    return obj;
  }
  return parseBlock(lines.length ? indentOf(lines[0]) : 0);
}
export function readYaml(file) { return parseYaml(readText(file)); }

/* ---------- 知识库条目(带头部元信息的结构化文本) ---------- */
// 一个 .md 文件可含多个条目;约定:条目正文内不得出现行首 "---"
// 结构: ---\n<frontmatter>\n---\n<body>\n---\n<frontmatter>\n---\n<body>...
export function parseEntries(text, file = '') {
  const parts = text.split(/^---\s*$/m);
  const entries = [];
  // parts[0] 是文件头(通常为空),之后 奇数=frontmatter 偶数=body
  for (let i = 1; i < parts.length; i += 2) {
    const fmText = parts[i];
    const body = (parts[i + 1] || '').replace(/^\n/, '').replace(/\s+$/, '');
    const fm = parseYaml(fmText);
    if (!fm || !fm.id) continue;
    entries.push({ fm, body, file });
  }
  return entries;
}
export function serializeEntry(entry) {
  const fmKeys = ['id', 'kind', 'unity', 'unity_feature', 'laya', 'laya_impl', 'category', 'status', 'source', 'verified_by', 'links'];
  let fm = '';
  for (const k of fmKeys) {
    if (entry.fm[k] === undefined || entry.fm[k] === null) continue;
    const v = entry.fm[k];
    fm += Array.isArray(v) ? `${k}: [${v.join(', ')}]\n` : `${k}: ${v}\n`;
  }
  // 未列入白名单的额外字段照写(如候选的 machine_verdict)
  for (const k of Object.keys(entry.fm)) {
    if (fmKeys.includes(k) || entry.fm[k] === undefined || entry.fm[k] === null) continue;
    const v = entry.fm[k];
    fm += Array.isArray(v) ? `${k}: [${v.join(', ')}]\n` : `${k}: ${v}\n`;
  }
  return `---\n${fm}---\n${entry.body}\n`;
}

/* ---------- 路径约定(相对仓库根) ---------- */
export function repoRoot() {
  // 以本文件位置定位仓库根: tools/_lib/common.mjs → ../../
  return path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
}
export const PATHS = {
  knowledge: 'knowledge',
  mappings: 'knowledge/mappings',
  candidates: 'knowledge/_candidates',
  decisions: 'knowledge/decisions',
  index: 'knowledge/INDEX.md',
  mirror: 'knowledge/mappings.json',
  oracles: 'oracles',
  reports: 'reports',
  envReport: 'reports/env-report.json',
  validationReport: 'reports/validation-report.json',
  manifest: 'reports/port-manifest.json',
  status: 'reports/STATUS.md',
  humanQueue: 'reports/human-verify-queue.md',
};

/* ---------- 其它 ---------- */
export function today() {
  // 确定性注记:时间戳只用于溯源记录,不参与任何判定
  return new Date().toISOString().slice(0, 10);
}
export function nowIso() { return new Date().toISOString(); }
export function fail(msg, code = 1) {
  console.error(`[error] ${msg}`);
  process.exit(code);
}
export function info(msg) { console.log(msg); }
