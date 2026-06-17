# upstream-diff

**名称** 上游版本增量比对:算出上游新版改了哪些源文件 → 映射到受影响的移植用例卡,只移植变化的部分。

**用法**
```
node tools/upstream-diff/upstream-diff.mjs --snapshot <上游源码目录> [--out snap.json]        # 生成指纹快照
node tools/upstream-diff/upstream-diff.mjs --old-snapshot a.json --new-snapshot b.json        # 快照比对(上游非 git)
node tools/upstream-diff/upstream-diff.mjs --upstream <上游仓库> --old <commit> --new <commit> # git 比对
```

**说明** 两种模式覆盖「上游是/不是 git 仓库」两种现实。变更文件(changed+removed)对照 `port-manifest.json` 的 `sourceFile` 找受影响卡;新增文件提示走 code-scan 增量剖析。受影响卡应 state 置回 `queued` 重走闭环,且其真值需按新上游版本重采(溯源头 `upstreamCommit` 即对照依据,§11 双向可追溯)。

**输入** 上游源码目录/仓库;快照 JSON(`{files: {相对路径: sha256前16位}}`)。

**输出** `reports/upstream-diff-report.json`:`{changed, added, removed, affectedCards, next}`;`--snapshot` 输出快照文件。

**退出码** `0` 成功;`1` 参数/git 失败。

**确定性** 只读 + 写报告/快照;同输入同输出。

**示例** 每次拿到上游新版先 `--snapshot` 存档,升级时新旧两份快照比对。

**失败场景** manifest 里卡没填 sourceFile → 匹配不到,受影响清单偏少(剖析员生成卡时必填 sourceFile);上游目录结构大改(文件改名)→ 显示为 删+增,对应卡人工确认。

**版本** 1.0.0 — 初版(2026-06-11)。
