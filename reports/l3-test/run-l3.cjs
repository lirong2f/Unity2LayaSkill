// L3 集成测试驱动:真实 Laya 引擎里跑消除主链,断言跨模块聚合状态
const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('[pageerror] ' + String(e).slice(0, 250)));
  const url = 'file:///' + path.resolve(__dirname, 'l3-integration.html').replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction('window.__ready === true || window.__initError', null, { timeout: 30000 }).catch(() => {});
  const initError = await page.evaluate(() => window.__initError || null);
  if (initError) { console.log('INIT ERROR:\n' + initError); await browser.close(); process.exit(1); }

  const r = await page.evaluate(() => window.__runTest());
  console.log('=== L3 集成测试日志 ===');
  for (const l of r.log) console.log('  ' + l);
  console.log('=== 断言结果 ===');
  console.log('  pass = ' + r.pass);
  if (r.failed && r.failed.length) { console.log('  失败项:'); r.failed.forEach(f => console.log('    ✗ ' + f)); }
  fs.writeFileSync(path.resolve(__dirname, 'l3-result.json'), JSON.stringify(r, null, 2));
  await browser.close();
  process.exit(r.pass ? 0 : 1);
})().catch(e => { console.error('L3 驱动失败:', e.message); process.exit(1); });
