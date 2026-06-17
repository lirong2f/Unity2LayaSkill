---
id: cand-bottomcollider-wide-vs-single-cell
kind: feature
category: physics
status: guessed
source: unity-prefab-asset
candidate_type: note
machine_confidence: high
evidence: E:/unityProject/projectColorBlock/Assets/Color Blocks/Resources/bottomCollider.prefab(BoxCollider2D size 1x1, m_LocalScale x:100, m_Layer:0);detect@AvailableMoves-core L1
staged_at: 2026-06-12
staged_by: detection-agent
---
## 候选内容
检测员一手资产核验:bottomCollider.prefab 是 BoxCollider2D(size 1x1)+ localScale x=100 → 实际是横贯全场宽 100 单位的地板碰撞体,Default 层。AvailableMoves 网格模型把它建成单格 {x:0,y:-rows/2-1} 与 Unity 行为完全等价——但仅因 cs:54 按名排除语义下『命中 bottomCollider→跳过』与『查询落空→跳过』结果相同(本卡 L1 已双端验证)。跨卡警示:NearbyTilesWithSameColor.Move 的下落 while 循环把 bottomCollider 当地板,该语义下任意 x 列的下方查询都会命中宽碰撞体,单格建模会让 x≠0 的列穿地——该卡网格实现必须把底边界建成整行(或按 y 阈值判定),不能照搬本卡的单格 extras 形态。
## 历史
- 2026-06-12 进入暂存区(candidate_type=note)
