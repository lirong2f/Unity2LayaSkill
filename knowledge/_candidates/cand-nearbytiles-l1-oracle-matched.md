---
id: cand-nearbytiles-l1-oracle-matched
category: lifecycle
status: guessed
source: oracle-verified
candidate_type: note
target: cand-destroy-deferred-vs-immediate
machine_oracle_matched: true
machine_tol_margin: 1e-9
machine_confidence: high
evidence: oracle-run-2026-06-16#NearbyTilesWithSameColor-core
staged_at: 2026-06-16
staged_by: detection-NearbyTilesWithSameColor
---
## 候选内容
L1 真值验证通过(compare verdict=pass,13/13 case 整数/字符串精确相等,maxAbsErr=0,epsilon=1e-9,余量满档)。dotnet 端 Program.cs 按 NearbyTilesWithSameColor.cs 方法结构忠实建模消除级联(OnMouseDown→CheckNearbyTiles→CheckTheColors→Destroy→OnDestroy 递归),Unity Destroy 帧末延迟级联用『立即销毁(FindAt 排除 destroyed)+ DestroyTile 幂等守卫』等价替换;移植端 computeEliminatedRegion(BFS)输出与之逐元素一致。核心实证:cand-destroy-deferred-vs-immediate 的『延迟 vs 立即销毁』在最终消除集合上恒等 —— 会跑 CheckNearbyTiles 的节点={点击格}∪{被销毁节点},一个 tile 被销毁 iff 它是某 runner 的同色四邻 iff 经同色四连通从点击格可达;延迟/立即只影响级联中间帧可见性(judge=short-window 已排除中间帧),不改最终集合。连带实证:cand-overlapcircle-zero-radius-grid(±1 取整网格格点查询=半径0+单层 OverlapCircle)、四连通无对角、不同色隔断、孤立块(cs:106 isTileActive 守卫)点击空集;cand-playerprefs-localstorage-int 的 bestScoreKey(mode 0→bestScoreStandard/1→bestScoreTime/else null)与 scoreDelta=combo*combo 一并 13 例精确对齐。bottomCollider 不入 tiles(非 tile)、其按名跳过+作地板属运行时层,本纯函数层不建模(L2/L3 验)。复刻员文件头 cand 标注与本条互为港/检双签。

## 指向条目
[[cand-destroy-deferred-vs-immediate]]
## 历史
- 2026-06-16 进入暂存区(candidate_type=note)
