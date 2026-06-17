// AddNewTiles-core L1 Laya 侧采样器:跑移植后的 computeRefillPlacements,
// 与 Program.cs(dotnet 真值)同输入同帧格式输出 laya.json。
// 前置:先把 AddNewTiles.ts(+Vars.ts)以 --module commonjs 编译到 <jsDir>
//   npx tsc --target es2017 --module commonjs --moduleResolution node \
//     --ignoreDeprecations 6.0 --experimentalDecorators --skipLibCheck \
//     --outDir <jsDir> <AddNewTiles.ts 绝对路径> <LayaAir.d.ts 绝对路径>
// 用法:node runner.cjs <jsDir 下 AddNewTiles.js 路径> <inputs.json> <laya.json>
const fs = require("node:fs");

// 最小 Laya 垫片(配方:cand-l1-decorated-ts-node-shim;范式同 Score-core run-laya.cjs):
// AddNewTiles-interaction 卡接线后,AddNewTiles.ts import 了 CreateTiles.ts,
// 该模块顶层 `const { regClass, property } = Laya` 在裸 Node 下会炸 ——
// 垫片只给身份等价物,不模拟引擎行为(L1 只测纯函数 computeRefillPlacements)。
global.Laya = {
    Script: class { }, Node: class { }, Sprite: class { pos() { return this; } },
    Slider: class { }, Texture: class { },
    timer: { once() { }, clear() { }, frameOnce() { } },
    stage: { addChild() { }, numChildren: 0, getChildAt() { return null; } },
    regClass: () => (c) => c,
    property: () => () => { },
};

const [, , modPath, inputsPath, outPath] = process.argv;
if (!modPath || !inputsPath || !outPath) {
    console.error("用法: node runner.cjs <AddNewTiles.js> <inputs.json> <laya.json>");
    process.exit(1);
}
const { AddNewTiles } = require(modPath);
const { cases } = JSON.parse(fs.readFileSync(inputsPath, "utf8"));

const frames = [];
let frame = 0;
for (const c of cases) {
    // 与 dotnet 侧一致:childCounts 传副本,防御实现内就地修改污染输入
    const placements = AddNewTiles.computeRefillPlacements(c.rows, c.level, c.cols, c.counts.slice());
    frames.push({ frame: frame++, fields: { caseId: c.caseId, kind: 0, seq: placements.length, columnIndex: -1, x: 0, y: 0 } });
    placements.forEach((p, s) => {
        frames.push({ frame: frame++, fields: { caseId: c.caseId, kind: 1, seq: s, columnIndex: p.columnIndex, x: p.x, y: p.y } });
    });
}
fs.writeFileSync(outPath, JSON.stringify(frames));
console.log(`laya frames=${frames.length} -> ${outPath}`);
