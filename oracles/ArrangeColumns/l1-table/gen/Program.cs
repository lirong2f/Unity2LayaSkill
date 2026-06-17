// ArrangeColumns L1 真值生成器(dotnet console)。
// 列压缩 x 位移算法【原样抄入】ArrangeColumns.cs:13-21 的 MoveCol 双层循环;仅把场景/物理
// API 替换为等价的纯数组模拟(契约为「存活列的最终 x 序列」):
//   GameObject[] allColumns = FindGameObjectsWithTag("column")  → inputs.json 的 cols 数组(创建序)
//   allColumns[i].transform.childCount == 0                     → cols[i].childCount == 0(空列)
//   Destroy(allColumns[i].gameObject)                           → 帧末延迟销毁:不从数组移除,
//                                                                 空列仍参与后续内层 j 循环(原样保留)
//   allColumns[j].transform.position.x - 1                      → xs[j] - 1(只动 x)
//   GameObject.Find("GameManager")...Moves()                    → 场景副作用,L1 不涉及
// 关键 quirk(忠实源码、勿"修正"):空列被 Destroy 标记后仍留在数组里,内层 j 从 i 自身起跳
// (含空列自己)逐个 x-1,多个空列效果叠加;最终只从 childCount!=0 的存活列输出 x。
// 输出帧格式(每 case 一帧):
//   [{frame,time,fields:{caseId, survivorCount, survivorXs:[...]}}]
// 用法:dotnet run -v q -- <inputs.json> <oracle.json>
//   (net10 SDK 下 `dotnet run --nologo` 会把 --nologo 当应用参数透传,勿加)
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;

class Col
{
    public int x;          // allColumns[i].transform.position.x(列号/逻辑 x)
    public int childCount; // allColumns[i].transform.childCount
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
            var colsEl = c.GetProperty("cols");
            var allColumns = new Col[colsEl.GetArrayLength()];
            for (int k = 0; k < allColumns.Length; k++)
            {
                allColumns[k] = new Col
                {
                    x = colsEl[k].GetProperty("x").GetInt32(),
                    childCount = colsEl[k].GetProperty("childCount").GetInt32(),
                };
            }

            // ===== 位移算法原样抄自 ArrangeColumns.cs:14-21 =====
            // for(int i = 0; i < allColumns.Length; i++) {
            //     if(allColumns[i].transform.childCount == 0) {
            //         Destroy(allColumns[i].gameObject);                 // 帧末延迟:数组不缩短
            //         for(int j = i; j < allColumns.Length; j++) {       // j 从 i 自身起跳
            //             allColumns[j].transform.position =
            //                 new Vector2(allColumns[j].transform.position.x - 1, ...y);
            //         }
            //     }
            // }
            // 工作副本 xs(镜像 Vector2 值语义,不改原 childCount 判定)
            int[] xs = allColumns.Select(t => t.x).ToArray();
            for (int i = 0; i < allColumns.Length; i++)
            {
                if (allColumns[i].childCount == 0)
                {
                    for (int j = i; j < allColumns.Length; j++)
                    {
                        xs[j] = xs[j] - 1;
                    }
                }
            }

            // 存活输出:Destroy 后空列不在场景树,只取 childCount!=0 的列的最终 x(保持创建序)
            var survivors = new List<int>();
            for (int i = 0; i < allColumns.Length; i++)
            {
                if (allColumns[i].childCount != 0) survivors.Add(xs[i]);
            }

            frames.Add(new
            {
                frame,
                time = Math.Round(frame * 0.0166667, 7),
                fields = new
                {
                    caseId,
                    survivorCount = survivors.Count,
                    survivorXs = survivors.ToArray(),
                }
            });
            frame++;
        }
        File.WriteAllText(args[1], JsonSerializer.Serialize(frames, new JsonSerializerOptions { WriteIndented = false }));
        Console.WriteLine($"oracle frames={frames.Count} -> {args[1]}");
        return 0;
    }
}
