#!/usr/bin/env node
// tools/gate/gate.mjs — 统一质量门禁(npm test 入口)
// 自包含、确定性的四道检查:① 知识库校验 ② 工具文档完整性 ③ 工具语法 smoke ④ 真值回归
// 退出码:0=全过  1=任一失败
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let failed = 0;
const ok = m => console.log(`✓ ${m}`);
const bad = m => { console.error(`✗ ${m}`); failed++; };

function runTool(label, rel, args) {
  try { execFileSync('node', [path.join(root, rel), ...args], { cwd: root, stdio: 'pipe' }); ok(label); }
  catch (e) { bad(`${label}\n  ${((e.stdout || '') + '' + (e.stderr || '')).toString().trim().split('\n').slice(-3).join('\n  ')}`); }
}

// 收集 tools/ 下全部工具 .mjs(排除共享库与本门禁自身)
function walkMjs(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) { if (!['node_modules', 'docs', 'harness', 'probe', 'l3-probe'].includes(e.name)) out.push(...walkMjs(f)); }
    else if (e.name.endsWith('.mjs')) out.push(f);
  }
  return out;
}
const allMjs = walkMjs(path.join(root, 'tools'));
const isLib = f => /[\\/](_lib[\\/]common|kb[\\/]lib)\.mjs$/.test(f);  // 共享库无独立文档;gate 自身已有合规文档,纳入检查
const toolFiles = allMjs.filter(f => !isLib(f));
// 蓝图 §14 工具文档标准章节模板(全部 18 个现有工具文档一致遵守)
const REQUIRED_SECTIONS = ['名称', '用法', '说明', '输入', '输出', '退出码', '确定性', '示例', '失败场景', '版本'];

// ① 知识库静态校验
runTool('① 知识库校验 kb-validate', 'tools/kb/kb-validate.mjs', ['--root', '.']);

// ② 工具文档完整性:每个工具 .mjs 须有同级 docs/<name>.md,且含蓝图 §14 标准章节模板(不只是文件存在)
const docIssues = [];
for (const f of toolFiles) {
  const name = path.basename(f, '.mjs');
  const doc = path.join(path.dirname(f), 'docs', `${name}.md`);
  if (!fs.existsSync(doc)) { docIssues.push(`${name}: 缺 docs/${name}.md`); continue; }
  const txt = fs.readFileSync(doc, 'utf8');
  const miss = REQUIRED_SECTIONS.filter(s => !new RegExp(`^\\*\\*${s}\\*\\*`, 'm').test(txt));  // 行首锚定:章节标题须在行首,正文里的粗体强调不算数(防假阳性)
  if (miss.length) docIssues.push(`${name}: 缺章节 ${miss.join('/')}`);
}
docIssues.length ? bad(`② 工具文档不完整(${docIssues.length}):\n  ${docIssues.join('\n  ')}`)
  : ok(`② 工具文档完整(${toolFiles.length} 份各含 ${REQUIRED_SECTIONS.length} 章节模板,含 gate 门禁)`);

// ③ 工具语法 smoke:每个 .mjs 通过 node --check(含共享库)
const synBad = allMjs.filter(f => { try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); return false; } catch { return true; } })
  .map(f => path.relative(root, f));
synBad.length ? bad(`③ 工具语法错误(${synBad.length}):${synBad.join(', ')}`)
  : ok(`③ 工具语法 smoke 通过(${allMjs.length} 个 .mjs)`);

// ④ 真值回归(自包含,只读 oracles/)
runTool('④ 真值回归 regress', 'tools/regress/regress.mjs', ['--root', '.']);

console.log(`\n门禁结果:${failed ? `✗ ${failed} 项失败` : '✓ 全部通过'}`);
process.exit(failed ? 1 : 0);
