// TileColor-core L1 Laya 侧采样器(detection 侧)
// 被测对象 = tsc 编译产物 TileColor.js(直接来自 src/ColorBlocks/TileColor.ts,零改写)。
// 模块顶层有 `const { regClass } = Laya;` 且类 extends Laya.Script,
// 故 require 前先注入最小 Laya 全局垫片(只提供身份等价物,不含任何被测逻辑)。
globalThis.Laya = {
    Script: class Script {},
    Color: class Color {
        constructor(r = 1, g = 1, b = 1, a = 1) { this.r = r; this.g = g; this.b = b; this.a = a; }
    },
    regClass: () => (cls) => cls,
};

const { TileColor } = require("./TileColor.js");
const { Vars } = require("./Vars.js");

// ① 真值表:卡 criteria 指定 index = 0..4,直调 test-export 纯函数
const frames = [];
const inputs = [0, 1, 2, 3, 4];
for (let i = 0; i < inputs.length; i++) {
    const c = TileColor.colorForIndex(inputs[i]);
    frames.push({ frame: i, fields: { index: inputs[i], r: c.r, g: c.g, b: c.b } });
}

// ② 随机区间不变量(卡 criteria 2):Vars.color ∈ {3,4,5} 各采样 100000 次 onStart,
//    断言 tileColor 为整数且 0 <= tileColor < Vars.color,且 color 字段与调色板一致。
const invariant = { ok: true, samplesPerSetting: 100000, settings: [], violations: [] };
for (const n of [3, 4, 5]) {
    Vars.color = n;
    const seen = new Set();
    let min = Infinity, max = -Infinity;
    for (let k = 0; k < 100000; k++) {
        const t = new TileColor();
        t.onStart();
        const v = t.tileColor;
        if (!Number.isInteger(v) || v < 0 || v >= n) {
            invariant.ok = false;
            if (invariant.violations.length < 5) invariant.violations.push({ varsColor: n, tileColor: v });
            continue;
        }
        const p = TileColor.colorForIndex(v);
        if (t.color.r !== p.r || t.color.g !== p.g || t.color.b !== p.b || t.color.a !== 1) {
            invariant.ok = false;
            if (invariant.violations.length < 5) invariant.violations.push({ varsColor: n, tileColor: v, badColor: t.color });
        }
        seen.add(v);
        if (v < min) min = v;
        if (v > max) max = v;
    }
    invariant.settings.push({ varsColor: n, min, max, distinctValues: [...seen].sort((a, b) => a - b) });
}
Vars.color = 3;

console.log(JSON.stringify({ frames, invariant }));
