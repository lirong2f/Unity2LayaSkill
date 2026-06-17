#!/usr/bin/env node
// kb-stage — 把候选知识写入暂存区 knowledge/_candidates/(自动闭环只用它,绝不直接写正式库)
// 候选四类 candidate_type: new(新映射) | append(给已有条目补提示) | broken(用错追溯,建议标失效) | note(人工解释/验证流程记录)
// 用法:
//   node kb-stage.mjs --id cand-foo --candidate_type new --kind api --unity U.X --laya Laya.X --category math \
//        --source oracle-verified --note "说明" \
//        [--oracle-matched true --tol-margin 0.002 --confidence high --evidence oracle-run-2026-06-11#FooController]
//   node kb-stage.mjs --id cand-fix-1 --candidate_type broken --target map-vector3 --note "用了它,结果第37帧纵轴错;已改取负"
import path from 'node:path';
import { parseArgs, writeText, info, fail, exists, readText } from '../_lib/common.mjs';
import { candidatesDir } from './lib.mjs';
import { serializeEntry } from '../_lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
const root = args.root || process.cwd();
if (!args.id) fail('缺 --id(候选编号,建议 cand- 前缀)');
if (!args.candidate_type) fail('缺 --candidate_type(new|append|broken|note)');
if (!args.note) fail('缺 --note(候选内容/解释/追溯,必填 —— 记录是给人挑选入库的料)');

const stamp = new Date().toISOString().slice(0, 10);
const entry = {
  fm: {
    id: args.id,
    kind: args.kind,
    unity: args.unity, unity_feature: args.unity_feature,
    laya: args.laya, laya_impl: args.laya_impl ? String(args.laya_impl).split('|').map(s => s.trim()) : undefined,
    category: args.category,
    status: 'guessed',                       // 候选一律 guessed,入正式库时由 kb-promote 按证据定
    source: args.source || 'inferred',
    candidate_type: args.candidate_type,
    target: args.target,                     // append/broken 指向的正式库条目
    // 机器初判:人扫一眼就能快判,不必从零复核(§9 补点一)
    machine_oracle_matched: args['oracle-matched'],
    machine_tol_margin: args['tol-margin'],
    machine_confidence: args.confidence,
    evidence: args.evidence,
    staged_at: stamp,
    staged_by: args.by || 'detection-agent',
  },
  body: `## 候选内容\n${args.note}\n${args.target ? `\n## 指向条目\n[[${args.target}]]\n` : ''}## 历史\n- ${stamp} 进入暂存区(candidate_type=${args.candidate_type})`,
};

const file = path.join(candidatesDir(root), `${args.id}.md`);
if (exists(file) && !args.force) fail(`候选 ${args.id} 已存在(${file}),换 id 或加 --force 覆盖`);
writeText(file, serializeEntry(entry));
info(`✓ 候选已入暂存区: ${file}(等人工经 gen-status 清单 → kb-promote 收割;不收割也不影响交付)`);
