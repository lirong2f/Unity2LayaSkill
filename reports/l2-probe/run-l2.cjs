// 通用 L2 Laya 采集驱动:node run-l2.cjs <页面文件名> <输出json> [帧数] [卡名]
// 加载真实 Laya 引擎页面,固定步长跑移植组件,输出帧序列
const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');

(async () => {
  const [pageFile, outArg, framesArg, card] = process.argv.slice(2);
  if (!pageFile || !outArg) { console.error('用法: node run-l2.cjs <页面.html> <输出.json> [帧数] [卡名]'); process.exit(1); }
  const frames = Number(framesArg) || 120;
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('[pageerror] ' + String(e).slice(0, 200)));
  const url = 'file:///' + path.resolve(__dirname, pageFile).replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction('window.__ready === true || window.__initError', null, { timeout: 30000 }).catch(() => {});
  const initError = await page.evaluate(() => window.__initError || null);
  if (initError) { console.log('INIT ERROR:\n' + initError); await browser.close(); process.exit(1); }

  const cfg = { frames, determinism: { fixedDelta: 0.0166667, seed: 12345 } };
  const frameData = await page.evaluate(c => window.__runCapture(c), cfg);
  const fieldNames = frameData.length ? Object.keys(frameData[0].fields) : [];
  const out = {
    meta: { captureTool: 'capture-laya@1.2.0-L2', runtime: 'layaair-browser-real', card: card || pageFile,
      determinism: cfg.determinism, fields: fieldNames },
    frames: frameData,
  };
  const outPath = path.resolve(__dirname, outArg);
  fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
  console.log('✓ Laya L2 采集:' + frameData.length + ' 帧 → ' + outPath + '(字段: ' + fieldNames.join(',') + ')');
  // 采样关键帧
  const sample = [0, 1, 30, 59, 60, 90, 119].filter(i => i < frameData.length);
  for (const i of sample) {
    const f = frameData[i].fields;
    console.log('  帧' + String(i).padStart(3) + ': ' + Object.entries(f).map(([k, v]) => k + '=' + (typeof v === 'number' ? v.toFixed(6) : JSON.stringify(v))).join(' '));
  }
  await browser.close();
})().catch(e => { console.error('采集驱动失败:', e.message); process.exit(1); });
