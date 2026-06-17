// NearbyTilesWithSameColor-core L1 真值生成器(dotnet console)。
// 消除级联算法【原样建模】NearbyTilesWithSameColor.cs 的方法结构,仅把 Unity 场景/物理 API
// 替换为等价的纯网格模拟(契约 = 「本次点击最终被消除的 tile 集合」):
//   OnMouseDown                     → Click(grid, cx, cy):点击格无 tile 直接返回空集(OnMouseDown 仅由 tile 碰撞体触发)
//   Physics2D.OverlapCircle(p±1,0,1)→ FindAt(x,y):radius=0+单层 = 该格点存在性查询(取整网格)
//   CheckNearbyTiles (cs:37-49)     → 逐左/右/上/下(±1,无对角)CheckTheColors
//   CheckTheColors  (cs:82-114)     → 空/bottomCollider 跳过;同色则 Destroy 邻居 + (isTileActive 守卫) Destroy 自身
//   Destroy(go) + OnDestroy(cs:116) → DestroyTile():combo++ / numberOfTiles-- / 递归 CheckNearbyTiles(泛洪)
// 关键等价性证明(忠实源码,勿"修正"):
//   Unity Destroy 帧末延迟、OnDestroy 级联在帧末统一跑;本模拟用立即销毁(FindAt 排除 destroyed)。
//   二者最终消除集合恒等 —— 「会跑 CheckNearbyTiles 的节点」= {点击格} ∪ {被销毁节点};一个 tile 被销毁
//   当且仅当它是某 runner 的同色四邻 ⇔ 它经同色四连通从点击格可达。延迟/立即只影响级联中间帧的可见性
//   (judge=short-window 已把中间帧排除在比对窗外),不改最终集合(kb:cand-destroy-deferred-vs-immediate)。
//   DestroyTile 幂等守卫(if destroyed return)镜像引擎 Node.destroy 幂等 → 每片同色连通域 tile 各计一次 combo。
//   名为 bottomCollider 的具名碰撞体不是 tile(无 tileColor),不在 tiles 输入中,不参与同色比对(cs:83);
//   其按名跳过 + 作下落地板属运行时层(L2/L3),纯函数层不建模。
// scoreDelta == combo*combo(C# int 乘法,cs:65);bestScoreKey:mode 0→bestScoreStandard / 1→bestScoreTime / else null(cs:69-77)。
// 输出帧格式(每 case 一帧):
//   [{frame,time,fields:{caseId, elimCount, scoreDelta, cellList, bestKey}}]
//   cellList = 被消除格按 (x,y) 字典序排序后 "x,y" 以 ';' 连接(空集="");与移植端同序后比对,泛洪顺序不影响集合。
// 用法:dotnet run -v q -- <inputs.json> <oracle.json>
//   (net10 SDK 下 `dotnet run --nologo` 会把 --nologo 当应用参数透传,勿加 — kb:cand-dotnet-run-nologo-net10)
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;

class Tile
{
    public int x;
    public int y;
    public int color;
    public bool destroyed = false;   // 引擎 Node.destroy:_destroyed=true(立即语义)
    public bool isTileActive = true;  // cs:11 防自身被重复销毁
}

class Sim
{
    // 网格:key "x,y" → tile;FindAt 取整查找(OverlapCircle radius=0 = 格点存在性)
    readonly Dictionary<string, Tile> grid = new Dictionary<string, Tile>();
    public int combo = 0;
    public int numberOfTiles = 0;
    readonly List<Tile> destroyedOrder = new List<Tile>();

    public Sim(IEnumerable<Tile> tiles)
    {
        foreach (var t in tiles)
        {
            grid[t.x + "," + t.y] = t; // 取整已在输入(整数坐标)
            numberOfTiles++;
        }
    }

    // OverlapCircle(point, radius=0, layerMask=1) 的等价:活 tile 格点查询(立即销毁:排除 destroyed)
    Tile FindAt(int x, int y)
    {
        if (grid.TryGetValue(x + "," + y, out var t) && !t.destroyed) return t;
        return null;
    }

    // cs:17-24/37 — OnMouseDown 入口:点击格必须命中 tile(OnMouseDown 仅由 tile 碰撞体触发)
    public List<Tile> Click(int cx, int cy)
    {
        var clicked = FindAt(cx, cy);
        if (clicked == null) return destroyedOrder; // 点击空格 → 无任何 Destroy(空集)
        CheckNearbyTiles(clicked);
        return destroyedOrder;
    }

