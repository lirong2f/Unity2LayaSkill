// AvailableMoves-core L1 真值生成器(dotnet console)。
// 逻辑【原样抄入】AvailableMoves.cs:12-59 —— Moves() 的检测循环 + 分支结构 +
// CheckAvailableMoves 逐字保留(C# int 比较/else-if 阈值语义由 C# 编译器原生提供);
// 仅把场景/物理 API 替换为等价网格模拟(卡 notes a:OverlapCircle 半径0+Default 层
// ≡ 网格格点占位查询,契约为「存在同色四邻」布尔 any):
//   GameObject.FindGameObjectsWithTag("tile")      → inputs.json 的 tiles 数组(数组序)
//   Physics2D.OverlapCircle(new Vector2(...),0,1)  → 整数格点字典查询 Overlap(x,y)
//   col.gameObject.name / GetComponent<TileColor>().tileColor → Cell.name / Cell.tileColor
//   Vars.level/color/canDestoryTiles               → 每 case 由 inputs 初始化的局部量
//   Destroy(border…)/Init(...)/LevelClearSound     → 场景副作用,记录 branch 与 Init 实参
//   Invoke("GameOverSound"/"ShowGameOverMenu")     → -interaction 卡范围,仅记录 branch=2
// 输出帧格式(每 case 一帧):
//   [{frame,time,fields:{caseId,hasAvailableMove,branch,level,color,canDestory,initRows,initCols}}]
//   branch: 1=有同色邻接 2=无可消步且有 tile(game-over) 3=无 tile(升级);
//   initRows/initCols 仅 branch=3 有效,其余为 0。
// 用法:dotnet run -v q --nologo -- <inputs.json> <oracle.json>
using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;

class Cell
{
    public int x;
    public int y;
    public int tileColor;   // GetComponent<TileColor>().tileColor
    public string name;     // col.gameObject.name(tile / bottomCollider)
}

class Program
{
    static bool hasAvailableMove = false;                       // AvailableMoves.cs:10
    static Dictionary<(int, int), Cell> grid;

    // Physics2D.OverlapCircle(new Vector2(x, y), 0, 1) 的网格等价:格点占位查询
    static Cell Overlap(int x, int y) => grid.TryGetValue((x, y), out var c) ? c : null;

    // ===== 原样抄自 AvailableMoves.cs:53-59 =====
    // private void CheckAvailableMoves(GameObject tile, Collider2D col) {
    //     if(col == null || col.gameObject.name.Equals("bottomCollider")) return;
    //     if(tile.GetComponent<TileColor>().tileColor == col.GetComponent<TileColor>().tileColor) {
    //         hasAvailableMove = true;
    //         return;
    //     }
    // }
    static void CheckAvailableMoves(Cell tile, Cell col)
    {
        if (col == null || col.name.Equals("bottomCollider")) return;
        if (tile.tileColor == col.tileColor)
        {
            hasAvailableMove = true;
            return;
        }
    }

