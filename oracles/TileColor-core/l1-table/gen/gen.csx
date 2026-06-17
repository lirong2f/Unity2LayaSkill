// TileColor-core L1 真值表生成器(detection 侧)
// C# 调色板公式【原样抄自】TileColor.cs:12-22(if/else 链与 float 字面量逐字符一致,未改写语义)。
// UnityEngine.Color 在纯 console 不可用 → 以最小等价 struct 顶替:float32 分量,
// 3 参构造隐含 a=1(Unity Color(r,g,b) 同语义)。输出时 (double) 强转保留 float32 量化值。
using System;
using System.Globalization;
using System.Text;

struct Color
{
    public float r, g, b, a;
    public Color(float r, float g, float b) { this.r = r; this.g = g; this.b = b; this.a = 1f; }
    public Color(float r, float g, float b, float a) { this.r = r; this.g = g; this.b = b; this.a = a; }
}

static class Program
{
    // ===== 原样抄入 TileColor.cs:12-22(tileColor 为输入参数,其余逐字符一致)=====
    static Color Map(int tileColor)
    {
        Color color;
        if(tileColor == 0) {
            color = new Color(0.2f,0.7f,0.9f);
        }else if(tileColor == 1) {
            color = new Color(0.6f,0.8f,0);
        }else if(tileColor == 2){
            color = new Color(1,0.26f,0.26f);
        }else if(tileColor == 3){
            color = new Color(1,0.73f,0.2f);
        } else {
            color = new Color(0.6f,0.4f,0.8f);
        }
        return color;
    }
    // =====================================================================

    static string D(float v) => ((double)v).ToString("R", CultureInfo.InvariantCulture);

    static void Main()
    {
        // 输入清单:卡 criteria 指定 index = 0..4(含 else 分支)
        int[] inputs = { 0, 1, 2, 3, 4 };
        var sb = new StringBuilder();
        sb.Append("[");
        for (int i = 0; i < inputs.Length; i++)
        {
            var c = Map(inputs[i]);
            if (i > 0) sb.Append(",");
            sb.Append($"{{\"frame\":{i},\"fields\":{{\"index\":{inputs[i]},\"r\":{D(c.r)},\"g\":{D(c.g)},\"b\":{D(c.b)}}}}}");
        }
        sb.Append("]");
        Console.WriteLine(sb.ToString());
    }
}
