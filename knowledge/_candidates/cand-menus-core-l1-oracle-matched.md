---
id: cand-menus-core-l1-oracle-matched
category: verify
status: guessed
source: oracle-verified
candidate_type: note
machine_oracle_matched: true
machine_tol_margin: 1e-9
machine_confidence: high
evidence: oracle-run-2026-06-16#Menus-core
staged_at: 2026-06-16
staged_by: detection-Menus-core
---
## 候选内容
Menus-core L1 真值验证 compare verdict=pass(12/12 帧,0 absErr,epsilon=1e-9 全余量,见 oracles/Menus-core/l1-table/)。确认两件事:(1) Menus 九个入口方法对 Vars 静态状态机的写入契约逐帧精确(StandardMode→mode=0/score=0/currentMenu=1;TimeMode→mode=1;StartTheGame→rows=20/cols=10;ShowPauseMenu/HidePauseMenu 的 pause/timeScale 成对 (1,0)↔(0,1);ReplayTransition→cm=2;BackToMainMenuTransition→cm=0;Replay/BackToMainMenu→RestartVariables 复位 score=0 且 restart=1/pause=0/timeScale=1)。(2) 映射 cand-timescale-timer-scale(UnityEngine.Time.timeScale → Laya.timer.scale)首次拿到 oracle 证据:第 4/5 帧 pause 暂停-恢复处 timeFactor 0↔1 两端逐字一致 —— 该 core 卡仅验 scale 数值口径,Unity 全局停摆 vs Laya 仅冻 timer/缓动 的语义差仍需 L2/L4 端到端确认,不因本 L1 自动升级。L1 配方复用:带 @regClass()/extends Laya.Script 的文件走 tsc→CJS+最小垫片(cand-l1-decorated-ts-node-shim);dotnet net10 用 'dotnet run -v q -- <out>' 真值写文件(cand-dotnet-run-nologo-net10);timeScale 观测名含 'scale' 命中 compare SPATIAL_HINT,用别名 timeFactor 规避(已记 capture.json)。
## 历史
- 2026-06-16 进入暂存区(candidate_type=note)
