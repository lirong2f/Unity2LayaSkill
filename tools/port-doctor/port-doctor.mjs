#!/usr/bin/env node
// port-doctor — 开局环境自检 + 任务说明源材料校验(§3)
// 设计:降级而非崩溃 —— 每个缺口翻译成一条降级路径;只有「硬问题」(说有却没有)打回人补
// 用法: node port-doctor.mjs --task porting-task.yaml [--root <仓库根>]
// 退出码: 0=可开工(可能带降级) 2=有硬问题(打回补充,循环) 1=运行错误
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs, readYaml, writeJson, walk, exists, info, fail } from '../_lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
const root = args.root || process.cwd();
const taskFile = args.task || path.join(root, 'porting-task.yaml');
if (!exists(taskFile)) fail(`找不到任务说明 ${taskFile} —— 它是唯一前置输入,先按模板填好(见 porting-task.yaml)`, 2);
const task = readYaml(taskFile);

const issues = [];   // 硬问题:{field, problem, fix}(打回)
const env = {};      // 能力矩阵
const hard = (field, problem, fix) => issues.push({ field, problem, fix });

function cmdVersion(cmd, vArgs = ['--version']) {
  try {
    const r = spawnSync(cmd, vArgs, { encoding: 'utf8', shell: process.platform === 'win32' });
    if (r.status === 0) return (r.stdout || r.stderr || '').trim().split('\n')[0];
  } catch { /* not found */ }
  return null;
}

/* ================= Unity 侧 ================= */
const unity = { status: 'blocked', editors: [], batchmode: 'unknown' };
// 编辑器安装扫描(Hub 默认路径 + 任务说明显式路径)
const hubRoots = [
  'C:/Program Files/Unity/Hub/Editor',
  'C:/Program Files/Unity Hub/Editor',
  path.join(os.homedir(), 'Unity/Hub/Editor'),
  '/Applications/Unity/Hub/Editor',
];
if (task.unity?.editorPath && exists(task.unity.editorPath)) unity.editors.push(task.unity.editorPath);
for (const hr of hubRoots) {
  if (!exists(hr)) continue;
  for (const v of fs.readdirSync(hr)) unity.editors.push(path.join(hr, v));
}
const srcFilled = task.unity?.src && task.unity.src !== 'null';
const projFilled = task.unity?.project && task.unity.project !== 'null';
if (projFilled && !exists(task.unity.project))
  hard('unity.project', '路径不存在(说有却没有)', '补正确的 Unity 工程路径,或留空走文档降级');
if (srcFilled) {
  if (!exists(task.unity.src)) hard('unity.src', '路径不存在(说有却没有)', '补正确的 C# 源码路径,或填 null 走文档降级');
  else if (!walk(task.unity.src, ['.cs']).length) hard('unity.src', '目录里没有任何 .cs 文件', '确认路径指向插件源码,或填 null');
}
// 版本匹配:ProjectVersion.txt
if (projFilled && exists(task.unity.project)) {
  const pv = path.join(task.unity.project, 'ProjectSettings', 'ProjectVersion.txt');
  if (exists(pv)) {
    const projVer = (fs.readFileSync(pv, 'utf8').match(/m_EditorVersion:\s*(\S+)/) || [])[1];
    unity.projectVersion = projVer;
    if (task.unity.version && projVer && task.unity.version !== projVer)
      unity.versionWarning = `任务说明填 ${task.unity.version},工程实际 ${projVer} —— 行为可能漂移,须人确认`;
    const matched = unity.editors.find(e => projVer && e.includes(projVer));
    unity.matchedEditor = matched || null;
  }
  // 测试框架包(探针走 PlayMode 测试)
  const manifest = path.join(task.unity.project, 'Packages', 'manifest.json');
  unity.testFramework = exists(manifest) && fs.readFileSync(manifest, 'utf8').includes('com.unity.test-framework');
  if (!unity.testFramework) unity.note = '缺 com.unity.test-framework:capture-unity 会在隔离副本里自动补包清单(不动源工程)';
}
if (unity.editors.length && projFilled && exists(task.unity?.project) && srcFilled && exists(task.unity?.src)) {
  unity.status = 'ok';
  unity.batchmode = 'untested'; // 许可证/无界面能力须真启动一次才知道 → 阶段1 小样本打通时验证
  unity.batchmodeNote = '能否 -batchmode -nographics 取决于许可证激活,首次采集(阶段1)实测;失败则采集降级为人值守半自动';
} else if (srcFilled || projFilled) {
  unity.status = issues.some(i => i.field.startsWith('unity')) ? 'blocked' : 'degraded';
} else {
  unity.status = 'degraded';
  unity.degrade = '无 Unity 源码/工程(软缺口,如实声明):真值退化为读分析文档(来源=unity-analysis,置信中);受影响卡标 blocked 挂起等补,不标 human(§5)';
}

