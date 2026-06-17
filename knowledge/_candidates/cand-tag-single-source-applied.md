---
id: cand-tag-single-source-applied
kind: verify
category: structure
status: guessed
source: inferred
candidate_type: note
target: cand-tag-equivalent-single-source
machine_confidence: high
evidence: src/ColorBlocks/AddNewTiles.ts collectColumns (L0 pass 2026-06-12)
staged_at: 2026-06-12
staged_by: porting-AddNewTiles-interaction
---
## 候选内容
规约落地记录:AddNewTiles-interaction 卡已把列查找从『column<N> 名字正则自走树』改为统一信源 findNodesByTag(root, TAG_COLUMN)(CreateTiles.ts 导出的 __unityTag 机制),名字 column<N> 仅保留一个职责 —— 解析 N 显式升序钉死『列索引→x』契约(FindGameObjectsWithTag 顺序未定义,不复刻);名字不合形的 tag 命中项防御性剔除。两职责分离后,Menus.ClearTheScene 按 tag 清场与 AddNewTiles/ArrangeColumns 取列共用同一机制,无漏清面。全插件剩余待对齐者:Score.ts 的 name='score' 当 tag(Menus-ui 卡处理时统一)。

## 指向条目
[[cand-tag-equivalent-single-source]]
## 历史
- 2026-06-12 进入暂存区(candidate_type=note)
