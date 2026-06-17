// CreateTiles-core L1:Laya 侧采样器
// 在最小 Laya 全局桩(无渲染、无场景、无资产)下执行移植后的 CreateTiles.Init,
// 按与 oracle.json 完全相同的字段名采样,输出 [{frame,fields}] 到 argv[2]。
// 坐标取「逻辑坐标」(getLogicalPos,Unity 语义),与 C# 真值同语义直接对比(像素呈现层不在 L1 范围)。
"use strict";
const fs = require("fs");
const path = require("path");

// ---- 最小 Laya 桩(只覆盖 CreateTiles.ts 实际触达的 API)----
class LNode {
    constructor() { this.name = ""; this._children = []; this.parent = null; }
    get numChildren() { return this._children.length; }
    getChildAt(i) { return this._children[i]; }
    addChild(c) { this._children.push(c); c.parent = this; return c; }
}
class LSprite extends LNode {
    constructor() { super(); this.x = 0; this.y = 0; this.scaleX = 1; this.scaleY = 1; }
    pos(x, y) { this.x = x; this.y = y; return this; }
}
class LScript { constructor() { this.owner = null; } }
class LSlider { constructor() { this.max = 0; this.value = 0; } }
class LTexture { }
globalThis.Laya = {
    regClass: () => (t) => t,          // 装饰器工厂:恒等
    property: () => () => { },        // 属性装饰器:no-op
    Node: LNode, Sprite: LSprite, Script: LScript, Slider: LSlider, Texture: LTexture,
};

const buildDir = path.join(__dirname, "laya-build");
const { CreateTiles, getLogicalPos, getLogicalScale, findNodesByTag, TAG_COLUMN, TAG_BORDER } =
    require(path.join(buildDir, "CreateTiles.js"));
const { Vars } = require(path.join(buildDir, "Vars.js"));

const inputs = [[20, 10], [21, 11], [30, 10]]; // 与 oracle 输入清单一致(顺序即帧号)
const frames = [];

for (let i = 0; i < inputs.length; i++) {
    const [rows, cols] = inputs[i];
    const ct = new CreateTiles();      // 纯类用法:owner=null,boardRoot 自建游离
    ct.Init(rows, cols);

    const root = ct.boardRoot;
    const byName = {};
    for (let k = 0; k < root.numChildren; k++) { const c = root.getChildAt(k); byName[c.name] = c; }

    const columns = findNodesByTag(root, TAG_COLUMN); // 契约顺序=创建序 column0..N-1
    const firstCol = columns[0];
    const lastCol = columns[columns.length - 1];
    const firstTile = firstCol.getChildAt(0);
    const lastTile = lastCol.getChildAt(lastCol.numChildren - 1);

    const bottom = byName["bottomCollider"];
    const bR = byName["borderRight"], bL = byName["borderLeft"], bT = byName["borderTop"];
    const inst = ct.instance;          // TS private 仅编译期,运行时可读(Init 后应停在 borderBottom)
    const cam = CreateTiles.cameraPosition;

    const P = getLogicalPos, S = getLogicalScale;

    frames.push({
        frame: i,
        fields: {
            inputRows: rows, inputCols: cols,
            orthoSize: CreateTiles.cameraOrthographicSize,
            camPosX: cam.x, camPosY: cam.y, camPosZ: cam.z,
            numberOfTiles: Vars.numberOfTiles,
            startPosRows: ct.startPosRows,
            startPosColumn: ct.startPosColumn,
            oddNumber: ct.oddNumber,
            oddNumberColumn: ct.oddNumberColumn,
            borderAddXPosition: ct.borderAddXPosition,
            borderAddYPosition: ct.borderAddYPosition,
            columnCount: columns.length,
            firstTilePosX: P(firstTile).x, firstTilePosY: P(firstTile).y,
            lastTilePosX: P(lastTile).x, lastTilePosY: P(lastTile).y,
            bottomColliderPosX: P(bottom).x, bottomColliderPosY: P(bottom).y,
            borderRightPosX: P(bR).x, borderRightPosY: P(bR).y,
            borderRightScaleX: S(bR).x, borderRightScaleY: S(bR).y,
            borderLeftPosX: P(bL).x, borderLeftPosY: P(bL).y,
            borderLeftScaleX: S(bL).x, borderLeftScaleY: S(bL).y,
            borderTopPosX: P(bT).x, borderTopPosY: P(bT).y,
            borderTopScaleX: S(bT).x, borderTopScaleY: S(bT).y,
            instancePosX: P(inst).x, instancePosY: P(inst).y,
            instanceScaleX: S(inst).x, instanceScaleY: S(inst).y,
        },
    });

    // 附加结构断言(不进对比表,失败直接异常退出):
    if (inst !== byName["borderBottom"]) throw new Error(`frame ${i}: instance 未停在 borderBottom(保形 quirk 破坏)`);
    if (ct.columns.length !== cols + 1) throw new Error(`frame ${i}: columns 数组长度 ${ct.columns.length} != cols+1(保形 quirk 破坏)`);
    const borders = findNodesByTag(root, TAG_BORDER);
    if (borders.length !== 4) throw new Error(`frame ${i}: border 数量 ${borders.length} != 4`);
    if (borders.map(b => b.name).join(",") !== "borderRight,borderLeft,borderTop,borderBottom")
        throw new Error(`frame ${i}: border 创建序错乱: ${borders.map(b => b.name).join(",")}`);
    for (let c = 0; c < columns.length; c++) {
        if (columns[c].name !== "column" + c) throw new Error(`frame ${i}: 列名/序错乱 at ${c}: ${columns[c].name}`);
        if (columns[c].numChildren !== rows) throw new Error(`frame ${i}: 列 ${c} 子块数 ${columns[c].numChildren} != rows`);
    }
}

const outPath = process.argv[2];
fs.writeFileSync(outPath, JSON.stringify(frames, null, 1));
console.log("OK frames=" + frames.length + " -> " + outPath);
