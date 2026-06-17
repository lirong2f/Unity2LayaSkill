#!/usr/bin/env node
// kb-edit — 修改某条已有知识(旧条目错了/要补充时直接改;改完记历史并重新走验证)
// 用法:
//   改字段:  node kb-edit.mjs --id map-vector3 --set laya=Laya.Vector3 [--set source=laya-source] --note "为什么改"
//   改正文:  node kb-edit.mjs --id map-vector3 --section 坑 --append-line "新发现的坑" --note "为什么改"
// 红线:凡实质性修改,状态自动回落 guessed(重新走验证),除非加 --keep-status
import { parseArgs, info, fail } from '../_lib/common.mjs';
import { loadEntries, findById, saveEntry, appendHistory, VALID_SOURCE, VALID_STATUS } from './lib.mjs';
import { execSync } from 'node:child_process';

const args = parseArgs(process.argv.slice(2));
const root = args.root || process.cwd();
if (!args.id) fail('缺 --id');
if (!args.note) fail('缺 --note(必须写清为什么改 —— 修改信息要入历史)');
const entry = findById(loadEntries(root), args.id);
if (!entry) fail(`条目 ${args.id} 不存在`);

const changes = [];
// --set 可重复?parseArgs 不支持重复 key,改为分号分隔: --set "a=1;b=2"
if (args.set) {
  for (const kv of String(args.set).split(';')) {
    const eq = kv.indexOf('=');
    if (eq === -1) fail(`--set 形如 key=value,收到: ${kv}`);
    const k = kv.slice(0, eq).trim(), v = kv.slice(eq + 1).trim();
    if (k === 'source' && !VALID_SOURCE.includes(v)) fail(`source=${v} 非法`);
    if (k === 'status' && !VALID_STATUS.includes(v)) fail(`status=${v} 非法`);
    entry.fm[k] = k === 'links' || k === 'laya_impl' ? v.split(',').map(s => s.trim()) : v;
    changes.push(`${k}=${v}`);
  }
}
if (args['append-line']) {
  const sec = args.section || '坑';
  const re = new RegExp(`(## ${sec}[^\\n]*\\n)`);
  if (re.test(entry.body)) entry.body = entry.body.replace(re, `$1- ${args['append-line']}\n`);
  else entry.body += `\n## ${sec}\n- ${args['append-line']}`;
  changes.push(`正文[${sec}]+1行`);
}
if (!changes.length) fail('没有任何修改(--set 或 --append-line 至少给一个)');

// 实质性修改 → 状态回落 guessed,重新走验证(§9「改完记历史 + 重新走验证」)
const demoted = entry.fm.status === 'verified' && !args['keep-status'];
if (demoted) { entry.fm.status = 'guessed'; entry.fm.verified_by = undefined; }
appendHistory(entry, `kb-edit 修改(${changes.join(', ')}): ${args.note}${demoted ? ' → 状态回落 guessed,待重新验证' : ''}`);
saveEntry(entry);
info(`✓ ${args.id} 已修改(${changes.join(', ')})${demoted ? ';status 已回落 guessed,请重新走真值验证' : ''}`);
try { execSync(`node "${new URL('./kb-index.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')}" --root "${root}"`, { stdio: 'inherit' }); } catch { info('[warn] kb-index 重建失败,请手动运行'); }
