// L1 真值表生成器 — 卡 Vars
// C# 原公式【原样抄入】自 E:/unityProject/projectColorBlock/Assets/Color Blocks/Scripts/Vars.cs
// 唯一改动:去掉 ": MonoBehaviour" 基类与 UnityEngine using(console 环境无 Unity,
// 该类全员 static、零生命周期,基类不参与任何被测语义)。字段与方法体逐字符一致。
// 重生成方法见同目录 README.md。输入组合见 inputs.json。
using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;

public class Vars
{
    public static int currentMenu = 0;//0 - main menu, 1 - gameplay menu, 2 - restart
    public static int mode = 0;//0 - standard mode, 1 - time mode
    public static int pause = 0;//1 - paused
    public static int numberOfRows = 20;
    public static int numberOfColumns = 10;
    public static int numberOfTiles = 0;
    public static bool canDestoryTiles = true;
    public static int combo = 0;
    public static int score = 0;
    public static int level = 0;
    public static int color = 3;
    public static int restart = 0;


    public static void RestartVariables() {
        pause = 0;
        numberOfRows = 20;
        numberOfColumns = 10;
        canDestoryTiles = true;
        combo = 0;
        score = 0;
        level = 0;
        color = 3;
    }
}

public static class Program
{
    static Dictionary<string, object> Snap() => new Dictionary<string, object>
    {
        ["static:Vars.currentMenu"] = Vars.currentMenu,
        ["static:Vars.mode"] = Vars.mode,
        ["static:Vars.pause"] = Vars.pause,
        ["static:Vars.numberOfRows"] = Vars.numberOfRows,
        ["static:Vars.numberOfColumns"] = Vars.numberOfColumns,
        ["static:Vars.numberOfTiles"] = Vars.numberOfTiles,
        ["static:Vars.canDestoryTiles"] = Vars.canDestoryTiles,
        ["static:Vars.combo"] = Vars.combo,
        ["static:Vars.score"] = Vars.score,
        ["static:Vars.level"] = Vars.level,
        ["static:Vars.color"] = Vars.color,
        ["static:Vars.restart"] = Vars.restart,
    };

    public static void Main(string[] args)
    {
        var frames = new List<object>();
        int f = 0;
        void Cap() { frames.Add(new Dictionary<string, object> { ["frame"] = f++, ["fields"] = Snap() }); }

        // frame 0: 初始默认值(卡 criteria #1)
        Cap();

        // frame 1: 探针改写全部 12 字段为非默认值(卡 criteria #2 样例 score=99/combo=5/mode=1/
        //          numberOfRows=7/numberOfTiles=42,其余字段补满覆盖「重置 8 + 保留 4」全集)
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
        Cap();

        // frame 2: invoke RestartVariables() → 8 字段回默认,currentMenu/mode/numberOfTiles/restart 保留(criteria #2/#3)
        Vars.RestartVariables();
        Cap();

        // frame 3: 无操作再读一帧 → 无自发突变(criteria #4)
        Cap();

        // frame 4: 复位态再 invoke RestartVariables() → 幂等,值不变
        Vars.RestartVariables();
        Cap();

        var json = JsonSerializer.Serialize(frames, new JsonSerializerOptions { WriteIndented = true });
        var outPath = args.Length > 0 ? args[0] : "oracle.json";
        File.WriteAllText(outPath, json);
        Console.WriteLine("wrote " + outPath);
    }
}
