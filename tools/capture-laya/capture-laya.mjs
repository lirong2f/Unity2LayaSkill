#!/usr/bin/env node
// capture-laya — 在 LayaAir 真实运行时里逐帧行为采集(§6)
// 唯一默认方式: --url 加载 Laya 构建页面(Playwright 无界面浏览器),页面内 window.__runCapture 在真 Laya 引擎里跑
// 临时退路:   --module 裸 Node 直接 import 移植代码 —— 结果降级标注(runtime=node-degraded),不当已验证
// 用法: node capture-laya.mjs --probe probe-config.json --out laya.json (--url http://localhost:8000/index.html | --module <bundle.mjs>)
//       [--laya-version 3.x] [--timeout 300]
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs, readJson, writeJson, info, fail, exists } from '../_lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
for (const k of ['probe', 'out']) if (!args[k]) fail(`缺 --${k}。用法见 docs/capture-laya.md`);
if (!args.url && !args.module) fail('必须给 --url(Laya 运行时,默认方式)或 --module(裸 Node 降级退路)');
const probeCfg = readJson(args.probe);
const cfg = {
  frames: probeCfg.frames ?? 120,
  fields: probeCfg.fields ?? [],
  determinism: probeCfg.determinism ?? { fixedDelta: 0.0166667, seed: 12345 },
  singleStep: !!probeCfg.singleStep,
};

let frames, runtime;
if (args.url) {
  /* ---------- 正路:Playwright 加载 Laya 构建页面,在真实 Laya 运行时内采集 ---------- */
  let chromium;
  try { ({ chromium } = await import('playwright')); }
  catch { fail('未安装 playwright(npm i -D playwright && npx playwright install chromium)。装不上时用 --module 降级退路,但结果不当已验证'); }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    page.on('console', m => { if (m.type() === 'error') info(`[page] ${m.text()}`); });
    await page.goto(args.url, { waitUntil: 'load', timeout: (Number(args.timeout || 300)) * 1000 });
    await page.waitForFunction('typeof window.__runCapture === "function"', null, { timeout: 60_000 })
      .catch(() => fail('页面里没有 window.__runCapture —— 确认 capture-harness.ts 已集成进 Laya 项目并调用了 registerCaptureTarget(集成步骤见 harness 文件头)'));
    frames = await page.evaluate(c => window.__runCapture(c), cfg);
    runtime = 'layaair-browser';
  } finally { await browser.close(); }
} else {
  /* ---------- 退路:裸 Node(错误的运行时!仅在 Laya 起不来时临时用,降级标注) ---------- */
  info('⚠ 裸 Node.js 退路:用的不是 Laya 引擎实现,采到的结果须降级标注、不当已验证(§6)');
  const mod = await import(pathToFileURL(path.resolve(args.module)).href);
  const factory = mod.createCaptureTarget || mod.default;
  if (!factory) fail(`${args.module} 须导出 createCaptureTarget(cfg)(返回 {step(dt), host} 形状,契约同 capture-harness.ts)`);
  const target = await factory(cfg);
  // 内联最小循环(与 harness 同语义),避免 harness 的 TS 依赖
  const lcg = (seed => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; })(cfg.determinism.seed);
  Math.random = lcg;
  // 扁平 key 优先(双端字段名逐字对齐,如 "static:Vars.numberOfTiles"),否则按 '.' 链式
  const readPath = (root, p) => p in root ? (typeof root[p] === 'function' ? root[p]() : root[p])
    : p.split('.').reduce((c, seg) => (c == null ? null : typeof c[seg] === 'function' ? c[seg]() : c[seg]), root);
  const ser = v => v == null || typeof v !== 'object' ? v
    : ArrayBuffer.isView(v) ? Array.from(v)
    : Array.isArray(v) ? v.map(ser)
    : typeof v.x === 'number' ? ['x', 'y', 'z', 'w'].filter(k => typeof v[k] === 'number').map(k => v[k])
    : v.elements && ArrayBuffer.isView(v.elements) ? Array.from(v.elements)
    : JSON.parse(JSON.stringify(v));
  frames = []; let time = 0;
  for (let i = 0; i < cfg.frames; i++) {
    target.step(cfg.determinism.fixedDelta);
    time += cfg.determinism.fixedDelta;
    const fields = {};
    for (const f of cfg.fields) fields[f] = ser(readPath(target.host, f));
    frames.push({ frame: i, time, fields });
  }
  runtime = 'node-degraded';
}

writeJson(args.out, {
  meta: {
    captureTool: 'capture-laya@1.0.0', runtime,
    degraded: runtime === 'node-degraded' || undefined,
    determinism: cfg.determinism, fields: cfg.fields,
    layaVersion: args['laya-version'] || null, capturedAt: new Date().toISOString(),
  },
  frames,
});
info(`✓ Laya 行为已采集: ${args.out}(${frames.length} 帧,runtime=${runtime}${runtime === 'node-degraded' ? ',⚠ 降级' : ''})`);
