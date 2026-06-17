// AvailableMoves-core L1 移植端驱动 —— 跑 tsc 编译产物的 AvailableMoves.resolveMoves
// (最小 Laya 垫片,范式抄 Score-core run-laya.cjs / 候选 cand-l1-decorated-ts-node-shim)。
// 与 Program.cs(dotnet 真值)同输入同帧格式输出 laya.json。
// 前置:先把 AvailableMoves.ts(连带 Vars/TileColor/CreateTiles 依赖)以 --module commonjs 编译:
//   npx tsc --target es2017 --module commonjs --moduleResolution node \
//     --experimentalDecorators --skipLibCheck --strictNullChecks false \
//     --ignoreDeprecations 6.0 --outDir <jsDir> <AvailableMoves.ts 绝对路径> <LayaAir.d.ts 绝对路径>
// 用法:node run-laya.cjs <jsDir(含 AvailableMoves.js/Vars.js)> <inputs.json> <laya.json>
const fs = require("node:fs");
const path = require("node:path");

// 最小 Laya 垫片:只为让模块顶层解构(const {regClass, property} = Laya)与类继承不炸,
// 不模拟任何引擎行为(L1 只测纯函数路径,Moves() 的场景接线不在本层)。
global.Laya = {
    Script: class { },
    Node: class { },
    Sprite: class { },
    Text: class { pos() { return this; } },
    Color: class { constructor(r, g, b, a) { this.r = r; this.g = g; this.b = b; this.a = a; } },
    Slider: class { },
    Texture: class { },
    Label: class { },
    timer: { once() { }, clear() { }, frameOnce() { } },
    stage: { addChild() { }, numChildren: 0, getChildAt() { return null; } },
    LocalStorage: { getItem() { return null; }, setItem() { } },
    regClass: () => (c) => c,
    property: () => () => { },
};

const [, , jsDir, inputsPath, outPath] = process.argv;
if (!jsDir || !inputsPath || !outPath) {
    console.error("用法: node run-laya.cjs <jsDir> <inputs.json> <laya.json>");
    process.exit(1);
}
// Vars 与 AvailableMoves 必须取自同一编译产物目录(共享模块缓存,分支3 对 Vars 的写入才可观测)
const { Vars } = require(path.resolve(jsDir, "Vars.js"));
const { AvailableMoves } = require(path.resolve(jsDir, "AvailableMoves.js"));
const { cases } = JSON.parse(fs.readFileSync(inputsPath, "utf8"));

const frames = [];
let frame = 0;
for (const c of cases) {
    // 每 case 复位 Vars(对应 dotnet 端的 Vars_level/Vars_color/Vars_canDestoryTiles 初始化)
    Vars.level = c.level;
    Vars.color = c.color;
    Vars.canDestoryTiles = c.canDestory !== 0;

    const tiles = c.tiles.map((t) => ({ x: t.x, y: t.y, tileColor: t.c }));
    const extras = c.extras.map((e) => ({ x: e.x, y: e.y, name: e.name }));
    const r = AvailableMoves.resolveMoves(tiles, extras);

    frames.push({
        frame,
        time: Math.round(frame * 0.0166667 * 1e7) / 1e7,
        fields: {
            caseId: c.caseId,
            hasAvailableMove: r.hasAvailableMove ? 1 : 0,
            branch: r.branch,
            level: Vars.level,
            color: Vars.color,
            canDestory: Vars.canDestoryTiles ? 1 : 0,
            initRows: r.initRows,
            initCols: r.initCols,
        },
    });
    frame++;
}
fs.writeFileSync(outPath, JSON.stringify(frames));
console.log(`laya frames=${frames.length} -> ${outPath}`);
