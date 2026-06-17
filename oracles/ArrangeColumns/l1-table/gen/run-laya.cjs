// ArrangeColumns L1 移植端驱动 —— 跑 tsc 编译产物的 ArrangeColumns.compactColumns
// (最小 Laya 垫片,范式抄 AvailableMoves-core/Score-core run-laya.cjs / 候选 cand-l1-decorated-ts-node-shim)。
// 与 Program.cs(dotnet 真值)同输入同帧格式输出 laya.json。
// 前置:先把 ArrangeColumns.ts(连带 AvailableMoves/CreateTiles/Vars/TileColor 依赖)以
//   --module commonjs 编译:
//   npx tsc --target es2017 --module commonjs --moduleResolution node \
//     --experimentalDecorators --skipLibCheck --strictNullChecks false \
//     --ignoreDeprecations 6.0 --outDir <jsDir> <ArrangeColumns.ts 绝对路径> <LayaAir.d.ts 绝对路径>
// 用法:node run-laya.cjs <jsDir(含 ArrangeColumns.js)> <inputs.json> <laya.json>
const fs = require("node:fs");
const path = require("node:path");

// 最小 Laya 垫片:只为让模块顶层解构(const {regClass, property} = Laya)、@property 装饰器
// 与类继承不炸,不模拟任何引擎行为(L1 只测纯函数 compactColumns,moveCol 的场景接线不在本层)。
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
const { ArrangeColumns } = require(path.resolve(jsDir, "ArrangeColumns.js"));
const { cases } = JSON.parse(fs.readFileSync(inputsPath, "utf8"));

const frames = [];
let frame = 0;
for (const c of cases) {
    // compactColumns 入参 = [{x, childCount}];返回存活列 x 序列(创建序)
    const cols = c.cols.map((col) => ({ x: col.x, childCount: col.childCount }));
    const survivorXs = ArrangeColumns.compactColumns(cols);

    frames.push({
        frame,
        time: Math.round(frame * 0.0166667 * 1e7) / 1e7,
        fields: {
            caseId: c.caseId,
            survivorCount: survivorXs.length,
            survivorXs: survivorXs,
        },
    });
    frame++;
}
fs.writeFileSync(outPath, JSON.stringify(frames));
console.log(`laya frames=${frames.length} -> ${outPath}`);
