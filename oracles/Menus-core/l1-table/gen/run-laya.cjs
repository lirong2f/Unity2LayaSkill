// Menus-core L1 移植端驱动 —— 跑 tsc 编译产物的 Menus 各入口方法,采 Vars + Laya.timer.scale。
//   配方: cand-l1-decorated-ts-node-shim(带 @regClass()/extends Laya.Script 的文件不能 node strip-types 直跑)。
//   编译(见 ../capture.json): npx tsc --target es2017 --module commonjs --moduleResolution node
//     --experimentalDecorators --skipLibCheck --strictNullChecks false --ignoreDeprecations 6.0
//     --rootDir <src/ColorBlocks> --outDir <tmp> Menus.ts Vars.ts CreateTiles.ts TimeModeTimer.ts <LayaAir.d.ts>
//   用法: node run-laya.cjs <编译产物目录(含 Menus.js/Vars.js)> <输出 laya.json 路径>
const fs = require('node:fs');
const path = require('node:path');

// 最小 Laya 垫片:只为让模块顶层解构(const {regClass,property}=Laya)、类继承、空场景查找不炸,
// 不模拟任何引擎行为(L1 只测纯 Vars 状态机)。timer.scale 是被观测量(对应 Time.timeScale),默认 1。
function makeNode(name) {
  return {
    name: name || "", numChildren: 0, active: true,
    getChildAt() { return null; }, getChildByName() { return null; },
    getComponent() { return null; }, destroy() {}, pos() { return this; },
  };
}
global.Laya = {
  Script: class {}, Node: class {}, Sprite: class {}, Text: class {}, Label: class {},
  Slider: class {}, Texture: class {}, Component: class {},
  Color: class { constructor(r, g, b, a) { this.r = r; this.g = g; this.b = b; this.a = a; } },
  timer: { scale: 1, once() {}, clear() {}, frameOnce() {} },   // Laya.timer.scale ← Time.timeScale 观测口径
  stage: makeNode("Stage"),
  SoundManager: { playSound() {} },
  LocalStorage: { getItem() { return null; }, setItem() {} },
  regClass: () => (c) => c,
  property: () => () => {},
};

const [outDir, outFile] = process.argv.slice(2);
const { Menus } = require(path.resolve(outDir, 'Menus.js'));
const { Vars } = require(path.resolve(outDir, 'Vars.js')); // 与 Menus.js require 同一路径 → 共享单例

const m = new Menus(); // owner=undefined → 所有 GameObject 注入字段为 null,core 路径判空跳过(两端对齐)

const frames = [];
let f = 0;
function cap() {
  frames.push({
    frame: f++,
    fields: {
      "static:Vars.mode": Vars.mode,
      "static:Vars.score": Vars.score,
      "static:Vars.currentMenu": Vars.currentMenu,
      "static:Vars.pause": Vars.pause,
      "static:Vars.restart": Vars.restart,
      "static:Vars.numberOfRows": Vars.numberOfRows,
      "static:Vars.numberOfColumns": Vars.numberOfColumns,
      "timeFactor": Laya.timer.scale, // 别名 of static:UnityEngine.Time.timeScale(Laya 端取 Laya.timer.scale)
    },
  });
}

// 与 gen/Program.cs 完全相同的帧序列
m.onStart();                  cap(); // f0
m.StandardMode();             cap(); // f1
m.TimeMode();                 cap(); // f2
m.StartTheGame();             cap(); // f3
m.ShowPauseMenu();            cap(); // f4
m.HidePauseMenu();            cap(); // f5
m.ReplayTransition();         cap(); // f6
Vars.score = 99; Vars.pause = 1; Vars.restart = 0; cap(); // f7
m.Replay();                   cap(); // f8
m.BackToMainMenuTransition(); cap(); // f9
Vars.score = 55; Vars.pause = 1; Vars.restart = 0; cap(); // f10
m.BackToMainMenu();           cap(); // f11

fs.writeFileSync(outFile, JSON.stringify(frames, null, 1));
console.log("laya frames -> " + outFile);
