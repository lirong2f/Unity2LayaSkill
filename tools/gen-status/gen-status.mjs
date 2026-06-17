#!/usr/bin/env node
// gen-status — 生成状态面板 reports/STATUS.md(§11;兼作知识入库决策界面)
// 维度:总卡数/各 lane 分布/各 state 分布/代码类型覆盖率/人工清单未决数/暂存区候选清单(带机器初判)
// 用法: node gen-status.mjs [--root <仓库根>] [--manifest reports/port-manifest.json]
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs, readJson, readText, writeText, exists, walk, info } from '../_lib/common.mjs';
import { loadEntries, loadCandidates } from '../kb/lib.mjs';

const args = parseArgs(process.argv.slice(2));
const root = args.root || process.cwd();
const manifestFile = args.manifest || path.join(root, 'reports', 'port-manifest.json');

const m = exists(manifestFile) ? readJson(manifestFile) : null;
// 兼容三种来源:正式 {cards} / code-scan 原始 {suggestedCards} / 裸数组
const cards = Array.isArray(m) ? m : (m?.cards ?? m?.suggestedCards ?? []);
const count = (arr, key) => arr.reduce((a, c) => (a[c[key] ?? '?'] = (a[c[key] ?? '?'] || 0) + 1, a), {});
const lanes = count(cards, 'lane'), states = count(cards, 'state'), types = count(cards, 'codeType');

// 真值回归集规模
const oracleCases = walk(path.join(root, 'oracles'), ['.json']).filter(f => path.basename(f) === 'oracle.json').length;
// 人工清单未决数(数 "[ ]" 复选框)
const hq = path.join(root, 'reports', 'human-verify-queue.md');
const humanOpen = exists(hq) ? (readText(hq).match(/^## \[ \]/gm) || []).length : null;
const humanDone = exists(hq) ? (readText(hq).match(/^## \[x\]/gmi) || []).length : null;
// 知识库
const kb = loadEntries(root);
const kbBy = count(kb.map(e => e.fm), 'status');
const candidates = loadCandidates(root);
// 环境
const envFile = path.join(root, 'reports', 'env-report.json');
const env = exists(envFile) ? readJson(envFile) : null;

const L = [];
L.push('# 移植状态面板(gen-status 生成,勿手改)', '', `> 生成于 ${new Date().toISOString()}`, '');
if (env) {
  L.push('## 环境能力矩阵', '',
    `| 项 | 状态 | 备注 |`, `|---|---|---|`,
    ...['unity', 'laya', 'dotnet', 'git', 'disk'].map(k => `| ${k} | ${env[k]?.status ?? '?'} | ${env[k]?.degrade || env[k]?.reason || env[k]?.batchmodeNote || ''} |`),
    '', `自动验证可行: **${env.verdict?.canAutoVerify}**${env.verdict?.renderToHuman ? ' · E2 渲染项 → 人工清单' : ''}`, '');
}
L.push('## 移植进度', '',
  `- 总卡数 **${cards.length}** · 真值回归集 **${oracleCases}** 用例`,
  `- lane 分布: ${Object.entries(lanes).map(([k, v]) => `\`${k}\`=${v}`).join(' · ') || '(无卡)'}`,
  `- state 分布: ${Object.entries(states).map(([k, v]) => `\`${k}\`=${v}`).join(' · ') || '—'}`,
  `- 代码类型: ${Object.entries(types).map(([k, v]) => `${k}=${v}`).join(' · ') || '—'}`, '');
if (lanes.blocked) L.push(`⚠ **${lanes.blocked} 张卡 blocked(缺料挂起)** —— 见 reports/validation-report.json 资料问题清单,补齐后转 auto/human`, '');
if (cards.length) {
  L.push('## 逐卡明细', '', '| id | 类型 | lane | state | 验证层 | 输出 |', '|---|---|---|---|---|---|');
  for (const c of cards) L.push(`| ${c.id} | ${c.codeType ?? c.codeTypeSuggestion ?? '?'} | ${c.lane} | ${c.state} | ${(c.verifyLayers || []).join(' ')} | ${c.output ?? ''} |`);
  L.push('');
}
L.push('## 人工验证清单', '', humanOpen === null ? '(尚未生成 —— gen-human-checklist)' : `未决 **${humanOpen}** · 已签收 **${humanDone}**(全绿才过质量门的人工半边)`, '');
L.push('## 知识库', '', `- 正式条目 ${kb.length}(verified=${kbBy.verified ?? 0} · guessed=${kbBy.guessed ?? 0} · broken=${kbBy.broken ?? 0})`, '');
L.push('## 暂存区候选知识(做完产品后,人自行挑选 kb-promote 入库 —— 可选,不卡交付)', '');
if (!candidates.length) L.push('(空)');
else {
  L.push('| 勾选 | 候选 id | 类型 | 对过真值 | 容差余量 | 置信 | 内容摘要 |', '|---|---|---|---|---|---|---|');
  for (const c of candidates) {
    const f = c.fm;
    const summary = (c.body.match(/## 候选内容\n([^\n]+)/) || [])[1] || '';
    L.push(`| ☐ | ${f.id} | ${f.candidate_type ?? '?'} | ${f.machine_oracle_matched ?? '?'} | ${f.machine_tol_margin ?? '?'} | ${f.machine_confidence ?? '?'} | ${summary.slice(0, 60)} |`);
  }
  L.push('', '收割: `node tools/kb/kb-promote.mjs --id <候选id> [--as <正式id>|--merge-into <条目id>|--reject --reason "…"]`');
}
L.push('', '---', '质量门 = 自动全 verified + 人工清单全绿;商品门 = 文档/示例/打包/版本齐(§12)。');
writeText(path.join(root, 'reports', 'STATUS.md'), L.join('\n') + '\n');
info(`✓ 状态面板已刷新: reports/STATUS.md(卡 ${cards.length} · 候选 ${candidates.length} · 人工未决 ${humanOpen ?? '-'})`);
