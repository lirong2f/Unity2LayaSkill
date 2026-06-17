#!/usr/bin/env node
// compare — 对比裁决(纯函数,永远脚本,绝不做服务)
// 流程(§7): ① 坐标系/手性归一(Unity→Laya) ② 逐帧序列对齐 ③ 浮点容差 ④ 差异定位(帧+字段) ⑤ 可接受差异白名单
// 裁决五类: pass | missing_mapping | noise | divergence | structural_error
// 用法: node compare.mjs --unity oracle.json --laya laya.json --config compare-config.json [--out verdict.json]
import { parseArgs, readJson, writeJson, info, fail } from '../_lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
if (!args.unity || !args.laya || !args.config) fail('用法: --unity oracle.json --laya laya.json --config compare-config.json [--out verdict.json]');

const cfg = readJson(args.config);
const epsilon = cfg.epsilon ?? 1e-4;
const noiseBand = cfg.noiseBand ?? epsilon * 10;     // 超差但 ≤ 噪声带 → 裁决 noise(建议白名单,人确认)
const maxShift = cfg.frameAlign?.maxShift ?? 2;      // 序列对齐允许的最大错帧
const whitelist = cfg.whitelist ?? [];               // [{field, maxAbsErr, reason}]
const fieldRules = cfg.fields ?? {};

const frames = f => Array.isArray(f) ? f : f.frames; // 兼容 裸数组 与 {meta, frames}
let U, L;
try { U = frames(readJson(args.unity)); L = frames(readJson(args.laya)); }
catch (e) { emit({ verdict: 'structural_error', error: `读取/解析失败: ${e.message}` }, 5); }
if (!Array.isArray(U) || !Array.isArray(L) || !U.length || !L.length)
  emit({ verdict: 'structural_error', error: '帧数组为空或结构不是 [{frame,time,fields}] / {meta,frames}' }, 5);

/* ---------- 结构检查 ---------- */
const uFields = Object.keys(U[0].fields ?? {}), lFields = Object.keys(L[0].fields ?? {});
const missingInLaya = uFields.filter(f => !lFields.includes(f));
if (!uFields.length) emit({ verdict: 'structural_error', error: 'Unity 帧缺 fields' }, 5);
if (missingInLaya.length)
  emit({ verdict: 'structural_error', error: `Laya 端缺字段: ${missingInLaya.join(', ')}(采集或契约层面出错,先修采集)` }, 5);
if (Math.abs(U.length - L.length) > maxShift)
  emit({ verdict: 'structural_error', error: `帧数差过大: unity=${U.length} laya=${L.length}(>maxShift=${maxShift})` }, 5);

/* ---------- 缺映射检测:空间语义字段必须配转换规则 ---------- */
const SPATIAL_HINT = /(position|pos\b|rotation|rotate|quat|matrix|vertices|vertex|normal|velocity|direction|translate|euler|scale|bound)/i;
const suspectedMissing = uFields.filter(f => !fieldRules[f] && SPATIAL_HINT.test(f));
if (suspectedMissing.length)
  emit({
    verdict: 'missing_mapping',
    suspectedMissingMapping: suspectedMissing,
    hint: '位置/旋转/矩阵类字段未配坐标转换规则,直接对比必假 —— 先去知识库补坐标系映射(kb-query --category math),把规则写进 compare-config.json 再重判',
  }, 3);

/* ---------- 坐标归一(确定性转换,公式来自知识库的坐标系映射条目) ---------- */
// 字符串 → charCode 数组(精确比对文本契约,如 "+25";两端同构转换,长度不同走 shape 错)
function flat(v) {
  if (typeof v === 'string') return [...v].map(c => c.charCodeAt(0));
  return Array.isArray(v) ? v.flat(Infinity).map(x => typeof x === 'string' ? NaN : Number(x)) : [Number(v)];
}
function normalize(value, rule) {
  if (!rule || rule.type === 'scalar') return { v: flat(value), desc: 'scalar(恒等)' };
  const ppu = rule.ppu ?? 1, fy = rule.flipY ? -1 : 1, fz = rule.flipZ ? -1 : 1;
  const a = flat(value);
  switch (rule.type) {
    case 'point':
    case 'vector': { // 逐三元组 (x·ppu, ±y·ppu, ±z·ppu);二维数据按 (x,y) 处理
      const out = [];
      const stride = rule.stride ?? (a.length % 3 === 0 ? 3 : 2);
      for (let i = 0; i < a.length; i += stride) {
        out.push(a[i] * ppu, (a[i + 1] ?? 0) * fy * ppu);
        if (stride === 3) out.push((a[i + 2] ?? 0) * fz * ppu);
      }
      return { v: out, desc: `${rule.type} ppu=${ppu}${rule.flipY ? ' flipY' : ''}${rule.flipZ ? ' flipZ' : ''}` };
    }
    case 'angle': // 手性翻转 → 旋向相反,角度取负
      return { v: a.map(x => rule.negate ? -x : x), desc: `angle${rule.negate ? ' negate' : ''}` };
    case 'quaternion': { // 默认翻 x,z 分量(左右手互换的常见约定;可用 flip 覆盖)
      const flips = (rule.flip ?? 'x,z').split(',').map(s => ({ x: 0, y: 1, z: 2, w: 3 })[s.trim()]);
      const out = a.slice();
      for (let i = 0; i < out.length; i += 4) for (const k of flips) out[i + k] = -out[i + k];
      return { v: out, desc: `quaternion flip=${rule.flip ?? 'x,z'}` };
    }
    case 'matrix': { // 相似变换 M' = C·M·C⁻¹(C=diag(1,fy,fz,1)),平移分量再乘 ppu;行主序 4x4
      const out = [];
      for (let b = 0; b < a.length; b += 16) {
        const M = a.slice(b, b + 16);
        const C = [1, fy, fz, 1];
        const R = new Array(16);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++)
          R[r * 4 + c] = C[r] * M[r * 4 + c] * (1 / C[c]); // C·M·C⁻¹(对角阵)
        R[3] *= ppu; R[7] *= ppu; R[11] *= ppu;            // 平移列(行主序末列)
        out.push(...R);
      }
      return { v: out, desc: `matrix basis=${rule.basis ?? 'unity2laya'} ppu=${ppu}` };
    }
    default: return { v: a, desc: `未知类型 ${rule.type}(按恒等)` };
  }
}

