// L1 Laya 端采样驱动 — 卡 Vars
// 运行: node --experimental-strip-types oracles/Vars/l1-table/gen/laya-driver.mts <out.json>
// 直接 import 移植产物 Vars.ts(无装饰器纯静态类,Node 22 strip-types 可跑),
// 与 gen/Program.cs 完全相同的帧序列(见 inputs.json),输出 [{frame,fields}]。
import { writeFileSync } from "node:fs";
import { Vars } from "file:///D:/work/LayaAirGameProject/ColorBlock/src/ColorBlocks/Vars.ts";

type Frame = { frame: number; fields: Record<string, number | boolean> };

const frames: Frame[] = [];
let f = 0;
function cap(): void {
    frames.push({
        frame: f++,
        fields: {
            "static:Vars.currentMenu": Vars.currentMenu,
            "static:Vars.mode": Vars.mode,
            "static:Vars.pause": Vars.pause,
            "static:Vars.numberOfRows": Vars.numberOfRows,
            "static:Vars.numberOfColumns": Vars.numberOfColumns,
            "static:Vars.numberOfTiles": Vars.numberOfTiles,
            "static:Vars.canDestoryTiles": Vars.canDestoryTiles,
            "static:Vars.combo": Vars.combo,
            "static:Vars.score": Vars.score,
            "static:Vars.level": Vars.level,
            "static:Vars.color": Vars.color,
            "static:Vars.restart": Vars.restart,
        },
    });
}

// frame 0: 初始默认值
cap();

// frame 1: 改写全部 12 字段为非默认值(与 Program.cs 同值)
Vars.currentMenu = 2;
Vars.mode = 1;
Vars.pause = 1;
Vars.numberOfRows = 7;
Vars.numberOfColumns = 3;
Vars.numberOfTiles = 42;
Vars.canDestoryTiles = false;
Vars.combo = 5;
Vars.score = 99;
Vars.level = 4;
Vars.color = 5;
Vars.restart = 1;
cap();

// frame 2: RestartVariables() 部分重置
Vars.RestartVariables();
cap();

// frame 3: 无操作 → 无自发突变
cap();

// frame 4: 再次 RestartVariables() → 幂等
Vars.RestartVariables();
cap();

const out = process.argv[2] ?? "laya.json";
writeFileSync(out, JSON.stringify(frames, null, 2));
console.log("wrote " + out);
