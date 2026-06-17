// Score-core L1 移植端驱动 —— 跑 tsc 编译产物的 Score.scoreText(最小 Laya 垫片,配方见候选 cand-l1-decorated-ts-node-shim)
// 用法: node run-laya.cjs <编译产物目录(含 Score.js)> <输出 laya.json 路径>
const fs = require('node:fs');
const path = require('node:path');

// 最小 Laya 垫片:只为让模块顶层解构与类继承不炸,不模拟任何引擎行为(L1 只测纯函数)
global.Laya = {
  Script: class {}, Node: class {}, Sprite: class {},
  Text: class { pos() { return this; } },
  Color: class { constructor(r, g, b, a) { this.r = r; this.g = g; this.b = b; this.a = a; } },
  Slider: class {}, Texture: class {},
  timer: { once() {}, clear() {}, frameOnce() {} },
  stage: { addChild() {} },
  regClass: () => (c) => c,
  property: () => () => {},
};

const [outDir, outFile] = process.argv.slice(2);
const { Score } = require(path.resolve(outDir, 'Score.js'));
const combos = [0, 1, 2, 3, 5];
const frames = combos.map((c, i) => ({
  frame: i, time: (i + 1) * 0.0166667,
  fields: { comboIn: c, scoreText: Score.scoreText(c) },
}));
fs.writeFileSync(outFile, JSON.stringify(frames, null, 1));
console.log(`laya frames → ${outFile}`);
