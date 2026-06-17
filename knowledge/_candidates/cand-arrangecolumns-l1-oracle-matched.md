---
id: cand-arrangecolumns-l1-oracle-matched
category: lifecycle
status: guessed
source: oracle-verified
candidate_type: note
target: cand-destroy-deferred-vs-immediate
machine_oracle_matched: true
machine_tol_margin: 1e-9
machine_confidence: high
evidence: oracle-run-2026-06-16#ArrangeColumns
staged_at: 2026-06-16
staged_by: detection-ArrangeColumns
---
## 候选内容
L1 真值验证通过(compare verdict=pass,6/6 case 整数精确相等,maxAbsErr=0,epsilon=1e-9,余量满档)。dotnet 端 Program.cs 原样抄入 ArrangeColumns.cs:14-21 的 i/j 双层循环(Destroy 帧末延迟 → 空列不出数组、内层 j 从 i 自身起跳含空列自己逐个 x-1、多空列叠加,最后只输出 childCount!=0 存活列的 x);移植端 ArrangeColumns.compactColumns 输出与之逐元素一致。覆盖 6 组:无空列[0,1,2,3,4]/首列空[0,1,2,3]/中间空[0,1,2,3]/末列空[0,1,2,3]/连续两空(col1,2)[0,1,2]/间隔两空(col1,3)[0,1,2]。结论:cand-destroy-deferred-vs-immediate 的『延迟销毁→中间态仍参与位移叠加』在本卡被纯函数吸收的做法已 oracle 实证可信,deferred-destroy quirk 不是实现错、不可『优化』掉空列自减。复刻员的 cand-arrangecolumns-compact-applied 落地记录与本条互为港/检双签。

## 指向条目
[[cand-destroy-deferred-vs-immediate]]
## 历史
- 2026-06-16 进入暂存区(candidate_type=note)
