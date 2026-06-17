#!/usr/bin/env node
// kb-update — 人手写补条目:新增 --add / 追加提示 --append / 标失效 --mark-broken
// 升「已验证」不在这里(走 kb-promote 人工门);自动闭环写候选用 kb-stage
// 用法:
//   新增:   node kb-update.mjs --add --id map-x --kind api --unity U.X --laya Laya.X --category math --source laya-types [--note "说明"]
//   追加:   node kb-update.mjs --append map-x --note "坑:单位是毫秒"
//   标失效: node kb-update.mjs --mark-broken map-x --note "真值第12帧对不上,原因:..."
import { execSync } from 'node:child_process';
import { parseArgs, info, fail } from '../_lib/common.mjs';
import { loadEntries, findById, saveEntry, appendEntry, appendHistory, VALID_KIND, VALID_SOURCE } from './lib.mjs';

const args = parseArgs(process.argv.slice(2));
const root = args.root || process.cwd();

function reindex() {
  try { execSync(`node "${new URL('./kb-index.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')}" --root "${root}"`, { stdio: 'inherit' }); }
  catch { info('[warn] kb-index 重建失败,请手动运行'); }
}

if (args.add) {
  for (const k of ['id', 'kind', 'category', 'source']) if (!args[k]) fail(`--add 缺少必填参数 --${k}`);
  if (!VALID_KIND.includes(args.kind)) fail(`kind 必须是 ${VALID_KIND.join('|')}`);
  if (!VALID_SOURCE.includes(args.source)) fail(`source 必须是 ${VALID_SOURCE.join('|')}`);
  if (args.kind === 'api' && (!args.unity || !args.laya)) fail('api 条目必填 --unity 与 --laya');
  if (args.kind === 'feature' && (!args.unity_feature || !args.laya_impl)) fail('feature 条目必填 --unity_feature 与 --laya_impl');
  const entries = loadEntries(root);
  if (findById(entries, args.id)) fail(`条目 ${args.id} 已存在,改用 --append 或 kb-edit`);
  const entry = {
    fm: {
      id: args.id, kind: args.kind,
      unity: args.unity, unity_feature: args.unity_feature,
      laya: args.laya, laya_impl: args.laya_impl ? String(args.laya_impl).split('|').map(s => s.trim()) : undefined,
      category: args.category,
      status: 'guessed',            // 新增一律从「猜测」起步,升级走真值验证 + kb-promote
      source: args.source,
      links: args.links ? String(args.links).split(',').map(s => s.trim()) : undefined,
    },
    body: `## 对应\n${args.note || '(待补充)'}\n## 坑\n- (待补充)\n## 示例\n(待补充)\n## 历史\n- ${new Date().toISOString().slice(0, 10)} 初建(guessed, 来源=${args.source})`,
  };
  const file = appendEntry(root, args.category, entry);
  info(`✓ 新增条目 ${args.id} → ${file}(status=guessed,验证通过后经 kb-promote 升 verified)`);
  reindex();
} else if (args.append) {
  if (!args.note) fail('--append 需要 --note "要追加的提示/坑"');
  const entries = loadEntries(root);
  const entry = findById(entries, args.append);
  if (!entry) fail(`条目 ${args.append} 不存在`);
  if (/^## 坑/m.test(entry.body)) entry.body = entry.body.replace(/(## 坑[^\n]*\n)/, `$1- ${args.note}\n`);
  else entry.body += `\n## 坑\n- ${args.note}`;
  appendHistory(entry, `追加提示: ${args.note}`);
  saveEntry(entry);
  info(`✓ 已向 ${args.append} 追加提示并记历史`);
  reindex();
} else if (args['mark-broken']) {
  const entries = loadEntries(root);
  const entry = findById(entries, args['mark-broken']);
  if (!entry) fail(`条目 ${args['mark-broken']} 不存在`);
  entry.fm.status = 'broken';
  appendHistory(entry, `标失效: ${args.note || '(未填原因 —— 请补)'}`);
  saveEntry(entry);
  info(`✓ ${args['mark-broken']} 已标 broken(负面知识保留,不删)`);
  reindex();
} else {
  fail('用法: --add | --append <id> --note "…" | --mark-broken <id> --note "原因"');
}
