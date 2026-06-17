#!/usr/bin/env node
// capture-unity — Unity 端逐帧真值采集编排(§6 三段式)
// ① 通用反射探针(probe/*.cs,配置驱动) ② 外层编排(本文件:隔离副本→注入→无界面跑→拷出→删副本) ③ 固定输入输出契约
// 三条铁律:参数化 / 零侵入可还原 / 确定性
// 用法: node capture-unity.mjs --probe probe-config.json --project <Unity工程> --editor <Unity.exe> --out oracle.json
//       [--keep-copy] [--timeout 900] [--copy-mode no-library|full]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { parseArgs, readJson, writeJson, info, fail, exists, walk } from '../_lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
for (const k of ['probe', 'project', 'editor', 'out']) if (!args[k]) fail(`缺 --${k}。用法见 docs/capture-unity.md`);
if (!exists(args.project)) fail(`Unity 工程不存在: ${args.project}(前提:真实 Unity 工程 + 插件 C# 源码在场,§6)`);
const editorExe = exists(path.join(args.editor, 'Editor', 'Unity.exe')) ? path.join(args.editor, 'Editor', 'Unity.exe')
  : (exists(args.editor) && args.editor.toLowerCase().endsWith('.exe')) ? args.editor : null;
if (!editorExe) fail(`Unity 编辑器不存在: ${args.editor}`);
const probeCfg = readJson(args.probe);
const timeoutSec = Number(args.timeout || 900);

/* ---------- 源工程指纹(还原校验用:证明我们没碰它) ---------- */
function fingerprint(dir) {
  const files = walk(path.join(dir, 'Assets')).slice(0, 5000);
  const h = crypto.createHash('sha256');
  for (const f of files) { h.update(f); h.update(String(fs.statSync(f).size)); h.update(String(fs.statSync(f).mtimeMs)); }
  return h.digest('hex');
}
const fpBefore = fingerprint(args.project);

/* ---------- ① 隔离副本(绝不改源工程) ---------- */
let copyDir;
if (args['reuse-copy']) {
  // 复用上次 --keep-copy 留下的副本(已有 Library,跳过漫长的重新导入;探针文件仍会重新注入覆盖)
  copyDir = args['reuse-copy'];
  if (!exists(path.join(copyDir, 'Assets'))) fail(`--reuse-copy 不是 Unity 工程副本: ${copyDir}`);
  info(`① 复用隔离副本: ${copyDir}`);
} else {
  copyDir = path.join(os.tmpdir(), `oracle-copy-${Date.now()}`);
  info(`① 复制隔离副本 → ${copyDir}(模式: ${args['copy-mode'] || 'no-library'})`);
  const excludes = args['copy-mode'] === 'full' ? ['Temp', 'Logs'] : ['Library', 'Temp', 'Logs', 'obj'];
  if (process.platform === 'win32') {
    const xd = excludes.map(d => path.join(args.project, d));
    const r = spawnSync('robocopy', [args.project, copyDir, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/XD', ...xd], { encoding: 'utf8' });
    if (r.status >= 8) fail(`robocopy 失败(code=${r.status}): ${r.stderr || r.stdout}`);
  } else {
    fs.cpSync(args.project, copyDir, { recursive: true, filter: s => !excludes.some(e => s.includes(path.sep + e + path.sep) || s.endsWith(path.sep + e)) });
  }
}

/* ---------- ② 注入探针 + 补测试依赖(只动副本) ---------- */
info('② 注入反射探针(副本内 Assets/__OracleProbe/)');
const probeSrc = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), 'probe');
fs.cpSync(probeSrc, path.join(copyDir, 'Assets', '__OracleProbe'), { recursive: true });
// 探针运行配置写进副本(outPath 指向副本外的临时文件)
const tmpOut = path.join(os.tmpdir(), `oracle-out-${Date.now()}.json`);
const runCfg = { ...probeCfg, outPath: tmpOut.replace(/\\/g, '/') };
const runCfgPath = path.join(copyDir, 'oracle-probe-config.json');
writeJson(runCfgPath, runCfg);

