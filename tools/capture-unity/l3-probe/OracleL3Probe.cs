// OracleL3Probe.cs — L3 集成测试探针(Unity 侧,他证真值采集)
// 在真实 Unity 引擎里程序化重建与 Laya L3 测试完全相同的棋盘 + 场景桩,跑真实消除主链
// (OnMouseDown→物理查邻→Destroy→OnDestroy 级联→Move 计分),采 combo/score/numberOfTiles 作为真值。
// 由 OracleL3Runner.RunL3 进 PlayMode 后,经 RuntimeInitialize 自启动(env ORACLE_L3=输出路径)。
//
// 关键:Unity 原版全程不判空,所以必须把 ExplosionSound/ScoreText/GameManager/bottomCollider 桩建全,
// 否则 NPE 打断消除链(尤其 Move 的 ScoreText NPE 会跳过 combo 清零)。物理 OverlapCircle 需碰撞体注册。
using System;
using System.Collections;
using System.IO;
using System.Reflection;
using System.Text;
using UnityEngine;
using UnityEngine.UI;

namespace OracleProbeNS
{
    public class OracleL3Probe : MonoBehaviour
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Boot()
        {
            if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable("ORACLE_L3"))) return; // 仅 L3 模式激活
            var go = new GameObject("__L3Probe");
            DontDestroyOnLoad(go);
            go.AddComponent<OracleL3Probe>();
        }

        string _outPath;
        readonly StringBuilder _log = new StringBuilder();

        void Start()
        {
            _outPath = Environment.GetEnvironmentVariable("ORACLE_L3");
            StartCoroutine(Run());
        }

        static Type FindType(string name)
        {
            foreach (var a in AppDomain.CurrentDomain.GetAssemblies()) { var t = a.GetType(name); if (t != null) return t; }
            return null;
        }
        static FieldInfo SF(string type, string field)
        {
            return FindType(type).GetField(field, BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Static);
        }
        static int VarI(string f) { return (int)SF("Vars", f).GetValue(null); }
        static void SetVarI(string f, int v) { SF("Vars", f).SetValue(null, v); }

        IEnumerator Run()
        {
            // ===== 1. 场景桩(Unity 原版不判空,必须建全)=====
            new GameObject("ExplosionSound").AddComponent<AudioSource>();      // Start: Find("ExplosionSound").GetComponent<AudioSource>
            var stGo = new GameObject("ScoreText"); stGo.AddComponent<Text>();  // Move: Find("ScoreText").GetComponent<Text>().text
            var gm = new GameObject("GameManager");                             // OnMouseDown: Find("GameManager").GetComponent<...>
            gm.AddComponent(FindType("ArrangeColumns"));
            gm.AddComponent(FindType("Score"));
            gm.AddComponent(FindType("AvailableMoves"));
            gm.AddComponent(FindType("AddNewTiles"));
            var bc = new GameObject("bottomCollider"); bc.transform.position = new Vector3(0, -1, 0);
            var bcCol = bc.AddComponent<BoxCollider2D>(); bcCol.size = new Vector2(50, 1); // 横贯全场地板

            // ===== 2. 建棋盘:5×5,(0,2)(1,2)(2,2)同色(颜色0),其余颜色1 =====
            const int W = 5, H = 5;
            var tileColorType = FindType("TileColor");
            var ntscType = FindType("NearbyTilesWithSameColor");
            var tileColorField = tileColorType.GetField("tileColor", BindingFlags.Public | BindingFlags.Instance);
            var tileGos = new GameObject[W, H];
            for (int x = 0; x < W; x++)
                for (int y = 0; y < H; y++)
                {
                    var t = new GameObject("tile_" + x + "_" + y);
                    t.tag = "tile";
                    t.transform.position = new Vector3(x, y, 0);
                    t.AddComponent<SpriteRenderer>();  // TileColor.Start:23 要 GetComponent<SpriteRenderer>().color(原版 tile prefab 自带)
                    var col = t.AddComponent<BoxCollider2D>(); col.size = new Vector2(1, 1); // OverlapCircle 命中用
                    t.AddComponent(tileColorType);     // TileColor.Start 会随机设色,稍后覆盖
                    t.AddComponent(ntscType);          // NearbyTilesWithSameColor
                    tileGos[x, y] = t;
                }

            // 让引擎跑几帧:组件 Awake/Start 执行(TileColor 随机设色),物理注册碰撞体
            yield return null;
            yield return new WaitForFixedUpdate();
            yield return null;

            // ===== 3. 覆盖成确定颜色布局(消除 TileColor.Start 的随机)=====
            for (int x = 0; x < W; x++)
                for (int y = 0; y < H; y++)
                {
                    int c = (y == 2 && x <= 2) ? 0 : 1;
                    tileColorField.SetValue(tileGos[x, y].GetComponent(tileColorType), c);
                }
            Physics2D.SyncTransforms();

            // ===== 4. Vars 初值(对齐 Menus.StartTheGame 后游戏开始态)=====
            SetVarI("numberOfTiles", W * H);
            SF("Vars", "canDestoryTiles").SetValue(null, true);  // canDestoryTiles 是 bool 字段
            SetVarI("restart", 0); SetVarI("combo", 0); SetVarI("score", 0); SetVarI("mode", 0); SetVarI("pause", 0);
            _log.Append("初始 numberOfTiles=").Append(VarI("numberOfTiles")).Append("\n");

            // ===== 5. 模拟点击 (1,2):反射调 OnMouseDown(私有 Unity 消息)=====
            var target = tileGos[1, 2].GetComponent(ntscType);
            var onMouseDown = ntscType.GetMethod("OnMouseDown", BindingFlags.NonPublic | BindingFlags.Instance);
            onMouseDown.Invoke(target, null);

            // 让引擎处理 Destroy(帧末)+ OnDestroy 级联递归泛洪完成。
            // 关键:只等到泛洪完成(combo/numberOfTiles 稳定),在 Invoke("Move",0.25f) 的物理下落死循环
            // 触发【之前】就采集 + Exit —— Unity 原版 Move 的 while 下落无 guard,batchmode 物理查询不可靠会死循环。
            // 采若干 FixedUpdate(0.02s/帧),最多到 ~0.2s(< 0.25s Move),combo 连续两次不变即认定泛洪完成。
            int combo = 0, tiles = 0, stable = 0;
            for (int i = 0; i < 9; i++)   // 9×0.02 = 0.18s < 0.25s(Move/MoveCol 延迟)
            {
                yield return new WaitForFixedUpdate();
                int c = VarI("combo");
                if (c == combo && i > 1) { stable++; if (stable >= 2) break; } else stable = 0;
                combo = c; tiles = VarI("numberOfTiles");
            }
            bool canDestory = (bool)SF("Vars", "canDestoryTiles").GetValue(null);
            _log.Append("点击后[消除联动稳态] combo=").Append(combo).Append(" numberOfTiles=").Append(tiles)
                .Append(" canDestory=").Append(canDestory).Append("(score 不在此采:它在 Move 的物理死循环里,靠 L1 scoreDelta 他证)\n");

            // ===== 6. 输出 JSON 真值(只采消除联动核心,避开 Move 死循环)=====
            var json = new StringBuilder();
            json.Append("{\"card\":\"NearbyTilesWithSameColor-core\",\"layer\":\"L3-unity-oracle\",")
                .Append("\"afterClick\":{\"combo\":").Append(combo).Append(",\"numberOfTiles\":").Append(tiles)
                .Append(",\"canDestoryTiles\":").Append(canDestory ? "true" : "false").Append("},")
                .Append("\"note\":\"score 不采(在 Move 物理死循环里),靠 L1 scoreDelta(combo) 他证\",")
                .Append("\"log\":\"").Append(_log.ToString().Replace("\n", " | ").Replace("\"", "'")).Append("\"}");
            File.WriteAllText(_outPath, json.ToString());
            Exit(0);
        }

        void Exit(int code)
        {
            var ea = Type.GetType("UnityEditor.EditorApplication, UnityEditor");
            if (ea != null) ea.GetMethod("Exit", BindingFlags.Public | BindingFlags.Static).Invoke(null, new object[] { code });
            else Application.Quit(code);
        }

        void Fail(string msg)
        {
            File.WriteAllText(_outPath + ".error", msg);
            Debug.LogError("[OracleL3] " + msg);
            Exit(3);
        }
    }
}
