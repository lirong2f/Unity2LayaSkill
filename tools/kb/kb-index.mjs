#!/usr/bin/env node
// kb-index — 重建总索引 INDEX.md 与机器镜像 mappings.json
// 人读写的文本是唯一真相源,这两份都是派生镜像(只读,勿手改)
// 用法: node kb-index.mjs [--root <仓库根>]
import path from 'node:path';
import { parseArgs, writeJson, writeText, info } from '../_lib/common.mjs';
import { loadEntries, loadCandidates, SOURCE_CONFIDENCE, kbRoot } from './lib.mjs';

const args = parseArgs(process.argv.slice(2));
const root = args.root || process.cwd();
const entries = loadEntries(root);
const candidates = loadCandidates(root);

// 机器镜像:程序精确查表用(compare 读坐标转换规则、复刻员程序化查映射)
const mirror = {
  generatedBy: 'kb-index',
  note: '派生镜像,只读;唯一真相源是 knowledge/mappings|decisions 下的文本条目',
  entries: entries.map(e => ({
    ...e.fm,
    confidence: SOURCE_CONFIDENCE[e.fm.source] || 'unknown',
    file: path.relative(root, e.file).replace(/\\/g, '/'),
  })),
};
writeJson(path.join(kbRoot(root), 'mappings.json'), mirror);

// 总索引:一行一条,快速查「有没有」
const lines = ['# 知识库总索引(kb-index 生成,勿手改)', '',
  `> 共 ${entries.length} 条(verified ${entries.filter(e => e.fm.status === 'verified').length} / guessed ${entries.filter(e => e.fm.status === 'guessed').length} / broken ${entries.filter(e => e.fm.status === 'broken').length});暂存候选 ${candidates.length} 条`, '',
  '| id | kind | Unity | Laya | 类别 | 状态 | 来源 | 文件 |', '|---|---|---|---|---|---|---|---|'];
for (const e of entries.sort((a, b) => String(a.fm.category).localeCompare(String(b.fm.category)) || String(a.fm.id).localeCompare(String(b.fm.id)))) {
  const f = e.fm;
  const laya = f.laya || (Array.isArray(f.laya_impl) ? f.laya_impl.join(' / ') : f.laya_impl) || '';
  lines.push(`| ${f.id} | ${f.kind} | ${f.unity || f.unity_feature || ''} | ${laya} | ${f.category} | ${f.status} | ${f.source} | ${path.relative(root, e.file).replace(/\\/g, '/')} |`);
}
if (candidates.length) {
  lines.push('', '## 暂存区候选(待人工 kb-promote 收割,见 STATUS.md)', '');
  for (const c of candidates) lines.push(`- \`${c.fm.id}\` (${c.fm.candidate_type || '?'}) — ${path.relative(root, c.file).replace(/\\/g, '/')}`);
}
writeText(path.join(kbRoot(root), 'INDEX.md'), lines.join('\n') + '\n');
info(`✓ 重建索引:${entries.length} 条正式 + ${candidates.length} 条候选 → knowledge/INDEX.md, knowledge/mappings.json`);
