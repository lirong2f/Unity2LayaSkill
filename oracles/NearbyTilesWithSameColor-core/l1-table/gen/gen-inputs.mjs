// NearbyTilesWithSameColor-core L1 输入清单生成器(确定性,无随机)。
// 覆盖卡 criteria 要求的点击消除输入组合(消除核心:同色四连通泛洪):
//   case0  empty-click        点击空格(无 tile)            → 空集(elim 0)
//   case1  isolated-no-nbr    点击格四邻无同色(被异色包围)  → 空集(cs:106 isTileActive 守卫,本块不进销毁)
//   case2  pair-horizontal    一对同色(横)                  → 2
//   case3  pair-vertical      一对同色(纵)                  → 2
//   case4  L-shape            一片(L 形 3 格)               → 3
//   case5  square-2x2         一片(2x2 方块)                → 4
//   case6  whole-column       整列同色(5 格,点内部)        → 5
//   case7  color-barrier      不同色隔断(行内异色挡断)        → 2(只消点击侧连通块)
//   case8  diagonal-only      对角不算邻(只四连通)           → 0
//   case9  plus-cross         点击区域内部(十字 5 格)         → 5
//   case10 two-separate       两个分离同色区(连通性)          → 2(另一区不被波及)
//   case11 big-blob-8         大连通块(3x3 缺一角=8 格)       → 8(scoreDelta=64)
//   case12 mixed-flood-stop   混色:泛洪只取同色             → 3
// 真值语义(NearbyTilesWithSameColor.cs:37-49/82-114/116-127):点击 tile → 四邻(±1,无对角)同色检测
//   → Destroy 邻居 + 自身(isTileActive 守卫)→ 被销毁 tile 的 OnDestroy 递归 CheckNearbyTiles 泛洪整片同色四连通域;
//   点击格无 tile 或四邻无同色 → 无任何 Destroy(空集)。名为 bottomCollider 的具名碰撞体不是 tile(无 tileColor),
//   不出现在 tiles 输入中(其按名跳过 + 作下落地板属运行时层,L2/L3 验,本纯函数层不建模)。
//   combo 增量 == 被消除 tile 数 == elim 集合大小;scoreDelta == combo*combo(本类 Move 唯一累加)。
// mode 维度同时覆盖 bestScoreKey(cs:69-77):mode 0→bestScoreStandard / 1→bestScoreTime / 其余→null。
// inputs 不预算 elim 集合,交由 dotnet(Program.cs 忠实递归模拟)与移植端(computeEliminatedRegion)各自跑出来对比。
// 重采:node gen-inputs.mjs(写同目录 inputs.json)。
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// 工厂:tiles=[{x,y,color}]
const t = (x, y, color) => ({ x, y, color });

const cases = [
  // case0 点击空格(无 tile):棋盘有一 2x2 同色块,点击落在 (5,5) 空处
  { caseId: 0, label: "empty-click", mode: 0,
    tiles: [t(0,0,1), t(1,0,1), t(0,1,1), t(1,1,1)], clickX: 5, clickY: 5 },

  // case1 点击格四邻全异色(无同色邻 → 本块不被消除)
  { caseId: 1, label: "isolated-no-nbr", mode: 1,
    tiles: [t(0,0,1), t(1,0,2), t(0,1,3)], clickX: 0, clickY: 0 },

  // case2 一对同色(横向相邻)
  { caseId: 2, label: "pair-horizontal", mode: 2,
    tiles: [t(0,0,1), t(1,0,1)], clickX: 0, clickY: 0 },

  // case3 一对同色(纵向相邻),点上格
  { caseId: 3, label: "pair-vertical", mode: -1,
    tiles: [t(0,0,1), t(0,1,1)], clickX: 0, clickY: 1 },

  // case4 L 形 3 格
  { caseId: 4, label: "L-shape", mode: 0,
    tiles: [t(0,0,1), t(1,0,1), t(1,1,1)], clickX: 0, clickY: 0 },

  // case5 2x2 方块,点对角入口
  { caseId: 5, label: "square-2x2", mode: 1,
    tiles: [t(0,0,1), t(1,0,1), t(0,1,1), t(1,1,1)], clickX: 1, clickY: 1 },

  // case6 整列同色 5 格,点中间(验泛洪到整列)
  { caseId: 6, label: "whole-column", mode: 0,
    tiles: [t(0,0,1), t(0,1,1), t(0,2,1), t(0,3,1), t(0,4,1)], clickX: 0, clickY: 2 },

  // case7 不同色隔断:行 [1,1,2,1,1] 点最左,异色 x=2 挡断,只消 {(0,0),(1,0)}
  { caseId: 7, label: "color-barrier", mode: 1,
    tiles: [t(0,0,1), t(1,0,1), t(2,0,2), t(3,0,1), t(4,0,1)], clickX: 0, clickY: 0 },

  // case8 仅对角相邻(四连通下无同色邻 → 空集)
  { caseId: 8, label: "diagonal-only", mode: 2,
    tiles: [t(0,0,1), t(1,1,1)], clickX: 0, clickY: 0 },

  // case9 十字 5 格,点中心
  { caseId: 9, label: "plus-cross", mode: 0,
    tiles: [t(1,1,1), t(0,1,1), t(2,1,1), t(1,0,1), t(1,2,1)], clickX: 1, clickY: 1 },

  // case10 两个分离同色区(中间 x=2,3 为空),点左区 → 不波及右区
  { caseId: 10, label: "two-separate", mode: 1,
    tiles: [t(0,0,1), t(1,0,1), t(4,0,1), t(5,0,1)], clickX: 0, clickY: 0 },

  // case11 3x3 缺右上角 = 8 格连通(scoreDelta=64)
  { caseId: 11, label: "big-blob-8", mode: 0,
    tiles: [t(0,0,1), t(1,0,1), t(2,0,1), t(0,1,1), t(1,1,1), t(2,1,1), t(0,2,1), t(1,2,1)], clickX: 0, clickY: 0 },

  // case12 混色泛洪只取同色:color1 {(0,0),(1,0),(1,1)},color2 {(2,0),(2,1)} 相邻但不被消
  { caseId: 12, label: "mixed-flood-stop", mode: -1,
    tiles: [t(0,0,1), t(1,0,1), t(1,1,1), t(2,0,2), t(2,1,2)], clickX: 0, clickY: 0 },
];

const out = join(dirname(fileURLToPath(import.meta.url)), "inputs.json");
writeFileSync(out, JSON.stringify({ cases }, null, 1));
console.log(`wrote ${out}: ${cases.length} cases`);
