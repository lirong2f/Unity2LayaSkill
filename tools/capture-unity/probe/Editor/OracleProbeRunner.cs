// OracleProbeRunner.cs — 无界面批处理入口(Editor 部分)
// 注入隔离副本的 Assets/__OracleProbe/Editor/ 下
// 调用: Unity.exe -batchmode -nographics -projectPath <副本> -executeMethod OracleProbeNS.OracleProbeRunner.Run
//      (不带 -quit:进入 PlayMode 后由运行时探针采完自行 EditorApplication.Exit)
using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace OracleProbeNS
{
    public static class OracleProbeRunner
    {
        public static void Run()
        {
            var cfgPath = Environment.GetEnvironmentVariable("ORACLE_PROBE_CONFIG");
            if (string.IsNullOrEmpty(cfgPath) || !File.Exists(cfgPath))
            { Debug.LogError("[OracleProbeRunner] 缺环境变量 ORACLE_PROBE_CONFIG"); EditorApplication.Exit(2); return; }

            var cfg = JsonUtility.FromJson<ProbeConfig>(File.ReadAllText(cfgPath));
            if (!string.IsNullOrEmpty(cfg.scene))
            {
                var scenePath = cfg.scene.StartsWith("Assets/") ? cfg.scene : "Assets/" + cfg.scene;
                if (!File.Exists(scenePath)) { Debug.LogError("[OracleProbeRunner] 场景不存在: " + scenePath); EditorApplication.Exit(2); return; }
                EditorSceneManager.OpenScene(scenePath);
            }
            // 进入 PlayMode;运行时探针(RuntimeInitializeOnLoadMethod)接管采集并负责退出
            EditorApplication.EnterPlaymode();
        }
    }
}
