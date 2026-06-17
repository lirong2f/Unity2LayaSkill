// AvailableMoves-core L1 输入清单生成器(确定性,无随机)。
// 覆盖卡 expected 三分支契约:
//   分支1(存在同色四邻):横邻/纵邻/负坐标邻/满盘单对(早退语义不可观测,结果为布尔 any);
//   分支2(无可消步且有 tile):对角同色不算/横排异色/同色隔2格/单 tile/bottomCollider 排除/满盘无邻接;
//   分支3(无 tile 升级):level 0→1、4→5(color→4)、9→10(color→5)、5→6 与 10→11(else-if 不再改 color)。
// 网格语义:tiles=[{x,y,c}](c=TileColor.tileColor),extras=[{x,y,name}] 仅建模 bottomCollider
// (Default 层无 TileColor 的具名碰撞体,检测中按名排除,AvailableMoves.cs:54)。
// 重采:node gen-inputs.mjs(写同目录 inputs.json)。
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const cases = [];
let id = 0;

// ---- 分支1:存在同色四邻 → hasAvailableMove=true,Vars 不变 ----
// case 0:横向同色对(level/color/canDestory 为非默认值,验证「分支1 不动 Vars」)
cases.push({ caseId: id++, level: 2, color: 3, canDestory: 0, tiles: [{ x: 0, y: 0, c: 1 }, { x: 1, y: 0, c: 1 }], extras: [] });
// case 1:纵向同色对
cases.push({ caseId: id++, level: 0, color: 3, canDestory: 1, tiles: [{ x: 3, y: -2, c: 2 }, { x: 3, y: -1, c: 2 }], extras: [] });
// case 2:负坐标区横向同色对(棋盘左下角形态,x/y 均为负)
cases.push({ caseId: id++, level: 1, color: 4, canDestory: 0, tiles: [{ x: -5, y: -10, c: 4 }, { x: -4, y: -10, c: 4 }], extras: [] });
// case 3:bottomCollider 在场 + 其正上方纵向同色对(排除不影响真邻接)
cases.push({ caseId: id++, level: 0, color: 3, canDestory: 1, tiles: [{ x: 0, y: -10, c: 3 }, { x: 0, y: -9, c: 3 }], extras: [{ x: 0, y: -11, name: "bottomCollider" }] });

// ---- 分支2:无同色邻接且场上有 tile → hasAvailableMove=false,Vars 不变 ----
// case 4:仅对角同色(对角不属四邻,不得判定有步)
cases.push({ caseId: id++, level: 7, color: 4, canDestory: 0, tiles: [{ x: 0, y: 0, c: 1 }, { x: 1, y: 1, c: 1 }, { x: 1, y: 0, c: 0 }, { x: 0, y: 1, c: 2 }], extras: [] });
// case 5:横排相邻但全异色
cases.push({ caseId: id++, level: 0, color: 3, canDestory: 1, tiles: [{ x: 0, y: 0, c: 0 }, { x: 1, y: 0, c: 1 }, { x: 2, y: 0, c: 2 }, { x: 3, y: 0, c: 0 }], extras: [] });
// case 6:同色但相隔 2 格(半径0 点查询打不到)
cases.push({ caseId: id++, level: 3, color: 5, canDestory: 1, tiles: [{ x: 0, y: 0, c: 1 }, { x: 2, y: 0, c: 1 }], extras: [] });
// case 7:单 tile,正下方是 bottomCollider(cs:54 按名排除 → 不比色、不 NRE)
cases.push({ caseId: id++, level: 0, color: 3, canDestory: 0, tiles: [{ x: 0, y: -10, c: 1 }], extras: [{ x: 0, y: -11, name: "bottomCollider" }] });
// case 8:孤立单 tile(四邻全空)
cases.push({ caseId: id++, level: 11, color: 5, canDestory: 1, tiles: [{ x: 0, y: 0, c: 0 }], extras: [] });

// ---- 分支3:场上无 tile → level++/阈值跳变/canDestoryTiles=true/Init(20+level,10+level) ----
// case 9:level 0→1(color 不变 3),canDestory false→true,Init(21,11)
cases.push({ caseId: id++, level: 0, color: 3, canDestory: 0, tiles: [], extras: [] });
// case 10:level 4→5 → color=4,Init(25,15)
cases.push({ caseId: id++, level: 4, color: 3, canDestory: 0, tiles: [], extras: [] });
// case 11:level 9→10 → color=5,Init(30,20)
cases.push({ caseId: id++, level: 9, color: 4, canDestory: 1, tiles: [], extras: [] });
// case 12:level 5→6 → else-if 均不命中,color 保持 4,Init(26,16)
cases.push({ caseId: id++, level: 5, color: 4, canDestory: 0, tiles: [], extras: [] });
// case 13:level 10→11 → color 保持 5,Init(31,21)
cases.push({ caseId: id++, level: 10, color: 5, canDestory: 1, tiles: [], extras: [] });
// case 14:升级分支不受 bottomCollider 残留影响(场上无 tile 但 bottomCollider 还在)
cases.push({ caseId: id++, level: 1, color: 3, canDestory: 0, tiles: [], extras: [{ x: 0, y: -11, name: "bottomCollider" }] });

// ---- 满盘用例(Init(20,10) 真实坐标域 x∈[-5,4], y∈[-10,9],200 tile + bottomCollider)----
// 无邻接着色公式:c = ((x+5) + 2*(y+10)) % 5 —— 右邻差1、上邻差2,模5均不为0 ⇒ 全盘无同色四邻
const fullBoard = [];
for (let x = -5; x <= 4; x++) {
    for (let y = -10; y <= 9; y++) {
        fullBoard.push({ x, y, c: ((x + 5) + 2 * (y + 10)) % 5 });
    }
}
// case 15:满盘无可消步 → 分支2(game-over 形态,Vars 不变)
cases.push({ caseId: id++, level: 3, color: 5, canDestory: 1, tiles: fullBoard.map(t => ({ ...t })), extras: [{ x: 0, y: -11, name: "bottomCollider" }] });
// case 16:同满盘,仅把 (4,8) 改成与 (4,9) 同色 → 制造唯一一对邻接 → 分支1
const oneMove = fullBoard.map(t => ({ ...t }));
const top = oneMove.find(t => t.x === 4 && t.y === 9);
oneMove.find(t => t.x === 4 && t.y === 8).c = top.c;
cases.push({ caseId: id++, level: 3, color: 5, canDestory: 1, tiles: oneMove, extras: [{ x: 0, y: -11, name: "bottomCollider" }] });

const out = join(dirname(fileURLToPath(import.meta.url)), "inputs.json");
writeFileSync(out, JSON.stringify({ cases }, null, 1));
console.log(`wrote ${out}: ${cases.length} cases`);