/* ================= Laya 侧 ================= */
const laya = { status: 'blocked' };
laya.node = cmdVersion('node', ['--version']);
if (!laya.node) hard('环境.node', '未检测到 Node.js', '安装 Node.js ≥18(Laya 命令行依赖它)');
if (task.laya?.project) {
  if (!exists(task.laya.project)) hard('laya.project', '路径不存在(说有却没有)', '补正确的 LayaAir 项目路径');
  else {
    const pkg = path.join(task.laya.project, 'package.json');
    laya.projectOk = true;
    if (exists(pkg)) {
      const p = JSON.parse(fs.readFileSync(pkg, 'utf8'));
      const deps = { ...p.dependencies, ...p.devDependencies };
      laya.engineDep = Object.keys(deps).find(d => /laya/i.test(d)) || null;
      laya.playwright = !!deps.playwright || exists(path.join(task.laya.project, 'node_modules', 'playwright'));
    }
    // LayaAir 3.x IDE 工程标志:根下 *.laya 文件(如 ColorBlock.laya)/ .laya 目录 / engine+settings 目录
    laya.ideProject = fs.readdirSync(task.laya.project).some(n => n.endsWith('.laya'))
      || exists(path.join(task.laya.project, '.laya'))
      || (exists(path.join(task.laya.project, 'engine')) && exists(path.join(task.laya.project, 'settings')));
    const layaFile = fs.readdirSync(task.laya.project).find(n => n.endsWith('.laya'));
    if (layaFile) {
      try { laya.engineVersion = JSON.parse(fs.readFileSync(path.join(task.laya.project, layaFile), 'utf8').replace(/^﻿/, '')).version; } catch { /* 非 JSON */ }
    }
  }
}
if (task.laya?.engineSrc && !exists(path.isAbsolute(task.laya.engineSrc) ? task.laya.engineSrc : path.join(task.laya.project || root, task.laya.engineSrc)))
  hard('laya.engineSrc', '引擎源码/类型声明路径不存在(说有却没有)', '补 LayaAir.d.ts 或引擎源码位置');
laya.pixelRenderAuto = !!laya.playwright; // E2 半自动像素比对能力
if (laya.projectOk && laya.node) laya.status = laya.engineDep || laya.ideProject ? 'ok' : 'degraded';
if (laya.status === 'degraded') laya.degrade = '项目在但未识别到 Laya 引擎依赖/IDE 工程 —— capture-laya 须在 Laya 真实运行时跑,先确认工具链(不退化裸 Node.js)';
if (!laya.pixelRenderAuto) laya.renderNote = '无 Playwright:E2 渲染项无半自动像素比对,直接进人工清单';

/* ================= 通用 ================= */
const dotnetV = cmdVersion('dotnet', ['--version']);
const dotnet = dotnetV ? { status: 'ok', version: dotnetV }
  : { status: 'degraded', reason: '未装 .NET 开发包:A 类纯算法无法 dotnet test 抽离,回退运行模式采集' };
const gitV = cmdVersion('git', ['--version']);
const git = gitV ? { status: 'ok', version: gitV }
  : { status: 'degraded', reason: '无 Git:工程还原校验改用文件哈希快照;上游比对用 upstream-diff 快照模式' };
