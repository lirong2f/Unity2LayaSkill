"use strict";
// ported from Color Blocks/Scripts/TimeModeTimer.cs @unity 6000.3.17f1
//
// 时间模式倒计时:OnEnable 时 timer 重置 61;每帧 timer -= deltaTime;显示值 "" + (int)timer;
// timer<=0 时清场两次(源码怪癖,幂等)+ 激活 game over 菜单写两行文案 + 自隐藏停表。
// 拆卡共用文件:TimeModeTimer-core(本卡,auto:倒计时递减曲线 / 截断显示值 / 重置语义)
//             + TimeModeTimer-ui(human:到期 game over 壳的呈现与接线,L4 签收)。
//
// 移植要点(对应卡 notes 逐条):
//  1) Unity Time.deltaTime 单位秒、Laya.timer.delta 单位毫秒且已乘 timer.scale → /1000
//     (KB: map-time-units / cand-timer-delta-scaled;暂停 scale=0 时不计时,与 Unity timeScale 对齐);
//  2) C# timer 是 float(32位):每步用 Math.fround 镜像 float32 舍入(cand-float32-fround-mirror),
//     否则 double 累加在整数过界帧((int) 截断值 60→59 等跳变处,边距仅 ~2e-6)与 C# 差 ±1 帧,
//     timerText.text 字符串逐帧比对(charCode 精确比)会失败;
//  3) C# (int) 强转是「向零截断」→ 必须 Math.trunc 而非 Math.floor:到期帧 timer 可为微负,
//     (int)(-0.01)==0 显示 "0",Math.floor(-0.01)==-1 会闪现 "-1"(卡 notes 钉死);
//  4) 同帧顺序保持「递减→刷显示→判到期」:到期帧仍先写一次显示文本再走 game over;
//  5) 【打破依赖环】原 C# 经 GameObject.Find("GameManager").GetComponent<Menus>() 调
//     ClearTheScene(),与 Menus 互相依赖(Menus 启停计时器/置 timer=61 ↔ 计时器到点调 Menus 清场)。
//     按卡契约不 import Menus,改为 onTimeUp 回调属性注入:Menus-core 复刻时注入真实
//     ClearTheScene 实现;两处调用位点(TimeModeTimer.cs:21/25)1:1 保留,故注入的回调会被
//     连调两次(源码幂等怪癖,-ui 卡判据『二次清场无报错』与之配套,不要"修"成单次);
//  6) gameOverMenu 为 Inspector 注入字段,batchmode/裸 harness 下为 null → core 可测路径
//     (timer>0 倒计时区间)不触碰它;到期分支内判空守卫,菜单呈现归 -ui 卡 L4。
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TimeModeTimer = void 0;
const Vars_1 = require("./Vars");
const { regClass, property } = Laya;
let TimeModeTimer = class TimeModeTimer extends Laya.Script {
    constructor() {
        super(...arguments);
        // ported from TimeModeTimer.cs:8 — Inspector 注入的 game over 菜单(场景接线,-ui 卡范围);
        // 采集/裸 harness 下为 null,到期分支判空跳过菜单呈现(卡硬约束:core 可测路径不依赖注入字段)
        this.gameOverMenu = null;
        // ported from TimeModeTimer.cs:9 — 倒计时秒数(C# float,61 起步;
        // Menus.StartTheGame 在时间模式下外部重置为 61,Menus-core 卡契约)
        this.timer = 61;
        // ported from TimeModeTimer.cs:10 — 私有 Text 引用(C# GetComponent<Text> 取同物体组件;
        // Laya 侧脚本挂在倒计时 Text 节点上,owner 即该 Text)
        this.timerText = null;
        // source=inferred(卡 notes【打破依赖环】指定方案): 对应 TimeModeTimer.cs:21/25 的
        // Menus.ClearTheScene() 调用位点 —— 属性注入回调,不 import Menus。
        // Menus-core 复刻时注入:timeModeTimer.onTimeUp = () => menus.ClearTheScene();
        // 未注入(采集/裸 harness)时到期分支跳过清场,倒计时数值契约不受影响。
        this.onTimeUp = null;
    }
    // ported from TimeModeTimer.cs:12-15
    // Unity OnEnable → Laya onEnable(KB: feat-update-loop 生命周期对应表):
    // 每次节点 re-enable(重进时间模式)timer 回 61,重取文本组件 —— 重置语义是卡判据
    // (timer 改小后再 enable 应回到 61)。
    onEnable() {
        this.timer = 61;
        this.timerText = this.owner;
    }
    // ported from TimeModeTimer.cs:17-28
    onUpdate() {
        // TimeModeTimer.cs:18 — timer -= Time.deltaTime
        // delta 毫秒→秒 /1000(map-time-units:漏除 1000 是头号坑);
        // 双层 fround:先把本帧 dt 量化成 float32(镜像 Unity Time.deltaTime 本身是 float),
        // 再对减法结果 fround —— 两个 float32 之差在 double 中精确,fround 即 IEEE 正确舍入,
        // 与 C# float 减法逐位一致(cand-float32-fround-mirror,移植要点第2条)
        this.timer = Math.fround(this.timer - Math.fround(Laya.timer.delta / 1000));
        // TimeModeTimer.cs:19 — timerText.text = "" + (int)timer
        // (int) 向零截断 → Math.trunc(移植要点第3条:floor 在微负值帧会闪现 "-1");
        // 到期帧也先写一次显示文本再判到期(移植要点第4条,与源码行序一致)
        this.timerText.text = "" + Math.trunc(this.timer);
        // ported from TimeModeTimer.cs:20-27 — 到期分支(数值契约止于 timer<=0 判定本身,
        // 分支内呈现归 TimeModeTimer-ui 卡;L3 验证:timer 调小脚本化触发,场景无报错跑完且自隐藏)
        if (this.timer <= 0) {
            // TimeModeTimer.cs:21 — 第一次清场(回调注入,见 onTimeUp 字段注释)
            if (this.onTimeUp)
                this.onTimeUp();
            // TimeModeTimer.cs:22-24 — game over 菜单激活与两行文案(-ui 卡 L4 签收范围)
            if (this.gameOverMenu) {
                // SetActive(true) → node.active(cand-setactive-node-active)
                this.gameOverMenu.active = true;
                // transform.Find("Score") 按名取直接子节点 → getChildByName(场景树同名节点契约,-ui 卡)
                const scoreText = this.gameOverMenu.getChildByName("Score");
                if (scoreText)
                    scoreText.text = "YOUR SCORE: " + Vars_1.Vars.score;
                // PlayerPrefs.GetInt("bestScoreTime") 缺省 0 → LocalStorage 返回 string|null,
                // parseInt 后以 0 兜底,键名保持 "bestScoreTime"(卡 -ui notes)
                const bestScoreText = this.gameOverMenu.getChildByName("BestScore");
                if (bestScoreText)
                    bestScoreText.text = "BEST SCORE: " + (parseInt(Laya.LocalStorage.getItem("bestScoreTime")) || 0);
            }
            // TimeModeTimer.cs:25 — 第二次清场:源码原样连调两次(幂等怪癖,1:1 保形,不要合并)
            if (this.onTimeUp)
                this.onTimeUp();
            // TimeModeTimer.cs:26 — this.gameObject.SetActive(false) → owner.active=false:
            // Laya active=false 后 onUpdate 停跑,倒计时停在最后值,与 Unity SetActive 停 Update 语义一致;
            // 重进时间模式 re-enable 时走 onEnable 重置 61(移植要点见 onEnable 注释)
            this.owner.active = false;
        }
    }
};
exports.TimeModeTimer = TimeModeTimer;
__decorate([
    property(Laya.Sprite)
], TimeModeTimer.prototype, "gameOverMenu", void 0);
exports.TimeModeTimer = TimeModeTimer = __decorate([
    regClass()
], TimeModeTimer);
