const { chromium } = require('playwright');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push('[err] ' + m.text().slice(0, 200)); });
  page.on('pageerror', e => errs.push('[pageerror] ' + String(e).slice(0, 200)));
  const url = 'file:///' + path.resolve(__dirname, 'probe2.html').replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(500);
  let r;
  try { r = await page.evaluate(() => window.__probeInit ? window.__probeInit() : { fatal: '__probeInit undefined' }); }
  catch (e) { r = { fatal: String(e).slice(0, 300) }; }
  console.log('=== Laya.init 后引擎状态 ===');
  for (const [n, v] of (r.steps || [])) console.log('  ' + n.padEnd(26) + ' → ' + JSON.stringify(v));
  if (r.errors && r.errors.length) { console.log('=== init 抛错 ==='); r.errors.forEach(e => console.log('  ✗ ' + e)); }
  if (r.fatal) console.log('FATAL: ' + r.fatal);
  if (errs.length) { console.log('=== 页面错误 ==='); errs.slice(0, 8).forEach(e => console.log('  ' + e)); }
  await browser.close();
})().catch(e => { console.error('驱动失败:', e.message); process.exit(1); });
