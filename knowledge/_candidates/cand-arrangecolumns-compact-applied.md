---
id: cand-arrangecolumns-compact-applied
status: guessed
source: inferred
candidate_type: note
target: cand-destroy-deferred-vs-immediate
staged_at: 2026-06-16
staged_by: porting-ArrangeColumns
---
## 候选内容
落地记录(ArrangeColumns 卡,L0 pass 2026-06-16):列压缩位移真值抽为 static compactColumns(cols:{x,childCount}[]):number[] test-export,逐字镜像源码 i/j 双层循环——内层 j 从 i 自身起跳、空列也减 1(随后剔除不进输出),多个空列效果叠加(存活列 j 最终 x = 原 x - 索引<j 的空列数)。Unity Destroy 延迟到帧末的 quirk 被纯函数吸收(空列继续参与 j 循环的叠加),MoveCol 接线层只需『循环内标记空列→循环后统一 node.destroy()→把 survivorXs 按存活序写回存活列(保留原 y)』即可保持中间态轨迹与最终位置一致,且 L0 签名检查(compactColumns)直接覆盖 L1 真值入口(同 AddNewTiles.computeRefillPlacements/AvailableMoves.resolveMoves 做法)。复用件:Invoke→timer.once(250,this,fn,undefined,false)+onDestroy timer.clear(cand-invoke-stacking-coverbefore);列查找 findNodesByTag(TAG_COLUMN)+column<N> 名升序钉创建序(cand-findtag-order-pinning/cand-tag-equivalent-single-source);GameObject.Find('GameManager').GetComponent<AvailableMoves>().Moves() → findNodeByName DFS + getComponent + 判空守卫(cand-gameobject-find-name-walk)。本类全程不碰 Vars.numberOfTiles(观测须平线)。

## 指向条目
[[cand-destroy-deferred-vs-immediate]]
## 历史
- 2026-06-16 进入暂存区(candidate_type=note)