    static int Main(string[] args)
    {
        if (args.Length < 2) { Console.Error.WriteLine("用法: dotnet run -- <inputs.json> <oracle.json>"); return 1; }
        var doc = JsonDocument.Parse(File.ReadAllText(args[0]));
        var frames = new List<object>();
        int frame = 0;
        foreach (var c in doc.RootElement.GetProperty("cases").EnumerateArray())
        {
            int caseId = c.GetProperty("caseId").GetInt32();
            int Vars_level = c.GetProperty("level").GetInt32();                  // Vars.level
            int Vars_color = c.GetProperty("color").GetInt32();                  // Vars.color
            bool Vars_canDestoryTiles = c.GetProperty("canDestory").GetInt32() != 0; // Vars.canDestoryTiles(保留原拼写)

            var tilesEl = c.GetProperty("tiles");
            var allTiles = new Cell[tilesEl.GetArrayLength()];                   // FindGameObjectsWithTag("tile")
            for (int k = 0; k < allTiles.Length; k++)
            {
                allTiles[k] = new Cell
                {
                    x = tilesEl[k].GetProperty("x").GetInt32(),
                    y = tilesEl[k].GetProperty("y").GetInt32(),
                    tileColor = tilesEl[k].GetProperty("c").GetInt32(),
                    name = "tile"
                };
            }
            grid = new Dictionary<(int, int), Cell>();
            foreach (var t in allTiles) grid[(t.x, t.y)] = t;                    // tiles 先入网格
            foreach (var e in c.GetProperty("extras").EnumerateArray())          // extras 后入(与 TS 端同序)
            {
                var cell = new Cell
                {
                    x = e.GetProperty("x").GetInt32(),
                    y = e.GetProperty("y").GetInt32(),
                    tileColor = 0,
                    name = e.GetProperty("name").GetString()
                };
                grid[(cell.x, cell.y)] = cell;
            }

            // ===== 检测循环原样抄自 AvailableMoves.cs:12-27(OverlapCircle → Overlap 网格点查询)=====
            hasAvailableMove = false;
            for (int i = 0; i < allTiles.Length; i++)
            {
                Cell leftTile = Overlap(allTiles[i].x - 1, allTiles[i].y);
                CheckAvailableMoves(allTiles[i], leftTile);
                if (hasAvailableMove) break;
                Cell rightTile = Overlap(allTiles[i].x + 1, allTiles[i].y);
                CheckAvailableMoves(allTiles[i], rightTile);
                if (hasAvailableMove) break;
                Cell upperTile = Overlap(allTiles[i].x, allTiles[i].y + 1);
                CheckAvailableMoves(allTiles[i], upperTile);
                if (hasAvailableMove) break;
                Cell bottomTile = Overlap(allTiles[i].x, allTiles[i].y - 1);
                CheckAvailableMoves(allTiles[i], bottomTile);
                if (hasAvailableMove) break;
            }

            // ===== 分支结构原样抄自 AvailableMoves.cs:28-49(场景副作用 → branch/Init 实参记录)=====
            int branch;
            int initRows = 0, initCols = 0;
            if (!hasAvailableMove)
            {
                if (allTiles.Length > 0)   // cs:29 FindGameObjectsWithTag("tile").Length > 0(稳态下等于快照长度)
                {
                    // cs:30-31 Invoke("GameOverSound",0.5f) / Invoke("ShowGameOverMenu",1f) → -interaction 卡
                    branch = 2;
                }
                else
                {
                    Vars_level++;                                  // cs:33
                    if (Vars_level == 5)                           // cs:34-38(else-if 阈值)
                    {
                        Vars_color = 4;
                    }
                    else if (Vars_level == 10)
                    {
                        Vars_color = 5;
                    }
                    Vars_canDestoryTiles = true;                   // cs:39
                    // cs:40-44 Destroy(border×4 + bottomCollider) → 场景副作用,无数值观测
                    initRows = 20 + Vars_level;                    // cs:45 Init(20 + Vars.level, 10 + Vars.level)
                    initCols = 10 + Vars_level;
                    // cs:46 LevelClearSound.Play() → -interaction 卡
                    branch = 3;
                }
            }
            else
            {
                branch = 1;
            }

            frames.Add(new
            {
                frame,
                time = Math.Round(frame * 0.0166667, 7),
                fields = new
                {
                    caseId,
                    hasAvailableMove = hasAvailableMove ? 1 : 0,
                    branch,
                    level = Vars_level,
                    color = Vars_color,
                    canDestory = Vars_canDestoryTiles ? 1 : 0,
                    initRows,
                    initCols
                }
            });
            frame++;
        }
        File.WriteAllText(args[1], JsonSerializer.Serialize(frames, new JsonSerializerOptions { WriteIndented = false }));
        Console.WriteLine($"oracle frames={frames.Count} -> {args[1]}");
        return 0;
    }
}
