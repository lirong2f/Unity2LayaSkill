// AddNewTiles-core L1 真值生成器(dotnet console)。
// 公式【原样抄入】AddNewTiles.cs:11-21 —— InstantiateNewTiles 的循环结构与坐标表达式
// 逐字保留(C# int 截断除法语义由 C# 编译器原生提供,这正是真值表的意义);
// 仅把场景副作用替换为等价计数模拟:
//   GameObject.FindGameObjectsWithTag("column")        → inputs.json 的 counts 数组(childCount 初值)
//   Instantiate(...) + instance.transform.parent = ... → 记录 (i,x,y) 后 childCount+1
//   (源码先用 childCount 算 position、后 setParent,故公式读到的是「加入前」计数,
//    与此处「先记录后 +1」时序一致。)
// 输出帧格式:[{frame,fields:{caseId,kind,seq,columnIndex,x,y}}]
//   kind=0 摘要帧(seq=该 case 总补块数,columnIndex=-1,x=y=0),kind=1 补块帧(seq=case 内序号)。
// 用法:dotnet run -- <inputs.json> <oracle.json>
using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;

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
            int numberOfRows = c.GetProperty("rows").GetInt32();   // Vars.numberOfRows
            int level = c.GetProperty("level").GetInt32();         // Vars.level
            int cols = c.GetProperty("cols").GetInt32();
            var countsEl = c.GetProperty("counts");
            int[] childCount = new int[cols];                      // column[i].transform.childCount 模拟
            for (int k = 0; k < cols; k++) childCount[k] = countsEl[k].GetInt32();

            var placements = new List<(int col, int x, int y)>();
            // ===== 以下循环与表达式原样抄自 AddNewTiles.cs:13-19 =====
            // for(int i = 0; i < column.Length; i++) {
            //   while(column[i].transform.childCount < Vars.numberOfRows + Vars.level) {
            //     GameObject instance = Instantiate(Resources.Load("tile", typeof(GameObject))) as GameObject;
            //     int oddNumberOfRows = Vars.numberOfRows % 2 != 0? 1 : 0;
            //     instance.transform.position = new Vector2(i - column.Length / 2 ,
            //       (Vars.numberOfRows + oddNumberOfRows + Vars.level) / 2
            //       - (Vars.numberOfRows + Vars.level - column[i].transform.childCount));
            //     instance.transform.parent = column[i].transform;
            //   }
            // }
            for (int i = 0; i < childCount.Length; i++)
            {
                while (childCount[i] < numberOfRows + level)
                {
                    int oddNumberOfRows = numberOfRows % 2 != 0 ? 1 : 0;
                    int x = i - childCount.Length / 2;
                    int y = (numberOfRows + oddNumberOfRows + level) / 2 - (numberOfRows + level - childCount[i]);
                    placements.Add((i, x, y));
                    childCount[i] = childCount[i] + 1; // setParent → childCount+1
                }
            }
            // ===== 原样抄入结束 =====

            frames.Add(new { frame = frame++, fields = new { caseId, kind = 0, seq = placements.Count, columnIndex = -1, x = 0, y = 0 } });
            for (int s = 0; s < placements.Count; s++)
            {
                var p = placements[s];
                frames.Add(new { frame = frame++, fields = new { caseId, kind = 1, seq = s, columnIndex = p.col, x = p.x, y = p.y } });
            }
        }
        File.WriteAllText(args[1], JsonSerializer.Serialize(frames, new JsonSerializerOptions { WriteIndented = false }));
        Console.WriteLine($"oracle frames={frames.Count} -> {args[1]}");
        return 0;
    }
}
