---
id: cand-regression-rerun-verdict-out
status: guessed
source: inferred
candidate_type: new
staged_at: 2026-06-12
staged_by: detection-agent
---
## 候选内容
检测流程教训(AddNewTiles-interaction 检测时发现):共享 output 文件的卡改动后回归复跑 L1,复刻员重生成了 laya.json(12:25)但 compare 未带 --out,oracles/AddNewTiles-core/l1-table/verdict.json 仍停留在 12:02 的 compare@1.0.0 旧裁决 —— 磁盘裁决与口头报告(compare@1.1.0)漂移。规约:任何回归复跑必须带 --out 覆写同目录 verdict.json,使 oracles/ 内裁决文件永远等于最新一次真实运行;检测员独立复跑已确证本次 pass(1121 帧, alignShift=0),属流程瑕疵非行为缺陷。
## 历史
- 2026-06-12 进入暂存区(candidate_type=new)