/* ---------- ③ 无界面批处理跑 ---------- */
info(`③ 无界面跑: ${editorExe} -batchmode -nographics(超时 ${timeoutSec}s)`);
const logFile = path.join(os.tmpdir(), `oracle-unity-${Date.now()}.log`);
const r = spawnSync(editorExe, [
  '-batchmode', '-nographics', '-projectPath', copyDir,
  '-executeMethod', 'OracleProbeNS.OracleProbeRunner.Run',
  '-logFile', logFile,
], { timeout: timeoutSec * 1000, env: { ...process.env, ORACLE_PROBE_CONFIG: runCfgPath } });

/* ---------- ④ 收取 + 还原校验 + 清理 ---------- */
// 副本清理要容忍文件锁:工程内第三方插件(如 MCP relay)可能在 Unity 退出后驻留子进程锁住目录
function sleep(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
function cleanupCopy() {
  if (args['keep-copy'] || args['reuse-copy']) { info(`  (副本保留,可下次 --reuse-copy "${copyDir}" 跳过重新导入)`); return; }
  for (let i = 0; i < 3; i++) {
    try { fs.rmSync(copyDir, { recursive: true, force: true }); return; }
    catch { info(`  (副本被进程占用,${5}s 后重试 ${i + 1}/3 —— 工程内驻留子进程如 relay 会锁目录)`); sleep(5000); }
  }
  info(`⚠ 副本清理失败(仍被占用),请稍后手动删除: ${copyDir}`);
}
function logTail() {
  try {
    return fs.readFileSync(logFile, 'utf8').split('\n')
      .filter(l => /error|exception|fail|abort|executeMethod|OracleProbe/i.test(l)).slice(-12).join('\n  | ');
  } catch { return '(日志不可读)'; }
}
let ok = exists(tmpOut);
if (!ok) {
  const errFile = tmpOut + '.error';
  const why = exists(errFile) ? fs.readFileSync(errFile, 'utf8')
    : r.error?.code === 'ETIMEDOUT' ? `超时 ${timeoutSec}s(许可证未激活/编译卡死?)`
    : `Unity 退出码 ${r.status}(常见:许可证未激活/脚本编译错/探针异常)`;
  cleanupCopy();
  info(`日志关键行(${logFile}):\n  | ${logTail()}`);
  fail(`采集失败: ${why}`);
}
const frames = readJson(tmpOut);
// 探针自述(sidecar):动态挂载/入口异常等降级事实并入溯源头,响亮提示
let probeMeta = null;
if (exists(tmpOut + '.probe-meta.json')) {
  probeMeta = readJson(tmpOut + '.probe-meta.json');
  if (probeMeta.attachedDynamically) info('⚠ 组件为动态挂载(场景绑定 missing):场景序列化字段未注入,真值置信降级,meta 已标注');
  if (probeMeta.invokeError) info(`⚠ 入口调用中途异常(之前的状态仍有效): ${probeMeta.invokeError}`);
}
// 溯源头(§6:没有溯源的真值不可信)
let upstreamCommit = null;
try {
  const g = spawnSync('git', ['-C', args.project, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8', shell: process.platform === 'win32' });
  if (g.status === 0) upstreamCommit = g.stdout.trim();
} catch { /* 无 git → 用指纹 */ }
const projVerFile = path.join(args.project, 'ProjectSettings', 'ProjectVersion.txt');
const unityVersion = exists(projVerFile) ? (fs.readFileSync(projVerFile, 'utf8').match(/m_EditorVersion:\s*(\S+)/) || [])[1] : null;
writeJson(args.out, {
  meta: {
    captureTool: 'capture-unity@1.1.0',
    upstreamCommit, upstreamFingerprint: fpBefore.slice(0, 16),
    determinism: probeCfg.determinism, tick: probeCfg.tick, targetType: probeCfg.targetType,
    fields: probeCfg.fields, unityVersion, capturedAt: new Date().toISOString(),
    probe: probeMeta,
  },
  frames,
});
// 还原校验:源工程指纹必须没变(铁律②)
const fpAfter = fingerprint(args.project);
if (fpBefore !== fpAfter) info('⚠ 警告:源工程指纹变化!采集流程不应触碰源工程,请排查(这违反零侵入铁律)');
else info('④ 还原校验通过:源工程未被触碰(指纹一致)');
cleanupCopy();
fs.rmSync(tmpOut, { force: true });
info(`✓ 真值已采集: ${args.out}(${frames.length} 帧,含溯源头)`);
