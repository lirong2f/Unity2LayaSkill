#!/usr/bin/env node
// upstream-diff — 上游新版增量比对:只移植变化的部分(§12)
// 两种模式:
//   git:    --upstream <上游仓库> --old <commit> --new <commit>
//   快照:   --snapshot 生成当前指纹;--old-snapshot a.json --new-snapshot b.json 比对(上游不是 git 仓库时用)
// 输出受影响的移植用例卡清单(对照 manifest 的 sourceFile)
// 用法见 docs/upstream-diff.md
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { parseArgs, readJson, writeJson, walk, exists, info, fail } from '../_lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
const root = args.root || process.cwd();

/* ---------- 快照生成模式 ---------- */
if (args.snapshot) {
  const dir = args.upstream || args.snapshot;
  if (!exists(dir) || dir === true) fail('--snapshot <上游源码目录> [--out snap.json]');
  const files = {};
  for (const f of walk(dir, ['.cs'])) {
    files[path.relative(dir, f).replace(/\\/g, '/')] = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 16);
  }
  const out = args.out || path.join(root, 'reports', `upstream-snapshot-${new Date().toISOString().slice(0, 10)}.json`);
  writeJson(out, { tool: 'upstream-diff@1.0.0', dir: path.resolve(dir), takenAt: new Date().toISOString(), files });
  info(`✓ 快照已生成: ${out}(${Object.keys(files).length} 个 .cs)`);
  process.exit(0);
}

/* ---------- 取变更文件列表 ---------- */
let changed = [], added = [], removed = [];
if (args.upstream && args.old && args.new) {
  const r = spawnSync('git', ['-C', args.upstream, 'diff', '--name-status', args.old, args.new], { encoding: 'utf8', shell: process.platform === 'win32' });
  if (r.status !== 0) fail(`git diff 失败: ${r.stderr}`);
  for (const line of r.stdout.trim().split('\n').filter(Boolean)) {
    const [st, file] = line.split('\t');
    if (!file?.endsWith('.cs')) continue;
    if (st.startsWith('A')) added.push(file);
    else if (st.startsWith('D')) removed.push(file);
    else changed.push(file);
  }
} else if (args['old-snapshot'] && args['new-snapshot']) {
  const o = readJson(args['old-snapshot']).files, n = readJson(args['new-snapshot']).files;
  for (const f of Object.keys(n)) {
    if (!(f in o)) added.push(f);
    else if (o[f] !== n[f]) changed.push(f);
  }
  for (const f of Object.keys(o)) if (!(f in n)) removed.push(f);
} else {
  fail('模式:--snapshot <目录> | --upstream <仓库> --old <c1> --new <c2> | --old-snapshot a.json --new-snapshot b.json');
}

/* ---------- 对照 manifest:哪些卡受影响 ---------- */
const manifestFile = path.join(root, 'reports', 'port-manifest.json');
const cards = exists(manifestFile) ? (readJson(manifestFile).cards ?? readJson(manifestFile)) : [];
const norm = f => f.replace(/\\/g, '/');
const hitBy = files => cards.filter(c => c.sourceFile && files.some(f => norm(f).endsWith(norm(c.sourceFile)) || norm(c.sourceFile).endsWith(norm(f))));
const affected = hitBy([...changed, ...removed]);
const report = {
  tool: 'upstream-diff@1.0.0', comparedAt: new Date().toISOString(),
  changed, added, removed,
  affectedCards: affected.map(c => c.id),
  newWork: added.length ? `新增 ${added.length} 个源文件 → 走 code-scan 增量剖析生成新卡` : null,
  next: affected.length
    ? `受影响 ${affected.length} 张卡:state 置回 queued 重走复刻自验闭环;其真值需按新上游版本重采(看 oracle.json 溯源头的 upstreamCommit)`
    : '已移植模块零受影响(增量为其它文件)',
};
writeJson(path.join(root, 'reports', 'upstream-diff-report.json'), report);
info(JSON.stringify(report, null, 2));
