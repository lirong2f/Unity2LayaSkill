// demo 验证驱动:加载真实 Laya 引擎 demo,截图看渲染,程序化点击验证消除可交互运行
const { chromium } = require('playwright');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 900 } });
  page.on('pageerror', e => console.log('[pageerror] ' + String(e).slice(0, 300)));
  const url = 'file:///' + path.resolve(__dirname, 'colorblock-demo.html').replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction('window.__demoReady === true || window.__demoError', null, { timeout: 30000 }).catch(() => {});
  const err = await page.evaluate(() => window.__demoError || null);
  if (err) { console.log('DEMO ERROR:\n' + err); await browser.close(); process.exit(1); }

  await page.waitForTimeout(500); // 让渲染循环画几帧
  await page.screenshot({ path: path.resolve(__dirname, 'shot-1-board.png') });
  const before = await page.evaluate(() => window.__state());
  console.log('初始棋盘: ' + JSON.stringify(before));

  // 读棋盘颜色,找一对相邻同色 tile
  const tiles = await page.evaluate(() => window.__tiles());
  const key = (x, y) => x + ',' + y;
  const grid = new Map(tiles.map(t => [key(t.x, t.y), t]));
  let target = null;
  for (const t of tiles) {
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const n = grid.get(key(t.x + dx, t.y + dy));
      if (n && n.color === t.color) { target = t; break; }
    }
    if (target) break;
  }
  if (!target) { console.log('棋盘没有相邻同色对(随机布局偶发),重跑即可'); await browser.close(); process.exit(0); }
  console.log('点击相邻同色 tile (' + target.x + ',' + target.y + ') 颜色=' + target.color);

  const r = await page.evaluate(t => window.__clickTileAt(t.x, t.y), target);
  await page.waitForTimeout(600); // 等消除 + Move(0.25s)计分 + 渲染
  await page.screenshot({ path: path.resolve(__dirname, 'shot-2-after-click.png') });
  const after = await page.evaluate(() => window.__state());
  console.log('点击结果: ' + JSON.stringify(r));
  console.log('点击后状态: ' + JSON.stringify(after));
  console.log(after.tiles < before.tiles ? '✓ 消除生效(剩余 ' + before.tiles + '→' + after.tiles + ',得分 ' + after.score + ')' : '✗ 没消除');
  await browser.close();
})().catch(e => { console.error('demo 驱动失败:', e.message); process.exit(1); });