    // cs:37-49 — 四邻(左/右/上/下,±1,无对角)同色检测
    void CheckNearbyTiles(Tile self)
    {
        CheckTheColors(self, FindAt(self.x - 1, self.y)); // cs:38-39 左
        CheckTheColors(self, FindAt(self.x + 1, self.y)); // cs:41-42 右
        CheckTheColors(self, FindAt(self.x, self.y + 1)); // cs:44-45 上
        CheckTheColors(self, FindAt(self.x, self.y - 1)); // cs:47-48 下
    }

    // cs:82-114 — 同色比对 + 级联销毁
    void CheckTheColors(Tile self, Tile col)
    {
        // cs:83 — 空(无碰撞体)或地板 bottomCollider → 跳过(bottomCollider 不入 tiles,此处仅 null 守卫)
        if (col == null) return;
        // cs:84 — 同色?
        if (self.color == col.color)
        {
            // cs:104 — 销毁邻居(触发其 OnDestroy → 递归泛洪)
            DestroyTile(col);
            // cs:106-112 — 本 tile 自毁(isTileActive 守卫只走一次)
            if (self.isTileActive)
            {
                self.isTileActive = false;
                DestroyTile(self);
            }
        }
    }

    // Destroy(go) + OnDestroy(cs:116-127):幂等守卫 + combo/numberOfTiles + 递归 CheckNearbyTiles
    void DestroyTile(Tile t)
    {
        if (t.destroyed) return; // 引擎 destroy 幂等;OnDestroy 每节点恰触发一次
        t.destroyed = true;
        destroyedOrder.Add(t);
        // cs:117 — restart==1 守卫:本 L1 场景恒为点击消除态(restart=0),不建模重开局分支
        combo++;          // cs:118
        numberOfTiles--;  // cs:119
        CheckNearbyTiles(t); // cs:126 — 递归四邻,泛洪整片同色四连通域
    }
}

class Program
{
    static int Main(string[] args)
    {
        if (args.Length < 2) { Console.Error.WriteLine("用法: dotnet run -- <inputs.json> <oracle.json>"); return 1; }
        var doc = JsonDocument.Parse(File.ReadAllText(args[0]));
        var frames = new List<object>();
        int frame = 0;
        foreach (var c in doc.RootElement.GetProperty("cases").EnumerateArray())
        {
            int caseId = c.GetProperty("caseId").GetInt32();
            int mode = c.GetProperty("mode").GetInt32();
            int clickX = c.GetProperty("clickX").GetInt32();
            int clickY = c.GetProperty("clickY").GetInt32();

            var tiles = new List<Tile>();
            foreach (var te in c.GetProperty("tiles").EnumerateArray())
            {
                tiles.Add(new Tile
                {
                    x = te.GetProperty("x").GetInt32(),
                    y = te.GetProperty("y").GetInt32(),
                    color = te.GetProperty("color").GetInt32(),
                });
            }

            var sim = new Sim(tiles);
            var elim = sim.Click(clickX, clickY);

            // 集合按 (x,y) 字典序排序后序列化(与移植端同序;泛洪顺序不影响集合)
            var sorted = elim.OrderBy(t => t.x).ThenBy(t => t.y).ToList();
            string cellList = string.Join(";", sorted.Select(t => t.x + "," + t.y));
            int combo = sorted.Count;          // == sim.combo == 被消除 tile 数
            int scoreDelta = combo * combo;    // cs:65
            string bestKey = mode == 0 ? "bestScoreStandard" : (mode == 1 ? "bestScoreTime" : "null"); // cs:69-77

            frames.Add(new
            {
                frame,
                time = Math.Round(frame * 0.0166667, 7),
                fields = new
                {
                    caseId,
                    elimCount = combo,
                    scoreDelta,
                    cellList,
                    bestKey,
                }
            });
            frame++;
        }
        File.WriteAllText(args[1], JsonSerializer.Serialize(frames, new JsonSerializerOptions { WriteIndented = false }));
        Console.WriteLine($"oracle frames={frames.Count} -> {args[1]}");
        return 0;
    }
}
