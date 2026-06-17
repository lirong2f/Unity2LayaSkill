#!/usr/bin/env node
// kb-validate — 知识库静态检查:结构约定 / 断链 / 证据 / 孤儿(技能与持续集成调用)
// 用法: node kb-validate.mjs [--root <仓库根>] [--json]
// 退出码: 0=全部合法  1=有违规
import { parseArgs, info } from '../_lib/common.mjs';
import { loadEntries, loadCandidates, VALID_STATUS, VALID_SOURCE, VALID_KIND } from './lib.mjs';

const args = parseArgs(process.argv.slice(2));
const root = args.root || process.cwd();
const entries = loadEntries(root);
const issues = [];
const ids = new Set(entries.map(e => e.fm.id));

for (const e of entries) {
  const f = e.fm; const where = `${f.id} (${e.file})`;
  // 必填字段
  if (!f.kind) issues.push({ id: f.id, rule: 'required', msg: `${where}: 缺 kind` });
  else if (!VALID_KIND.includes(f.kind)) issues.push({ id: f.id, rule: 'enum', msg: `${where}: kind=${f.kind} 非法(${VALID_KIND.join('|')})` });
  if (!f.status) issues.push({ id: f.id, rule: 'required', msg: `${where}: 缺 status` });
  else if (!VALID_STATUS.includes(f.status)) issues.push({ id: f.id, rule: 'enum', msg: `${where}: status=${f.status} 非法(${VALID_STATUS.join('|')})` });
  if (!f.source) issues.push({ id: f.id, rule: 'required', msg: `${where}: 缺 source(知识来源阶梯必标)` });
  else if (!VALID_SOURCE.includes(f.source)) issues.push({ id: f.id, rule: 'enum', msg: `${where}: source=${f.source} 非法(${VALID_SOURCE.join('|')})` });
  if (!f.category) issues.push({ id: f.id, rule: 'required', msg: `${where}: 缺 category` });
  if (f.kind === 'api' && (!f.unity || !f.laya)) issues.push({ id: f.id, rule: 'required', msg: `${where}: api 条目须有 unity 与 laya` });
  if (f.kind === 'feature' && (!f.unity_feature || !f.laya_impl)) issues.push({ id: f.id, rule: 'required', msg: `${where}: feature 条目须有 unity_feature 与 laya_impl` });
  // 已验证必须挂证据溯源(§9 命门)
  if (f.status === 'verified' && !f.verified_by) issues.push({ id: f.id, rule: 'evidence', msg: `${where}: status=verified 却无 verified_by 证据溯源` });
  // 最危险组合提示:猜测 + 自行推断(不算违规,但响亮警告)
  if (f.status === 'guessed' && f.source === 'inferred') issues.push({ id: f.id, rule: 'warn-weakest', warn: true, msg: `${where}: guessed+inferred(最弱证据,排错优先复查)` });
  // 断链检查:frontmatter links 与 body 内 [[xxx]]
  const linkRefs = [...(f.links || []), ...[...e.body.matchAll(/\[\[([^\]]+)\]\]/g)].map(m => m[1])];
  for (const ref of linkRefs) if (!ids.has(ref)) issues.push({ id: f.id, rule: 'broken-link', msg: `${where}: 链接 [[${ref}]] 指向不存在的条目` });
  // 历史段(状态机流转留痕)
  if (!/## 历史/m.test(e.body)) issues.push({ id: f.id, rule: 'history', warn: true, msg: `${where}: 缺「## 历史」段(状态流转应留痕)` });
}
// 重复 id
const seen = new Set();
for (const e of entries) {
  if (seen.has(e.fm.id)) issues.push({ id: e.fm.id, rule: 'dup-id', msg: `重复 id: ${e.fm.id}` });
  seen.add(e.fm.id);
}
// 候选区结构检查(轻量)
for (const c of loadCandidates(root)) {
  if (!c.fm.candidate_type) issues.push({ id: c.fm.id, rule: 'candidate', warn: true, msg: `${c.fm.id} (${c.file}): 候选缺 candidate_type(new|append|broken|rejected)` });
}

const errors = issues.filter(i => !i.warn);
const warns = issues.filter(i => i.warn);
if (args.json) info(JSON.stringify({ ok: errors.length === 0, errors, warns, total: entries.length }, null, 2));
else {
  for (const i of errors) info(`✗ ${i.msg}`);
  for (const i of warns) info(`⚠ ${i.msg}`);
  info(`检查 ${entries.length} 条:${errors.length} 违规,${warns.length} 警告。`);
}
process.exit(errors.length ? 1 : 0);
