// NearbyTilesWithSameColor-core L1 移植端驱动 —— 跑 tsc 编译产物的三个 test-export
// (computeEliminatedRegion / scoreDelta / bestScoreKey)。最小 Laya 垫片(范式抄
// ArrangeColumns / Score-core run-laya.cjs;候选 cand-l1-decorated-ts-node-shim),只为让模块顶层
// 解构(const {regClass}=Laya)、@regClass/@property 装饰器与类继承不炸,不模拟任何引擎行为
// (L1 只测纯静态函数,onMouseDown/Move/onDestroy 的场景接线不在本层)。
// 与 Program.cs(dotnet 真值)同输入同帧格式输出 laya.json。
// 前置:先把 NearbyTilesWithSameColor.ts(连带 Vars/TileColor/AddNewTiles/ArrangeColumns/Score/CreateTiles 等依赖)
//   以 --module commonjs 编译到 <jsDir>(命令见 capture.json regen)。
// 用法:node run-laya.cjs <jsDir(含 NearbyTilesWithSameColor.js)> <inputs.json> <laya.json>
const fs = require("node:fs");
const path = require("node:path");

// 最小 Laya 垫片(覆盖各依赖模块顶层解构/装饰器/继承所需的全部成员)
global.Laya = {
  Script: class { },
  Node: class { },
  Sprite: class { },
  Text: class { pos() { return this; } },
  Color: class { constructor(r, g, b, a) { this.r = r; this.g = g; this.b = b; this.a = a; } },
  Slider: class { },
  Texture: class { },
  Label: class { },
  Image: class { },
  Box: class { },
  Button: class { },
  Animation: class { },
  Handler: { create() { return {}; } },
  timer: { once() { }, clear() { }, frameOnce() { }, callLater() { }, scale: 1 },
  stage: { addChild() { }, numChildren: 0, getChildAt() { return null; }, mouseX: 0, mouseY: 0 },
  LocalStorage: { getItem() { return null; }, setItem() { } },
  SoundManager: { playSound() { return null; }, stopSound() { } },
  regClass: () => (c) => c,
  property: () => () => { },
};

const [, , jsDir, inputsPath, outPath] = process.argv;
if (!jsDir || !inputsPath || !outPath) {
  console.error("用法: node run-laya.cjs <jsDir> <inputs.json> <laya.json>");
  process.exit(1);
}

const { NearbyTilesWithSameColor } = require(path.resolve(jsDir, "NearbyTilesWithSameColor.js"));
const { cases } = JSON.parse(fs.readFileSync(inputsPath, "utf8"));

const frames = [];
let frame = 0;
for (const c of cases) {
  // computeEliminatedRegion 入参 = (tiles[{x,y,tileColor}], clickX, clickY);返回 [{x,y}](泛洪顺序)
  const tiles = c.tiles.map((t) => ({ x: t.x, y: t.y, tileColor: t.color }));
  const region = NearbyTilesWithSameColor.computeEliminatedRegion(tiles, c.clickX, c.clickY);

  // 两端同序:按 (x,y) 字典序排序后序列化(泛洪顺序不影响集合)
  const sorted = region.slice().sort((a, b) => (a.x - b.x) || (a.y - b.y));
  const cellList = sorted.map((p) => p.x + "," + p.y).join(";");
  const combo = sorted.length; // == 被消除 tile 数
  const scoreDelta = NearbyTilesWithSameColor.scoreDelta(combo); // 复用 test-export(运行时与 L1 真值同源)
  const keyRaw = NearbyTilesWithSameColor.bestScoreKey(c.mode);
  const bestKey = keyRaw === null ? "null" : keyRaw;

  frames.push({
    frame,
    time: Math.round(frame * 0.0166667 * 1e7) / 1e7,
    fields: {
      caseId: c.caseId,
      elimCount: combo,
      scoreDelta,
      cellList,
      bestKey,
    },
  });
  frame++;
}
fs.writeFileSync(outPath, JSON.stringify(frames));
console.log(`laya frames=${frames.length} -> ${outPath}`);
