"use strict";
// ported from Color Blocks/Scripts/Vars.cs @unity 6000.3.17f1
//
// 全局静态游戏状态。原 C# 虽 extends MonoBehaviour，但从不作为组件挂载，
// 全是静态访问（Vars.xxx）—— 故 1:1 翻译为普通静态类，行为完全一致。
// 注意：保留原拼写 canDestoryTiles（原代码即此拼写，改了会与引用处对不上）。
Object.defineProperty(exports, "__esModule", { value: true });
exports.Vars = void 0;
class Vars {
    static RestartVariables() {
        Vars.pause = 0;
        Vars.numberOfRows = 20;
        Vars.numberOfColumns = 10;
        Vars.canDestoryTiles = true;
        Vars.combo = 0;
        Vars.score = 0;
        Vars.level = 0;
        Vars.color = 3;
    }
}
exports.Vars = Vars;
Vars.currentMenu = 0; // 0-主菜单, 1-游戏中, 2-重启
Vars.mode = 0; // 0-标准模式, 1-时间模式
Vars.pause = 0; // 1-暂停
Vars.numberOfRows = 20;
Vars.numberOfColumns = 10;
Vars.numberOfTiles = 0;
Vars.canDestoryTiles = true;
Vars.combo = 0;
Vars.score = 0;
Vars.level = 0;
Vars.color = 3;
Vars.restart = 0;
