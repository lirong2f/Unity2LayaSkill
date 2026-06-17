#!/usr/bin/env node
// package — 构建可分发产物:版本目录 + 压缩包 + 更新日志骨架(§12 商品门的机械部分)
// 用法: node package.mjs --name <产品名> --version <x.y.z> [--root <仓库根>] [--include src,docs/api,examples,README.md,LICENSE]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs, writeText, exists, info, fail } from '../_lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
if (!args.name || !args.version) fail('用法: --name <产品名> --version <x.y.z> [--include a,b,c]');
if (!/^\d+\.\d+\.\d+/.test(String(args.version))) fail('版本号须是语义化版本 x.y.z');
const root = args.root || process.cwd();
const include = String(args.include || 'src,docs/api,examples,README.md,LICENSE').split(',').map(s => s.trim());

const distName = `${args.name}-${args.version}`;
const distDir = path.join(root, 'dist', distName);
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

let copied = 0, missing = [];
for (const item of include) {
  const src = path.join(root, item);
  if (!exists(src)) { missing.push(item); continue; }
  const dst = path.join(distDir, item);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.cpSync(src, dst, { recursive: true });
  copied++;
}
if (missing.length) info(`⚠ 缺少(跳过): ${missing.join(', ')} —— 商品门要求文档/示例齐,缺的先补`);

// 更新日志:已有则追加段落骨架,没有则新建
const clog = path.join(root, 'CHANGELOG.md');
const stamp = new Date().toISOString().slice(0, 10);
const section = `## ${args.version} (${stamp})\n\n- (填:本版移植了哪些模块 / 修了什么 / 已知差异白名单变化)\n\n`;
const old = exists(clog) ? fs.readFileSync(clog, 'utf8') : '# 更新日志\n\n';
if (!old.includes(`## ${args.version} `)) writeText(clog, old.replace(/(# 更新日志\n\n)/, `$1${section}`));
fs.copyFileSync(clog, path.join(distDir, 'CHANGELOG.md'));

// 产物清单 + 压缩包(win 用 Compress-Archive,其它 tar)
writeText(path.join(distDir, 'MANIFEST.txt'), `name: ${args.name}\nversion: ${args.version}\nbuiltAt: ${new Date().toISOString()}\nincluded: ${include.filter(i => !missing.includes(i)).join(', ')}\n`);
const zipPath = path.join(root, 'dist', `${distName}.zip`);
fs.rmSync(zipPath, { force: true });
const zip = process.platform === 'win32'
  ? spawnSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path "${distDir}\\*" -DestinationPath "${zipPath}"`], { encoding: 'utf8' })
  : spawnSync('tar', ['-czf', zipPath.replace(/\.zip$/, '.tar.gz'), '-C', path.dirname(distDir), distName], { encoding: 'utf8' });
if (zip.status !== 0) info(`⚠ 压缩失败(${(zip.stderr || '').slice(0, 200)}),目录产物仍可用: ${distDir}`);

info(`✓ 打包完成: ${distDir}(${copied}/${include.length} 项)${zip.status === 0 ? ` + ${zipPath}` : ''}`);
info('  提醒:过商品门前自查 —— 接口文档(gen-api-docs)/示例工程/迁移指南/更新日志 是否都填实了');
