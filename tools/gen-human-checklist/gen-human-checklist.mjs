#!/usr/bin/env node
// gen-human-checklist — 把「测不到的」自动汇成结构化人工验证清单(§10)
// 只收 lane ∈ {human, semi-auto} 的卡;blocked 进资料问题清单(不占人工名额),skip 排除
// 已有清单中人工填写的签收结果按条目编号保留(重新生成不丢签收)
// 用法: node gen-human-checklist.mjs [--root <仓库根>] [--manifest reports/port-manifest.json]
import path from 'node:path';
import { parseArgs, readJson, readText, writeText, exists, info, fail } from '../_lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
const root = args.root || process.cwd();
const manifestFile = args.manifest || path.join(root, 'reports', 'port-manifest.json');
if (!exists(manifestFile)) fail(`找不到 ${manifestFile} —— 先跑剖析(code-scan + 剖析员拍板)生成移植用例卡`);
const cards = (readJson(manifestFile).cards ?? readJson(manifestFile)).filter(c => ['human', 'semi-auto'].includes(c.lane));

// 保留旧清单的签收状态(按 HV 编号对齐)
const outFile = path.join(root, 'reports', 'human-verify-queue.md');
const old = exists(outFile) ? readText(outFile) : '';
function oldBlock(id) {
  const m = old.match(new RegExp(`^## \\[(x|X| )\\] (HV-\\d+) · ${id}[\\s\\S]*?(?=^## \\[|\\Z)`, 'm'));
  return m || null;
}

const L = ['# 人工验证清单(gen-human-checklist 生成;签收槽人工填写,重新生成时按模块名保留)', '',
  `> 共 ${cards.length} 条。规则(§10):每条带复现步骤+验收判据+签收槽;全绿才算「人工层通过」(质量门之一)。`,
  `> 能半自动的给辅助证据(像素比对),但最终拍板是人。`, ''];
cards.forEach((c, i) => {
  const prev = oldBlock(c.id);
  if (prev && /^## \[(x|X)\]/.test(prev[0])) { L.push(prev[0].trimEnd(), ''); return; } // 已签收 → 原样保留
  const n = String(i + 1).padStart(3, '0');
  const reason = c.lane === 'semi-auto' ? '半自动:有辅助比对,最终靠肉眼' : (c.humanReason || '像素/手感/音频,无界面采不到');
  L.push(`## [ ] HV-${n} · ${c.id} ${c.humanTitle || ''}`.trimEnd(),
    `- 代码类型: ${c.codeType ?? '?'}   lane: ${c.lane}   进人工原因: ${reason}`,
    `- 复现步骤: ${c.reproSteps || '(剖析员/人补:跑哪个场景、触发什么操作)'}`,
    `- 期望:   ${c.expected || '与 Unity 原版一致' + (c.refMedia ? `(附参考 ${c.refMedia})` : '(建议补参考录屏/截图)')}`,
    `- 判据:   ${(c.criteria || ['行为一致']).map(x => `☐ ${x}`).join('  ')}`,
    c.lane === 'semi-auto' ? `- 半自动辅助: ${c.semiAutoAid || '截图与参考图像素比对(仅供参考,不替代肉眼)'}` : null,
    `- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______`, '');
});
writeText(outFile, L.filter(x => x !== null).join('\n') + '\n');
info(`✓ 人工验证清单已生成: ${outFile}(${cards.length} 条;blocked 不在此 —— 它在资料问题清单等补料)`);
