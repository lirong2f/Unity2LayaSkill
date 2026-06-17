#!/usr/bin/env node
// kb-query — 检索知识库映射(复刻员起手必调)
// 用法: node kb-query.mjs --unity UnityEngine.Vector3 | --feature 协程 | --category math | --id map-vector3 | --weakest [--root <仓库根>] [--json]
import { parseArgs, info, fail } from '../_lib/common.mjs';
import { loadEntries, SOURCE_CONFIDENCE } from './lib.mjs';

const args = parseArgs(process.argv.slice(2));
const root = args.root || process.cwd();
const entries = loadEntries(root);

let hits = entries;
if (args.id) hits = hits.filter(e => e.fm.id === args.id);
if (args.unity) {
  const q = String(args.unity).toLowerCase();
  hits = hits.filter(e => String(e.fm.unity || e.fm.unity_feature || '').toLowerCase().includes(q));
}
if (args.feature) {
  const q = String(args.feature).toLowerCase();
  hits = hits.filter(e =>
    String(e.fm.unity_feature || '').toLowerCase().includes(q) ||
    e.body.toLowerCase().includes(q));
}
if (args.category) hits = hits.filter(e => e.fm.category === args.category);
if (args.status) hits = hits.filter(e => e.fm.status === args.status);
if (args.weakest) {
  // §9:列出全部「自行推断 / 二手分析 / 仅类型声明」的弱证据条目,排错从这里查起
  hits = hits.filter(e => ['inferred', 'unity-analysis', 'laya-types'].includes(e.fm.source) || e.fm.status === 'guessed');
}

if (args.json) {
  info(JSON.stringify(hits.map(e => ({ ...e.fm, confidence: SOURCE_CONFIDENCE[e.fm.source] || 'unknown', file: e.file, body: e.body })), null, 2));
} else if (!hits.length) {
  info('(无命中) 知识库里没有该映射 —— 按取数纪律:下一步读一手源码;读不到则标「inferred + guessed」并显式报告,绝不静默猜。');
  process.exit(2); // 2 = 无命中(不是错误,是「库里没有」的明确信号)
} else {
  for (const e of hits) {
    const f = e.fm;
    info(`◆ ${f.id}  [${f.kind}] ${f.unity || f.unity_feature || ''} → ${f.laya || (Array.isArray(f.laya_impl) ? f.laya_impl.join(' / ') : f.laya_impl) || ''}`);
    info(`  状态=${f.status}  来源=${f.source}(置信:${SOURCE_CONFIDENCE[f.source] || '?'})  类别=${f.category || '-'}  ${f.verified_by ? '证据=' + f.verified_by : ''}`);
    if (f.links?.length) info(`  关联: ${f.links.join(', ')}`);
    info(e.body.split('\n').map(l => '  │ ' + l).join('\n'));
    info('');
  }
  info(`共 ${hits.length} 条。`);
}
