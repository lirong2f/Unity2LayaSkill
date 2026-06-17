// L2 Laya 采集驱动:加载真实引擎页面,固定步长跑 MenuTransitionAnimation,输出帧序列
const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('[pageerror] ' + String(e).slice(0, 200)));
  const url = 'file:///' + path.resolve(__dirname, 'l2-capture.html').replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  // 等引擎 init + harness 就绪
  await page.waitForFunction('window.__ready === true || window.__initError', null, { timeout: 30000 })
    .catch(() => {});
  const initError = await page.evaluate(() => window.__initError || null);
  if (initError) { console.log('INIT ERROR:\n' + initError); await browser.close(); process.exit(1); }

  const cfg = { frames: 60, determinism: { fixedDelta: 0.0166667, seed: 12345 } };
  const frames = await page.evaluate(c => window.__runCapture(c), cfg);

  const out = {
    meta: { captureTool: 'capture-laya@1.2.0-L2', runtime: 'layaair-browser-real', card: 'MenuTransitionAnimation-core',
      determinism: cfg.determinism, fields: ['color', 'timer', 'up'], capturedAt: '(stamp post-run)' },
    frames,
  };
  const outPath = path.resolve(__dirname, 'laya-MenuTransition-L2.json');
  fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
  console.log('✓ Laya L2 采集成功:' + frames.length + ' 帧 → ' + outPath);
  console.log('=== 关键帧(看淡入到 color>=1 翻转 up,再淡出)===');
  for (const i of [0, 1, 18, 19, 20, 21, 38, 39, 40]) {
    if (frames[i]) console.log(`  帧${String(i).padStart(2)}: color=${frames[i].fields.color.toFixed(6)} timer=${frames[i].fields.timer.toFixed(6)} up=${frames[i].fields.up}`);
  }
  await browser.close();
})().catch(e => { console.error('采集驱动失败:', e.message); process.exit(1); });
