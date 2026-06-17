# 移植状态面板(gen-status 生成,勿手改)

> 生成于 2026-06-17T10:27:10.500Z

## 环境能力矩阵

| 项 | 状态 | 备注 |
|---|---|---|
| unity | ok | 能否 -batchmode -nographics 取决于许可证激活,首次采集(阶段1)实测;失败则采集降级为人值守半自动 |
| laya | ok |  |
| dotnet | ok |  |
| git | ok |  |
| disk | ok |  |

自动验证可行: **true** · E2 渲染项 → 人工清单

## 移植进度

- 总卡数 **24** · 真值回归集 **13** 用例
- lane 分布: `auto`=11 · `semi-auto`=4 · `human`=9
- state 分布: `passed`=1 · `running`=14 · `queued`=9
- 代码类型: A=1 · F=9 · B=8 · C=4 · E2=2

## 逐卡明细

| id | 类型 | lane | state | 验证层 | 输出 |
|---|---|---|---|---|---|
| AddNewTiles-core | A | auto | passed | L0 L1 | src/ColorBlocks/AddNewTiles.ts |
| AddNewTiles-interaction | F | semi-auto | running | L0 L3 L4 | src/ColorBlocks/AddNewTiles.ts |
| ArrangeColumns | B | auto | running | L0 L1 L2 L3 | src/ColorBlocks/ArrangeColumns.ts |
| AvailableMoves-core | B | auto | running | L0 L1 L2 | src/ColorBlocks/AvailableMoves.ts |
| AvailableMoves-interaction | F | human | queued | L0 L4 | src/ColorBlocks/AvailableMoves.ts |
| CreateTiles-core | B | auto | running | L0 L1 L2 | src/ColorBlocks/CreateTiles.ts |
| CreateTiles-ui | F | human | queued | L0 L4 | src/ColorBlocks/CreateTiles.ts |
| DestroyParticle | C | auto | running | L0 L2 L3 | src/ColorBlocks/DestroyParticle.ts |
| Menus-core | B | semi-auto | running | L0 L1 L2 | src/ColorBlocks/Menus.ts |
| Menus-ui | F | human | queued | L0 L3 L4 | src/ColorBlocks/Menus.ts |
| MenuTransitionAnimation-core | C | auto | running | L0 L2 L3 | src/ColorBlocks/MenuTransitionAnimation.ts |
| MenuTransitionAnimation-ui | F | human | queued | L0 L4 | src/ColorBlocks/MenuTransitionAnimation.ts |
| NearbyTilesWithSameColor-core | B | auto | running | L0 L1 L2 L3 | src/ColorBlocks/NearbyTilesWithSameColor.ts |
| NearbyTilesWithSameColor-interaction | F | human | queued | L0 L4 | src/ColorBlocks/NearbyTilesWithSameColor.ts |
| PlayButtonOptions-core | C | semi-auto | running | L0 L2 L3 | src/ColorBlocks/PlayButtonOptions.ts |
| PlayButtonOptions-ui | F | human | queued | L0 L4 | src/ColorBlocks/PlayButtonOptions.ts |
| Score-core | B | auto | running | L0 L1 L2 | src/ColorBlocks/Score.ts |
| Score-ui | E2 | human | queued | L0 L4 | src/ColorBlocks/Score.ts |
| Sound | F | semi-auto | running | L0 L2 L3 L4 | src/ColorBlocks/Sound.ts |
| TileColor-core | B | auto | running | L0 L1 L2 | src/ColorBlocks/TileColor.ts |
| TileColor-ui | E2 | human | queued | L0 L4 | src/ColorBlocks/TileColor.ts |
| TimeModeTimer-core | C | auto | running | L0 L2 L3 | src/ColorBlocks/TimeModeTimer.ts |
| TimeModeTimer-ui | F | human | queued | L0 L4 | src/ColorBlocks/TimeModeTimer.ts |
| Vars | B | auto | running | L0 L1 L2 | src/ColorBlocks/Vars.ts |

## 人工验证清单

未决 **13** · 已签收 **0**(全绿才过质量门的人工半边)

## 知识库

- 正式条目 90(verified=11 · guessed=79 · broken=0)

## 暂存区候选知识(做完产品后,人自行挑选 kb-promote 入库 —— 可选,不卡交付)

| 勾选 | 候选 id | 类型 | 对过真值 | 容差余量 | 置信 | 内容摘要 |
|---|---|---|---|---|---|---|
| ☐ | cand-arrangecolumns-compact-applied | note | ? | ? | ? | 落地记录(ArrangeColumns 卡,L0 pass 2026-06-16):列压缩位移真值抽为 static c |
| ☐ | cand-arrangecolumns-l1-oracle-matched | note | true | 1e-9 | high | L1 真值验证通过(compare verdict=pass,6/6 case 整数精确相等,maxAbsErr=0,e |
| ☐ | cand-border-prefab-no-collider2d | note | ? | ? | high | 检测员一手资产核验:border.prefab 在 Default 层(m_Layer:0)但不含任何 Collider |
| ☐ | cand-bottomcollider-wide-vs-single-cell | note | ? | ? | high | 检测员一手资产核验:bottomCollider.prefab 是 BoxCollider2D(size 1x1)+ l |
| ☐ | cand-menus-core-l1-oracle-matched | note | true | 1e-9 | high | Menus-core L1 真值验证 compare verdict=pass(12/12 帧,0 absErr,eps |
| ☐ | cand-move-floor-row-threshold-applied | append | ? | ? | high | 已在 NearbyTilesWithSameColor.Move 落地该卡的跨卡警示:下落 while 循环把 bott |
| ☐ | cand-nearbytiles-l1-oracle-matched | note | true | 1e-9 | high | L1 真值验证通过(compare verdict=pass,13/13 case 整数/字符串精确相等,maxAbsE |
| ☐ | cand-regression-rerun-verdict-out | new | ? | ? | ? | 检测流程教训(AddNewTiles-interaction 检测时发现):共享 output 文件的卡改动后回归复跑  |
| ☐ | cand-stage1-createtiles | note | ? | ? | high | 阶段1 小样本打通结论(2026-06-11):CreateTiles 棋盘算法整圈 pass(7 字段 2 帧,ora |
| ☐ | cand-tag-single-source-applied | note | ? | ? | high | 规约落地记录:AddNewTiles-interaction 卡已把列查找从『column<N> 名字正则自走树』改为统 |

收割: `node tools/kb/kb-promote.mjs --id <候选id> [--as <正式id>|--merge-into <条目id>|--reject --reason "…"]`

---
质量门 = 自动全 verified + 人工清单全绿;商品门 = 文档/示例/打包/版本齐(§12)。
