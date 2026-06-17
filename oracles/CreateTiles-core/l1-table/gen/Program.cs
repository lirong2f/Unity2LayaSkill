// CreateTiles-core L1 真值表生成器
// 来源:E:/unityProject/projectColorBlock/Assets/Color Blocks/Scripts/CreateTiles.cs Init(19-97)
// 原则:C# 原公式【原样抄入】—— 所有算术表达式与分支逐字符保留(int 除法天然截断、float 字面量保留 f 后缀);
//      仅把 Unity 场景副作用对象(Camera/Instantiate/Slider/GameObject)换成惰性记录器 Rec,不改写任何语义。
// 输入清单见 inputs(对应卡 criteria:Init(20,10) / Init(21,11) / Init(30,10))。
// 输出:stdout JSON,帧格式 [{frame,fields:{...}}],由调用方重定向存 oracle.json。
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

class Rec
{
    public float posX, posY;     // transform.position (Vector2 → 仅 x,y)
    public float scaleX, scaleY; // transform.localScale (Vector2 赋值 → 仅 x,y;z 隐式 0 不参与 2D 对比)
}

class CreateTilesOracle
{
    // ===== 字段声明照抄 CreateTiles.cs:10-17(类型一致:int / float / 数组 / instance)=====
    private int startPosRows;
    private int startPosColumn;
    private int oddNumber = 0;
    private int oddNumberColumn = 0;
    Rec[] columns;
    Rec instance;
    float borderAddXPosition = 0;
    float borderAddYPosition = 0;

    // ===== 观测出口(替代 Unity 场景对象的记录器)=====
    public float orthographicSize;            // Camera.main.orthographicSize(Unity 中是 float)
    public float camX, camY, camZ;            // Camera.main.transform.position
    public int numberOfTiles;                 // Vars.numberOfTiles
    public Rec bottomColliderRec, borderRight, borderLeft, borderTop, borderBottom, firstTile, lastTile;
    public int columnCount;

    public int StartPosRows => startPosRows;
    public int StartPosColumn => startPosColumn;
    public int OddNumber => oddNumber;
    public int OddNumberColumn => oddNumberColumn;
    public float BorderAddXPosition => borderAddXPosition;
    public float BorderAddYPosition => borderAddYPosition;
    public Rec Instance => instance;

    public void Init(int numberOfRows, int numberOfColumns)
    {
        // CreateTiles.cs:20-23 原样
        borderAddXPosition = 0;
        borderAddYPosition = 0;
        oddNumber = 0;
        oddNumberColumn = 0;

        // CreateTiles.cs:25-29 原样(int 除法截断后再比较/加一)
        if (numberOfRows / 2 > numberOfColumns) {
            orthographicSize = numberOfRows / 2 + 1;
        } else {
            orthographicSize = numberOfColumns + 1;
        }

        // CreateTiles.cs:31-38 原样
        if (numberOfRows % 2 == 0) {
            oddNumber = 0;
            startPosRows = numberOfRows / 2;
            borderAddYPosition = 0.5f;
        } else {
            oddNumber = 1;
            startPosRows = (numberOfRows - 1) / 2;
        }

        // CreateTiles.cs:40-49 原样(new Vector3(-0.5f,0,-10) → 三分量记录)
        if (numberOfColumns % 2 == 0) {
            oddNumberColumn = 0;
            startPosColumn = numberOfColumns / 2;
            camX = -0.5f; camY = 0; camZ = -10;
            borderAddXPosition = 0.5f;
        } else {
            oddNumberColumn = 1;
            startPosColumn = (numberOfColumns - 1) / 2;
            camX = 0; camY = 0; camZ = -10;
        }

        // CreateTiles.cs:52 原样(故意 +1 长度)
        columns = new Rec[numberOfColumns + 1];

        // CreateTiles.cs:54
        numberOfTiles = 0;
        columnCount = 0;
        firstTile = null; lastTile = null;

        // CreateTiles.cs:56-65 原样(Instantiate → new Rec;new Vector2(x,y) → posX/posY)
        for (int x = -startPosColumn; x < startPosColumn + oddNumberColumn; x++) {
            columns[(x + startPosColumn)] = new Rec();
            columnCount++;
            for (int y = -startPosRows; y < startPosRows + oddNumber; y++) {
                instance = new Rec();
                instance.posX = x;
                instance.posY = y;
                if (firstTile == null) firstTile = instance;
                lastTile = instance;
                numberOfTiles++;
            }
        }

        // CreateTiles.cs:66-67 Slider:maxValue=Vars.numberOfTiles / value=0 —— 数值已由 numberOfTiles 字段覆盖,
        // 真值生成器无 Slider 对象(对应 batchmode 桩保命后的继续执行路径)

        // CreateTiles.cs:69-71 原样(局部变量,不写 instance 字段 —— 保形关键)
        Rec bottomCollider = new Rec();
        bottomCollider.posX = 0;
        bottomCollider.posY = -startPosRows - 1;
        bottomColliderRec = bottomCollider;

        // CreateTiles.cs:74-78 borderRight 原样
        instance = new Rec();
        instance.scaleX = numberOfColumns; instance.scaleY = numberOfColumns * 10;
        instance.posX = numberOfColumns - borderAddXPosition; instance.posY = 0;
        borderRight = instance;

        // CreateTiles.cs:80-84 borderLeft 原样
        instance = new Rec();
        instance.scaleX = numberOfColumns; instance.scaleY = numberOfColumns * 10;
        instance.posX = -numberOfColumns - borderAddXPosition; instance.posY = 0;
        borderLeft = instance;

        // CreateTiles.cs:86-90 borderTop 原样
        instance = new Rec();
        instance.scaleX = numberOfRows * 10; instance.scaleY = numberOfRows;
        instance.posX = 0; instance.posY = numberOfRows - borderAddYPosition;
        borderTop = instance;

        // CreateTiles.cs:92-96 borderBottom 原样(Init 结束后 instance 停在此处 —— 观测契约)
        instance = new Rec();
        instance.scaleX = numberOfRows * 10; instance.scaleY = numberOfRows;
        instance.posX = 0; instance.posY = -numberOfRows - borderAddYPosition;
        borderBottom = instance;
    }
}

