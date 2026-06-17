// L3IntegrationTest.cs — Unity 侧 L3 集成测试(在你的 Editor 里直接跑,采真值)
//
// 目的:用真实 Unity 引擎跑 ColorBlocks 的消除主链,采出 combo/score/numberOfTiles,
//       作为 L3 的"他证真值"——验证移植到 LayaAir 的结果是不是真的对得上原版行为。
//
// 用法(3 步,秒级):
//   1. 把本文件放进工程任意 Assets 文件夹(如 Assets/);等 Unity 编译完成。
//   2. File > New Scene > 选 Empty(空场景!不要用 Game.unity,否则和现有 GameManager/tile 冲突);
//      在 Hierarchy 右键 Create Empty 建一个空物体,把本脚本拖到它上面(或 Add Component 搜 L3IntegrationTest)。
//   3. 点 Play ▶,看 Console(Window > General > Console)里的 [L3] 输出,把两行结果复制给我。
//      看完 Stop,场景不用保存。(Vars 是静态,停 Play / 重新编译会自动重置,不影响你的开发)
using System.Collections;
using System.Reflection;
using UnityEngine;
using UnityEngine.UI;

public class L3IntegrationTest : MonoBehaviour
{
    void Start() { StartCoroutine(Run()); }

    IEnumerator Run()
    {
        // ===== 场景桩(Unity 原版代码全程不判空,必须建全,否则 NPE 打断消除链)=====
        new GameObject("ExplosionSound").AddComponent<AudioSource>();        // Start: Find("ExplosionSound")
        var st = new GameObject("ScoreText"); st.AddComponent<Text>();        // Move: Find("ScoreText").GetComponent<Text>()
        var gm = new GameObject("GameManager");                              // OnMouseDown: Find("GameManager")
        gm.AddComponent<ArrangeColumns>();
        gm.AddComponent<Score>();
        gm.AddComponent<AvailableMoves>();
        gm.AddComponent<AddNewTiles>();
        var bc = new GameObject("bottomCollider"); bc.transform.position = new Vector3(0, -1, 0);
        bc.AddComponent<BoxCollider2D>().size = new Vector2(50, 1);           // 横贯全场地板

        // ===== 5×5 棋盘:(0,2)(1,2)(2,2) 同色(颜色0),其余颜色1 =====
        const int W = 5, H = 5;
        var tiles = new GameObject[W, H];
        for (int x = 0; x < W; x++)
            for (int y = 0; y < H; y++)
            {
                var t = new GameObject("tile_" + x + "_" + y);
                t.tag = "tile";
                t.transform.position = new Vector3(x, y, 0);
                t.AddComponent<SpriteRenderer>();                            // TileColor.Start:23 要 GetComponent<SpriteRenderer>().color
                t.AddComponent<BoxCollider2D>().size = new Vector2(1, 1);     // OverlapCircle 命中用
                t.AddComponent<TileColor>();
                t.AddComponent<NearbyTilesWithSameColor>();
                tiles[x, y] = t;
            }

        // 跑几帧:组件 Start 执行(TileColor 随机设色),物理注册碰撞体
        yield return null;
        yield return new WaitForFixedUpdate();
        yield return null;

        // 覆盖成确定颜色布局(消除 TileColor.Start 的随机)
        for (int x = 0; x < W; x++)
            for (int y = 0; y < H; y++)
                tiles[x, y].GetComponent<TileColor>().tileColor = (y == 2 && x <= 2) ? 0 : 1;
        Physics2D.SyncTransforms();

        // Vars 初值(对齐 Menus.StartTheGame 后游戏开始态)
        Vars.numberOfTiles = W * H; Vars.canDestoryTiles = true; Vars.restart = 0;
        Vars.combo = 0; Vars.score = 0; Vars.mode = 0; Vars.pause = 0;
        Debug.Log("[L3] 初始: numberOfTiles=" + Vars.numberOfTiles + " 颜色0块=[(0,2)(1,2)(2,2)]");

        // ===== 模拟点击 (1,2):OnMouseDown 是私有 Unity 消息,反射调 =====
        var target = tiles[1, 2].GetComponent<NearbyTilesWithSameColor>();
        var onMouseDown = typeof(NearbyTilesWithSameColor).GetMethod("OnMouseDown", BindingFlags.NonPublic | BindingFlags.Instance);
        onMouseDown.Invoke(target, null);

        // 让引擎处理 Destroy(帧末)+ OnDestroy 级联递归
        yield return null;
        yield return new WaitForFixedUpdate();
        yield return null;

        Debug.Log("[L3] 点击(1,2)后[同步]: combo=" + Vars.combo + " numberOfTiles=" + Vars.numberOfTiles +
                  " score=" + Vars.score + " canDestory=" + Vars.canDestoryTiles + "  (期望 combo=3 / tiles=22)");

        // ===== 等 Invoke("Move",0.25f) 触发计分 =====
        yield return new WaitForSeconds(0.4f);

        Debug.Log("[L3] Move后: combo=" + Vars.combo + " numberOfTiles=" + Vars.numberOfTiles +
                  " score=" + Vars.score + " canDestory=" + Vars.canDestoryTiles + "  (期望 score=9 / combo=0 / tiles=22)");
        Debug.Log("[L3] ====== 测试完成,把上面两行 [L3] 结果复制给我 ======");
    }
}
