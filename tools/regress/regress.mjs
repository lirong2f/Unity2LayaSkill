#!/usr/bin/env node
// regress — 回归护栏:重跑全部已验证真值,确保任何改动没碰坏已对齐的东西(§11)
// 回归集结构: oracles/<模块>/<用例>/{oracle.json, laya.json, compare-config.json}
// 默认:对存档双端数据重跑 compare(对比逻辑/容差/白名单变更的回归)
// --recapture:重新采 Laya 端再比(移植代码变更的回归;需 capture.json 提供采集参数)
// 用法: node regress.mjs [--root <仓库根>] [--only <模块>] [--recapture] [--json]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs, writeJson, exists, info, fail } from '../_lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
const root = args.root || process.cwd();
const oraclesDir = path.join(root, 'oracles');
if (!exists(oraclesDir)) fail('oracles/ 不存在 —— 还没有任何已验证真值入回归集');
const toolsDir = path.dirname(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')));

const cases = [];
for (const mod of fs.readdirSync(oraclesDir, { withFileTypes: true }).filter(d => d.isDirectory())) {
  if (args.only && mod.name !== args.only) continue;
  for (const cs of fs.readdirSync(path.join(oraclesDir, mod.name), { withFileTypes: true }).filter(d => d.isDirectory())) {
    const dir = path.join(oraclesDir, mod.name, cs.name);
    if (exists(path.join(dir, 'oracle.json'))) cases.push({ module: mod.name, case: cs.name, dir });
  }
}
if (!cases.length) fail(args.only ? `回归集里没有模块 ${args.only}` : '回归集为空');

const results = [];
for (const c of cases) {
  const oracle = path.join(c.dir, 'oracle.json');
  const cfg = path.join(c.dir, 'compare-config.json');
  let laya = path.join(c.dir, 'laya.json');
  if (!exists(cfg)) { results.push({ ...c, verdict: 'structural_error', error: '缺 compare-config.json' }); continue; }

  if (args.recapture) {
    // 重新采 Laya 端:capture.json 记录当初的采集参数(probe/url 或 module)
    const capFile = path.join(c.dir, 'capture.json');
    if (!exists(capFile)) { results.push({ ...c, verdict: 'skip', error: '缺 capture.json,无法重采(退回存档比对)' }); continue; }
    const cap = JSON.parse(fs.readFileSync(capFile, 'utf8'));
    laya = path.join(c.dir, 'laya.recapture.json');
    const capArgs = ['--probe', path.resolve(c.dir, cap.probe), '--out', laya,
      ...(cap.url ? ['--url', cap.url] : ['--module', path.resolve(root, cap.module)])];
    const rc = spawnSync('node', [path.join(toolsDir, 'capture-laya', 'capture-laya.mjs'), ...capArgs], { encoding: 'utf8' });
    if (rc.status !== 0) { results.push({ ...c, verdict: 'capture_failed', error: (rc.stderr || rc.stdout || '').slice(-400) }); continue; }
  }
  if (!exists(laya)) { results.push({ ...c, verdict: 'structural_error', error: '缺 laya.json 存档' }); continue; }

  const r = spawnSync('node', [path.join(toolsDir, 'compare', 'compare.mjs'), '--unity', oracle, '--laya', laya, '--config', cfg], { encoding: 'utf8' });
  let verdict = 'unknown';
  try { verdict = JSON.parse(r.stdout).verdict; } catch { /* compare 非 JSON 输出 */ }
  results.push({ ...c, verdict, exit: r.status });
}

const passed = results.filter(r => r.verdict === 'pass').length;
const failed = results.filter(r => !['pass', 'skip'].includes(r.verdict));
const summary = { tool: 'regress@1.0.0', ranAt: new Date().toISOString(), total: results.length, passed, failed: failed.length, results };
writeJson(path.join(root, 'reports', 'regress-report.json'), summary);
if (args.json) info(JSON.stringify(summary, null, 2));
else {
  for (const r of results) info(`${r.verdict === 'pass' ? '✓' : r.verdict === 'skip' ? '○' : '✗'} ${r.module}/${r.case} → ${r.verdict}${r.error ? ' (' + r.error + ')' : ''}`);
  info(`\n回归: ${passed}/${results.length} 通过${failed.length ? ` —— ${failed.length} 个退步!按 §8 失败分类学处理(别盲改代码)` : '(没退步)'}`);
}
process.exit(failed.length ? 1 : 0);
