---
id: cand-move-floor-row-threshold-applied
status: guessed
source: unity-prefab-asset
candidate_type: append
target: cand-bottomcollider-wide-vs-single-cell
machine_confidence: high
staged_at: 2026-06-16
staged_by: porting-NearbyTilesWithSameColor-core
---
## 候选内容
已在 NearbyTilesWithSameColor.Move 落地该卡的跨卡警示:下落 while 循环把 bottomCollider 当地板,横贯全场宽 → 任意 x 列下方查询都命中。实现 findFloorY(root)=bottomCollider 逻辑 y,终止条件用整行 y 阈值 belowY<=floorY(不是查 (x,floorY) 单格占位),规避 x!=0 列穿地。地板缺失(headless/无棋盘)返回 NaN,Move 退化为靠『下方有活 tile』+ 硬上限 guard(<100000)兜底,绝不死循环。findTileAt 只查 tag=tile 活节点,bottomCollider 不打 tile tag 不会被当作落点支撑。出处:NearbyTilesWithSameColor.cs:56-61 → NearbyTilesWithSameColor.ts Move/findFloorY

## 指向条目
[[cand-bottomcollider-wide-vs-single-cell]]
## 历史
- 2026-06-16 进入暂存区(candidate_type=append)
