---
id: feat-overlapcircle-grid
kind: feature
unity_feature: UnityEngine.Physics2D.OverlapCircle(point, radius=0, layerMask)(存在性点查询)
laya_impl: [位置 Math.round 后入 Map<'x,y',cell> 网格占位查询(不启用物理引擎), 邻居查询即 get((x±1)+','+y), 命中的具名非 tile 碰撞体按名排除]
category: physics
status: verified
source: oracle-verified
verified_by: AvailableMoves-core L1 verdict=pass(17帧,compare@1.1.0,epsilon=1e-9)
---
## 怎么实现
半径0+单层掩码的 OverlapCircle 实为该格点有没有碰撞体的存在性查询(用于 ±1 四邻同色检测)。Laya 等价:节点逻辑坐标 Math.round 后入 Map,邻居查询即 get((x±1)+','+y)。AvailableMoves-core L1 真值表 dotnet(C# 原样循环+字典) vs TS Map 实现 17 case 全等。
## 坑
- 契约是布尔 any 存在同色四邻,与遍历顺序无关,FindGameObjectsWithTag 顺序不保证也无碍。
- 命中的具名非 tile 碰撞体(bottomCollider)按名排除,与 Unity col.gameObject.name 判式同构。
- 网格须查询前一次性建好;若循环中有移动(NearbyTilesWithSameColor.Move 逐格下移)则每步同步更新占位。
- bottomCollider 横贯全场宽(localScale x=100),下落地板判定须用整行 y 阈值而非单格占位,否则 x≠0 列穿地。
## 示例
Physics2D.OverlapCircle(new Vector2(x+1,y), 0, mask) → grid.get((x+1)+','+y)
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-overlapcircle-zero-radius-grid)
