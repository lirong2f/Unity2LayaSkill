// Menus-core L1 真值生成器 —— Menus.cs 各入口方法对 Vars 静态字段 + Time.timeScale 的写入逻辑【原样抄入】
//   源: E:/unityProject/projectColorBlock/Assets/Color Blocks/Scripts/Menus.cs(+ Vars.cs)
//   纪律(卡 L1 配方):场景/UI/音频/委派副作用(SetActive/Find/GetComponent/CreateTiles.Init/
//     TimeModeTimer.timer=61/ClearTheScene/ScoreText.text)一律【空操作占位】——只追 Vars 状态 + timeScale。
//   timeScale 取整数替身(Unity Time.timeScale 默认 1;ShowPauseMenu=0 / Hide=Replay=Back=1)。
//   重采: 见同目录 ../capture.json(%TEMP% 临时 dotnet 项目,csproj <Nullable>disable</Nullable>,
//          `dotnet run -v q -- <oracle.json 绝对路径>`;真值写文件,stdout 不污染)。
using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;

// ---- Vars.cs 原样抄入(去 MonoBehaviour 基类;全员 static,基类不参与被测语义)----
public static class Vars
{
    public static int currentMenu = 0;
    public static int mode = 0;
    public static int pause = 0;
    public static int numberOfRows = 20;
    public static int numberOfColumns = 10;
    public static int numberOfTiles = 0;
    public static bool canDestoryTiles = true;
    public static int combo = 0;
    public static int score = 0;
    public static int level = 0;
    public static int color = 3;
    public static int restart = 0;