let disk = { status: 'ok' };
try {
  const probe = path.join(os.tmpdir(), `port-doctor-${process.pid}.tmp`);
  fs.writeFileSync(probe, 'x'); fs.unlinkSync(probe);
  const sf = fs.statfsSync(os.tmpdir());
  disk.freeGB = Math.round(sf.bavail * sf.bsize / 1e9 * 10) / 10;
  if (disk.freeGB < 5) { disk.status = 'blocked'; hard('环境.磁盘', `临时目录剩余 ${disk.freeGB}GB < 5GB(隔离副本要用)`, '清理磁盘'); }
} catch { disk = { status: 'degraded', reason: '无法检测磁盘空间,采集前人工确认' }; }

/* ================= 任务说明其余源材料校验(对现实逐项核) ================= */
if (!task.target) hard('target', '没填「移植什么」', '填:整个插件 | 文件夹 X | 类 A,B | 功能 F');
if (!task.done || !task.done.length) hard('done', '没填「什么算完成」', '填验收门清单,如 [编译通过, Demo 跑通, 行为一致, 人工清单通过]');
// 声称要移植的类,在源码里找不找得到
if (srcFilled && exists(task.unity?.src) && task.target && /^[\w,\s]+$/.test(task.target) && !/插件|文件夹|功能/.test(task.target)) {
  const all = walk(task.unity.src, ['.cs']).map(f => fs.readFileSync(f, 'utf8')).join('\n');
  for (const cls of task.target.split(',').map(s => s.trim()).filter(Boolean))
    if (!new RegExp(`(class|struct|interface)\\s+${cls}\\b`).test(all))
      hard('target', `类 ${cls} 在源码里找不到`, '改移植范围,或补源码');
}
// 验证材料存在性
for (const [k, p] of Object.entries({ 'verify.unityScene': task.verify?.unityScene })) {
  if (!p) continue;
  const full = projFilled && exists(task.unity?.project) ? path.join(task.unity.project, 'Assets', p) : p;
  if (!exists(full) && !exists(p)) hard(k, `示例场景缺失: ${p}`, '补场景,或把该项标为人工');
}
for (const m of task.verify?.refMedia ?? [])
  if (!/^https?:/.test(m) && !exists(m) && !exists(path.join(root, m))) hard('verify.refMedia', `参考媒体缺失: ${m}`, '补文件或删掉该项');
for (const d of task.unity?.docs ?? [])
  if (!/^https?:/.test(d) && !exists(d) && !exists(path.join(root, d))) hard('unity.docs', `分析文档缺失: ${d}`, '补文件或删掉该项');

/* ================= 汇总裁决 ================= */
const canAutoVerify = unity.status === 'ok' && laya.status === 'ok';
const envReport = {
  tool: 'port-doctor@1.0.0', checkedAt: new Date().toISOString(),
  unity, laya, dotnet, git, disk,
  verdict: {
    canAutoVerify,
    renderToHuman: !laya.pixelRenderAuto,
    note: canAutoVerify
      ? '双端可用:A/B/C/D/E1 走自动闭环;E2/F 进人工清单'
      : '存在降级:能力矩阵每次开工重跑(环境会变);受限模块在状态面板响亮标注',
  },
};
writeJson(path.join(root, 'reports', 'env-report.json'), envReport);
const validation = { ok: issues.length === 0, issues };
writeJson(path.join(root, 'reports', 'validation-report.json'), validation);

info('═══ 能力矩阵(reports/env-report.json)═══');
for (const [k, v] of Object.entries({ unity, laya, dotnet, git, disk }))
  info(`  ${k.padEnd(7)} ${String(v.status).padEnd(9)} ${v.degrade || v.reason || v.batchmodeNote || ''}`);
info(`  自动验证可行: ${canAutoVerify}`);
if (issues.length) {
  info('\n═══ 资料问题清单(硬问题,打回补充;reports/validation-report.json)═══');
  for (const i of issues) info(`  ✗ [${i.field}] ${i.problem} → ${i.fix}`);
  info('\n循环规则:人补充/修正 → 重跑 port-doctor → 直到硬问题=0 才进移植流程(§3)');
  process.exit(2);
}
info('\n✓ 源材料校验通过(硬问题=0)。软缺口(如实声明的缺失)已按降级路径标注,可进移植流程。');
