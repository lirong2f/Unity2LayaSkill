// Score-core L1 真值生成器 —— C# 原样表达式(Score.cs:22: "+" + Vars.combo * Vars.combo)
// 重采: dotnet run --project <本目录>(stdout 即 oracle.json 内容,见 capture.json)
using System;
using System.Collections.Generic;

class Program
{
    static void Main()
    {
        int[] combos = { 0, 1, 2, 3, 5 }; // 卡 criteria: combo∈{1,2,3,5} + 守卫值 0
        var frames = new List<string>();
        for (int i = 0; i < combos.Length; i++)
        {
            int combo = combos[i];
            string txt = "+" + combo * combo; // ← Score.cs:22 原样:乘法先于字符串拼接
            frames.Add($"{{\"frame\":{i},\"time\":{(i + 1) * 0.0166667},\"fields\":{{\"comboIn\":{combo},\"scoreText\":\"{txt}\"}}}}");
        }
        Console.Write("[" + string.Join(",", frames) + "]");
    }
}