    public static void RestartVariables()
    {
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

// ---- UnityEngine.Time.timeScale 的整数替身(全局时间缩放;默认 1)----
public static class Time { public static int timeScale = 1; }

// ---- Menus.cs 入口方法:仅保留对 Vars/timeScale 的写入,其余 Unity 场景/UI/音频副作用空操作 ----
public static class Menus
{
    public static void Start()                      // Menus.cs:20-24
    {
        Vars.restart = 0;                           // :21
        // :22 buttonClick = Find("ButtonClickSound")... / :23 Application.targetFrameRate=300 → 空操作(非 Vars)
    }

    public static void StandardMode()               // Menus.cs:26-32
    {
        Vars.mode = 0;                              // :27
        Vars.score = 0;                             // :28
        // :29-30 levelIndicatorSlider/timer SetActive → 空操作
        StartTheGameAnimation();                    // :31
    }

    public static void TimeMode()                   // Menus.cs:34-40
    {
        Vars.mode = 1;                              // :35
        Vars.score = 0;                             // :36
        // :37-38 levelIndicatorSlider/timer SetActive → 空操作
        StartTheGameAnimation();                    // :39
    }

    static void StartTheGameAnimation()             // Menus.cs:42-45
    {
        // :43 transitionAnimation.SetActive(true) → 空操作
        Vars.currentMenu = 1;                       // :44
    }

    public static void StartTheGame()               // Menus.cs:47-57
    {
        // :48-49 mainMenuUI/gameplayUI SetActive → 空操作
        Vars.numberOfRows = 20;                     // :50
        Vars.numberOfColumns = 10;                  // :51
        // :52 Find("GameManager").GetComponent<CreateTiles>().Init(rows,cols) → 空操作(委派,非 Vars)
        if (Vars.mode == 1)                         // :53
        {
            // :54 timer.SetActive(true) / :55 timer.GetComponent<TimeModeTimer>().timer = 61 → 空操作(非 Vars)
        }
    }

    public static void ShowPauseMenu()              // Menus.cs:71-76
    {
        // :72 buttonClick.Play() → 空操作
        Vars.pause = 1;                             // :73
        Time.timeScale = 0;                         // :74
        // :75 pauseMenu.SetActive(true) → 空操作
    }

    public static void HidePauseMenu()              // Menus.cs:78-83
    {
        // :79 buttonClick.Play() → 空操作
        Vars.pause = 0;                             // :80
        Time.timeScale = 1;                         // :81
        // :82 pauseMenu.SetActive(false) → 空操作
    }

    public static void ReplayTransition()           // Menus.cs:85-89
    {
        // :86 buttonClick.Play() / :87 transitionAnimation.SetActive(true) → 空操作
        Vars.currentMenu = 2;                       // :88
    }

    public static void Replay()                     // Menus.cs:91-101
    {
        // :92 GameOverMenu.SetActive(false) → 空操作
        Vars.RestartVariables();                    // :93
        Vars.restart = 1;                           // :94
        Vars.pause = 0;                             // :95
        Time.timeScale = 1;                         // :96
        // :97 pauseMenu.SetActive(false) / :98 ClearTheScene() / :99 ScoreText.text=... → 空操作
        StartTheGame();                             // :100
    }

    public static void BackToMainMenuTransition()   // Menus.cs:103-107
    {
        // :104 buttonClick.Play() / :105 transitionAnimation.SetActive(true) → 空操作
        Vars.currentMenu = 0;                       // :106
    }

    public static void BackToMainMenu()             // Menus.cs:109-120
    {
        // :110 GameOverMenu.SetActive(false) → 空操作
        Vars.RestartVariables();                    // :111
        Vars.restart = 1;                           // :112
        Vars.pause = 0;                             // :113
        Time.timeScale = 1;                         // :114
        // :115 pauseMenu.SetActive(false) / :116 ClearTheScene() / :117 ScoreText.text=... /
        // :118-119 mainMenuUI/gameplayUI SetActive → 空操作
    }
}

public static class Program
{
    // 观测集合 = 卡 observeFields 的 8 个字段;timeScale 用别名 "timeFactor" 输出(避开 compare.mjs
    // SPATIAL_HINT 空间正则的 /scale/ 命中,见 ../capture.json 别名说明)。
    static Dictionary<string, object> Snap() => new Dictionary<string, object>
    {
        ["static:Vars.mode"] = Vars.mode,
        ["static:Vars.score"] = Vars.score,
        ["static:Vars.currentMenu"] = Vars.currentMenu,
        ["static:Vars.pause"] = Vars.pause,
        ["static:Vars.restart"] = Vars.restart,
        ["static:Vars.numberOfRows"] = Vars.numberOfRows,
        ["static:Vars.numberOfColumns"] = Vars.numberOfColumns,
        ["timeFactor"] = Time.timeScale,   // 别名 of static:UnityEngine.Time.timeScale
    };

    public static void Main(string[] args)
    {
        var frames = new List<object>();
        int f = 0;
        void Cap() { frames.Add(new Dictionary<string, object> { ["frame"] = f++, ["fields"] = Snap() }); }

        // 与 Laya 端 run-laya.cjs 完全相同的初始 Vars + 方法调用序列(注入字段两端皆空,对齐 core 可测语义)
        Menus.Start();                       Cap(); // f0  restart=0
        Menus.StandardMode();                Cap(); // f1  mode=0,score=0,currentMenu=1
        Menus.TimeMode();                    Cap(); // f2  mode=1,score=0,currentMenu=1
        Menus.StartTheGame();                Cap(); // f3  rows=20,cols=10(mode==1 委派 timer=61 不观测)
        Menus.ShowPauseMenu();               Cap(); // f4  pause=1,timeScale=0
        Menus.HidePauseMenu();               Cap(); // f5  pause=0,timeScale=1
        Menus.ReplayTransition();            Cap(); // f6  currentMenu=2
        Vars.score = 99; Vars.pause = 1; Vars.restart = 0; Cap(); // f7  脏态预置(验 Replay 复位)
        Menus.Replay();                      Cap(); // f8  RestartVariables→score=0;restart=1;pause=0;timeScale=1;rows/cols=20/10
        Menus.BackToMainMenuTransition();    Cap(); // f9  currentMenu=0
        Vars.score = 55; Vars.pause = 1; Vars.restart = 0; Cap(); // f10 脏态预置(验 BackToMainMenu 复位)
        Menus.BackToMainMenu();              Cap(); // f11 RestartVariables→score=0;restart=1;pause=0;timeScale=1;rows/cols=20/10

        var json = JsonSerializer.Serialize(frames, new JsonSerializerOptions { WriteIndented = true });
        var outPath = args.Length > 0 ? args[0] : "oracle.json";
        File.WriteAllText(outPath, json);
        Console.WriteLine("wrote " + outPath);
    }
}