class Program
{
    static void Main()
    {
        // 输入清单(卡 criteria 三组参数,顺序即帧号)
        var inputs = new (int rows, int cols)[] { (20, 10), (21, 11), (30, 10) };

        var sb = new StringBuilder();
        sb.Append("[\n");
        for (int i = 0; i < inputs.Length; i++)
        {
            var o = new CreateTilesOracle();
            o.Init(inputs[i].rows, inputs[i].cols);

            var f = new List<(string k, double v)>
            {
                ("inputRows", inputs[i].rows),
                ("inputCols", inputs[i].cols),
                ("orthoSize", o.orthographicSize),
                ("camPosX", o.camX), ("camPosY", o.camY), ("camPosZ", o.camZ),
                ("numberOfTiles", o.numberOfTiles),
                ("startPosRows", o.StartPosRows),
                ("startPosColumn", o.StartPosColumn),
                ("oddNumber", o.OddNumber),
                ("oddNumberColumn", o.OddNumberColumn),
                ("borderAddXPosition", o.BorderAddXPosition),
                ("borderAddYPosition", o.BorderAddYPosition),
                ("columnCount", o.columnCount),
                ("firstTilePosX", o.firstTile.posX), ("firstTilePosY", o.firstTile.posY),
                ("lastTilePosX", o.lastTile.posX), ("lastTilePosY", o.lastTile.posY),
                ("bottomColliderPosX", o.bottomColliderRec.posX), ("bottomColliderPosY", o.bottomColliderRec.posY),
                ("borderRightPosX", o.borderRight.posX), ("borderRightPosY", o.borderRight.posY),
                ("borderRightScaleX", o.borderRight.scaleX), ("borderRightScaleY", o.borderRight.scaleY),
                ("borderLeftPosX", o.borderLeft.posX), ("borderLeftPosY", o.borderLeft.posY),
                ("borderLeftScaleX", o.borderLeft.scaleX), ("borderLeftScaleY", o.borderLeft.scaleY),
                ("borderTopPosX", o.borderTop.posX), ("borderTopPosY", o.borderTop.posY),
                ("borderTopScaleX", o.borderTop.scaleX), ("borderTopScaleY", o.borderTop.scaleY),
                ("instancePosX", o.Instance.posX), ("instancePosY", o.Instance.posY),
                ("instanceScaleX", o.Instance.scaleX), ("instanceScaleY", o.Instance.scaleY)
            };

            sb.Append("  {\"frame\": ").Append(i).Append(", \"fields\": {");
            for (int k = 0; k < f.Count; k++)
            {
                if (k > 0) sb.Append(", ");
                sb.Append('"').Append(f[k].k).Append("\": ")
                  .Append(f[k].v.ToString("R", CultureInfo.InvariantCulture));
            }
            sb.Append("}}");
            sb.Append(i < inputs.Length - 1 ? ",\n" : "\n");
        }
        sb.Append("]\n");
        Console.Out.Write(sb.ToString());
    }
}
