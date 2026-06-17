// L2 引擎可用性探针驱动:Playwright 加载 probe.html,跑 __probe,输出引擎类可用性
const { chromium } = require('playwright');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader'] });
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('console', m => { if (m.type() === 'error') pageErrors.push('[console.error] ' + m.text().slice(0, 200)); });
  page.on('pageerror', e => pageErrors.push('[pageerror] ' + String(e).slice(0, 200)));
  const url = 'file:///' + path.resolve(__dirname, 'probe.html').replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  // 给引擎一点时间完成自身加载初始化
  await page.waitForTimeout(800);
  let result;
  try {
    result = await page.evaluate(() => (typeof window.__probe === 'function' ? window.__probe() : { fatal: '__probe 未定义(引擎脚本可能加载失败)' }));
  } catch (e) {
    result = { fatal: String(e).slice(0, 300) };
  }
  console.log('=== 引擎类可用性 ===');
  for (const [name, val] of result.steps || []) console.log(`  ${name.padEnd(28)} → ${JSON.stringify(val)}`);
  if (result.errors && result.errors.length) {
    console.log('=== 抛错项 ===');
    for (const [name, err] of result.errors) console.log(`  ✗ ${name}: ${err}`);
  }
  if (result.fatal) console.log('FATAL: ' + result.fatal);
  if (pageErrors.length) { console.log('=== 页面级错误 ==='); pageErrors.slice(0, 10).forEach(e => console.log('  ' + e)); }
  await browser.close();
})().catch(e => { console.error('probe 驱动失败:', e.message); process.exit(1); });
