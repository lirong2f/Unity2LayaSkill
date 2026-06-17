#!/usr/bin/env node
// kb-promote — 人工确认后,把候选从暂存区移入正式库(人工门,自动闭环不许调)
// 用法:
//   入库(新增):   node kb-promote.mjs --id cand-foo [--as map-foo] [--verify-evidence oracle-run-xxx]
//   合并进已有:   node kb-promote.mjs --id cand-fix --merge-into map-vector3
//   否决留痕:     node kb-promote.mjs --id cand-bad --reject --reason "重复/方案不对"
import path from 'node:path';
import { parseArgs, info, fail, writeText, exists, readText, parseEntries } from '../_lib/common.mjs';
import { loadCandidates, loadEntries, findById, appendEntry, appendHistory, saveEntry, deleteCandidateFile, decisionsDir, writeEntriesToFile } from './lib.mjs';
import { execSync } from 'node:child_process';

const args = parseArgs(process.argv.slice(2));
const root = args.root || process.cwd();
if (!args.id) fail('缺 --id(候选编号)');
const cand = findById(loadCandidates(root), args.id);
if (!cand) fail(`暂存区无候选 ${args.id}`);
const stamp = new Date().toISOString().slice(0, 10);

if (args.reject) {
  // 否决也留痕(负面知识):记入 decisions/,避免下次再提同一个
  if (!args.reason) fail('--reject 必须给 --reason(否决原因要留痕)');
  const entry = {
    fm: { id: `rejected-${args.id}`, kind: cand.fm.kind || 'feature', unity: cand.fm.unity, unity_feature: cand.fm.unity_feature || '(候选否决记录)', laya_impl: ['(已否决)'], category: 'decisions', status: 'broken', source: cand.fm.source || 'inferred' },
    body: `## 人工否决\n- 原候选: ${args.id}(candidate_type=${cand.fm.candidate_type})\n- 原因: ${args.reason}\n\n## 原候选内容(存档)\n${cand.body.replace(/^---$/gm, '— — —')}\n## 历史\n- ${stamp} 人工否决留痕`,
  };
  const file = path.join(decisionsDir(root), 'rejected.md');
  const cur = exists(file) ? parseEntries(readText(file), file) : [];
  cur.push({ ...entry, file });
  writeEntriesToFile(file, cur);
  deleteCandidateFile(cand);
  info(`✓ 已否决并留痕 → knowledge/decisions/rejected.md(负面知识,别下次再提)`);
} else if (args['merge-into']) {
  const target = findById(loadEntries(root), args['merge-into']);
  if (!target) fail(`正式库无条目 ${args['merge-into']}`);
  const note = cand.body.replace(/## 历史[\s\S]*$/, '').replace(/^## 候选内容\s*/m, '').trim();
  if (/^## 坑/m.test(target.body)) target.body = target.body.replace(/(## 坑[^\n]*\n)/, `$1- ${note.replace(/\n+/g, ' ')}\n`);
  else target.body += `\n## 坑\n- ${note.replace(/\n+/g, ' ')}`;
  if (args['verify-evidence']) { target.fm.status = 'verified'; target.fm.verified_by = args['verify-evidence']; }
  appendHistory(target, `合并候选 ${args.id}(人工确认)${args['verify-evidence'] ? ' → verified,证据=' + args['verify-evidence'] : ''}`);
  saveEntry(target);
  deleteCandidateFile(cand);
  info(`✓ 候选 ${args.id} 已合并进 ${args['merge-into']}`);
} else {
  // 新增入库
  const newId = args.as || cand.fm.id.replace(/^cand-/, 'map-');
  if (findById(loadEntries(root), newId)) fail(`正式库已有 ${newId},改用 --merge-into 或换 --as`);
  const entry = {
    fm: {
      id: newId, kind: cand.fm.kind || 'feature',
      unity: cand.fm.unity, unity_feature: cand.fm.unity_feature,
      laya: cand.fm.laya, laya_impl: cand.fm.laya_impl,
      category: cand.fm.category || 'misc',
      // 人工门定状态:有真值证据 → verified,否则保持 guessed
      status: args['verify-evidence'] || cand.fm.evidence ? 'verified' : 'guessed',
      source: cand.fm.source || 'inferred',
      verified_by: args['verify-evidence'] || cand.fm.evidence,
    },
    body: cand.body.replace(/^## 候选内容/m, '## 对应').replace(/## 历史[\s\S]*$/, '').trim()
      + `\n## 历史\n- ${cand.fm.staged_at || stamp} 自动闭环暂存(机器初判: 对真值=${cand.fm.machine_oracle_matched ?? '?'} 容差余量=${cand.fm.machine_tol_margin ?? '?'})\n- ${stamp} 人工确认入库(kb-promote)`,
  };
  const file = appendEntry(root, entry.fm.category, entry);
  deleteCandidateFile(cand);
  info(`✓ 候选 ${args.id} 已入正式库 → ${file}(id=${newId}, status=${entry.fm.status})`);
}
try { execSync(`node "${new URL('./kb-index.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')}" --root "${root}"`, { stdio: 'inherit' }); } catch { info('[warn] kb-index 重建失败,请手动运行'); }
