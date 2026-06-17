// TimeModeTimer-core L1 移植端驱动 —— 跑 tsc 编译产物的倒计时数值契约
// (最小 Laya 垫片,范式同 Score-core/l1-table/gen/run-laya.cjs,配方见候选 cand-l1-decorated-ts-node-shim)
// 用法: node run-laya.cjs <编译产物目录(含 TimeModeTimer.js/Vars.js)> <输出 laya.json 路径>
const fs = require('node:fs');
const path = require('node:path');

// 最小 Laya 垫片:只为让模块顶层解构与类继承不炸,不模拟引擎行为(数值契约由移植代码自身产生)
global.Laya = {
  Script: class {}, Node: class {}, Sprite: class {},
  Text: class { pos() { return this; } },
  Slider: class {}, Texture: class {},
  timer: { delta: 0, once() {}, clear() {}, frameOnce() {} },
  LocalStorage: { getItem() { return null; } },
  stage: { addChild() {} },
  regClass: () => (c) => c,
  property: () => () => {},
};

const [outDir, outFile] = process.argv.slice(2);
const { TimeModeTimer } = require(path.resolve(outDir, 'TimeModeTimer.js'));

// determinism: fixedDelta=0.0166667 秒 → Laya.timer.delta 为毫秒(map-time-units)
const FIXED_DELTA_SECONDS = 0.0166667;
global.Laya.timer.delta = FIXED_DELTA_SECONDS * 1000;

// 假 owner = 倒计时 Text 节点(脚本挂在 Text 上,GetComponent<Text> ≙ owner 自身)
const ownerNode = { text: '', active: true };
const t = new TimeModeTimer();
t.owner = ownerNode;

const frames = [];
t.onEnable(); // 节点激活 → timer 回 61
for (let i = 0; i < 120; i++) {
  t.onUpdate();
  frames.push({
    frame: i, time: (i + 1) * 0.0166667,
    fields: { timer: t.timer, 'timerText.text': ownerNode.text },
  });
}
// 第 121 帧(frame=120):重置语义 —— timer 改小后再 enable 应回 61(卡 notes invoke 验证项,与 oracle 同序)
t.timer = 0.5;
t.onEnable();
frames.push({
  frame: 120, time: 121 * 0.0166667,
  fields: { timer: t.timer, 'timerText.text': ownerNode.text },
});

fs.writeFileSync(outFile, JSON.stringify(frames, null, 1));
console.log(`laya frames → ${outFile}`);
