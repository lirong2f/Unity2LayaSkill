---
id: cand-border-prefab-no-collider2d
kind: feature
category: physics
status: guessed
source: unity-prefab-asset
candidate_type: note
machine_confidence: high
evidence: E:/unityProject/projectColorBlock/Assets/Color Blocks/Resources/border.prefab(m_Layer:0,无任何 Collider2D 组件);detect@AvailableMoves-core L1
staged_at: 2026-06-12
staged_by: detection-agent
---
## 候选内容
检测员一手资产核验:border.prefab 在 Default 层(m_Layer:0)但不含任何 Collider2D 组件 → Physics2D.OverlapCircle 半径0+层掩码1 的点查询永远打不到 border;Default 层可被命中的非 tile 碰撞体仅 bottomCollider(按名排除)。这把 AvailableMoves-core 复刻员的 inferred 点『其它无 TileColor 碰撞体形态在本作 Default 层不存在』升级为资产级已证,也给 cand-overlapcircle-zero-radius-grid 的网格等价前提补上证据:网格索引只需建模 tile+bottomCollider 两类占位即与 Unity 物理点查询行为一致(否则 Unity 端 cs:55 GetComponent<TileColor> 会 NRE,而游戏实际可玩,反证亦成立)。
## 历史
- 2026-06-12 进入暂存区(candidate_type=note)
