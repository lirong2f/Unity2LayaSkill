// OracleL3Runner.cs — L3 集成测试入口(Editor)
// 调用: Unity.exe -batchmode -nographics -projectPath <副本> -executeMethod OracleProbeNS.OracleL3Runner.RunL3
//      (env ORACLE_L3=输出路径;不带 -quit,进 PlayMode 后由 OracleL3Probe 协程跑测试并 EditorApplication.Exit)
// 空场景即可:OracleL3Probe 程序化建全部对象(棋盘 + 桩),不依赖场景内容。
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace OracleProbeNS
{
    public static class OracleL3Runner
    {
        public static void RunL3()
        {
            // 新建空场景(不依赖项目场景,探针自建所有对象);进 PlayMode 触发协程
            EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            EditorApplication.EnterPlaymode();
        }
    }
}