/* ---------- 逐帧比对(给定错帧 shift,返回不匹配列表) ---------- */
function epsOf(field) { return fieldRules[field]?.epsilon ?? epsilon; }
function wlOf(field) { return whitelist.find(w => w.field === field); }
function compareAt(shift) {
  const n = Math.min(U.length, L.length - shift < 0 ? L.length : L.length - Math.max(0, shift));
  const mismatches = []; let wlHits = 0;
  for (let i = 0; i < n; i++) {
    const uf = U[i], lf = L[i + Math.max(0, shift)] ?? L[i];
    if (!uf || !lf) break;
    for (const field of uFields) {
      const rule = fieldRules[field];
      const { v: uv, desc } = normalize(uf.fields[field], rule);
      const lv = flat(lf.fields[field]);
      if (uv.length !== lv.length) {
        mismatches.push({ frame: uf.frame ?? i, field, kind: 'shape', uLen: uv.length, lLen: lv.length, transform: desc });
        continue;
      }
      let maxErr = 0, at = -1;
      for (let k = 0; k < uv.length; k++) {
        const err = Math.abs(uv[k] - lv[k]);
        if (err > maxErr) { maxErr = err; at = k; }
      }
      if (maxErr > epsOf(field)) {
        const wl = wlOf(field);
        if (wl && maxErr <= (wl.maxAbsErr ?? Infinity)) { wlHits++; continue; } // 白名单:已知可接受差异
        mismatches.push({
          frame: uf.frame ?? i, field, elem: at, absErr: maxErr,
          unityRaw: uf.fields[field], unityNormalized: uv.length === 1 ? uv[0] : (at >= 0 ? uv[at] : uv),
          laya: lv.length === 1 ? lv[0] : (at >= 0 ? lv[at] : lv), transform: desc,
        });
      }
    }
  }
  return { mismatches, framesCompared: n, wlHits };
}

/* ---------- 序列对齐:在 0..maxShift 内选「不匹配率」最低的对齐 ----------
   评分用比率而非绝对数,且 framesCompared=0 视为非法 —— 防止「截到没帧可比」的退化解假通过 */
let best = null, bestShift = 0;
const minFrames = Math.max(1, Math.min(U.length, L.length) - maxShift);
for (let shift = 0; shift <= maxShift; shift++) {
  const r = compareAt(shift);
  if (r.framesCompared < minFrames) continue;
  const rate = r.mismatches.length / r.framesCompared;
  const bestRate = best ? best.mismatches.length / best.framesCompared : Infinity;
  if (!best || rate < bestRate || (rate === bestRate && r.framesCompared > best.framesCompared)) { best = r; bestShift = shift; }
  if (best.mismatches.length === 0) break;
}
if (!best) emit({ verdict: 'structural_error', error: `没有任何合法对齐(帧太少: unity=${U.length} laya=${L.length}, maxShift=${maxShift})` }, 5);

/* ---------- 裁决 ---------- */
const { mismatches, framesCompared, wlHits } = best;
if (!mismatches.length) {
  emit({
    verdict: 'pass', framesCompared, epsilon, alignShift: bestShift, whitelistedHits: wlHits,
    next: '真值入回归集(oracles/);候选经 kb-stage 进暂存,条目升 verified 待 kb-promote 人工门',
  }, 0);
}
const shapeErr = mismatches.find(m => m.kind === 'shape');
if (shapeErr) emit({ verdict: 'structural_error', firstDivergence: shapeErr, framesCompared }, 5);

const maxErrSeen = Math.max(...mismatches.map(m => m.absErr ?? Infinity));
const first = mismatches[0];
if (maxErrSeen <= noiseBand) {
  emit({
    verdict: 'noise', framesCompared, epsilon, noiseBand, alignShift: bestShift,
    firstDivergence: first, maxAbsErr: maxErrSeen,
    suggestion: `全部差异 ≤ 噪声带 ${noiseBand}(疑似单/双精度固有偏差)。建议把这些字段加入白名单(需人确认): ${[...new Set(mismatches.map(m => m.field))].join(', ')}`,
  }, 2);
}
emit({
  verdict: 'divergence', framesCompared, epsilon, alignShift: bestShift,
  firstDivergence: first, totalMismatches: mismatches.length, maxAbsErr: maxErrSeen,
  fieldsAffected: [...new Set(mismatches.map(m => m.field))],
  next: '真分叉 → 反哺复刻员:从首个分叉帧+字段定位根因,改移植实现(不是调容差!)',
}, 4);

function emit(obj, code) {
  const out = { tool: 'compare@1.1.0', ...obj };
  if (args.out) writeJson(args.out, out);
  info(JSON.stringify(out, null, 2));
  process.exit(code);
}
