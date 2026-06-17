// OracleProbeRuntime.cs — 通用反射探针(运行时部分)
// 由 capture-unity 注入隔离副本的 Assets/__OracleProbe/ 下,跑完即随副本删除,绝不改源工程
// 配置经环境变量 ORACLE_PROBE_CONFIG 传入(避开 domain reload 清空静态域的问题)
// 零侵入:RuntimeInitializeOnLoadMethod 自动挂载,不改任何场景
using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using System.Text;
using UnityEngine;

namespace OracleProbeNS
{
    [Serializable]
    public class ProbeDeterminism { public float fixedDelta = 0.0166667f; public int seed = 12345; }

    [Serializable]
    public class ProbeInvoke { public string method; public string[] args; } // 采集前反射调用的入口(对应任务说明 verify.entry)

    [Serializable]
    public class ProbePreset { public string targetType; public string field; public string value; public string valueType; } // 采集前预设静态字段(L2 状态准备,如 Vars.currentMenu=-1)

    [Serializable]
    public class ProbeConfig
    {
        public string targetType;      // 如 "PluginNamespace.FooController"
        public string objectPath;      // 场景对象路径,如 "Root/Player/Foo"
        public string[] fields;        // 反射读取的字段路径(公开+私有),如 "velocity"、"targetMesh.vertices"
                                       // 支持 "static:" 前缀从静态类型出发,如 "static:Vars.numberOfTiles"、"static:UnityEngine.Camera.main.orthographicSize"
        public int frames = 120;
        public string tick = "Update"; // Update | FixedUpdate | LateUpdate
        public ProbeDeterminism determinism = new ProbeDeterminism();
        public string scene;           // 由 Editor 入口负责打开
        public string outPath;         // oracle.json 输出绝对路径
        public bool singleStep;        // 单步验证模式:每帧记录前重置确定性输入(混沌系统判据,§6)
        public ProbeInvoke invoke;     // 可选:第一帧采集前调用目标的方法(一次性初始化类模块需要显式触发入口)
        public ProbePreset[] presets;  // 可选:采集前预设静态字段(反射设,L2 状态准备)
        public string driveMethod;     // 可选:L2 主动驱动模式 —— 探针每帧反射调目标该方法(如 "Update"),
                                       // 并禁目标自动 Update,与 Laya 手动 step(dt) 对称;try-catch 容忍视觉注入 NPE,帧数可控
        public bool attachIfMissing;   // 兜底:场景组件绑定 missing(如 batchmode TypeDB 失联)时动态 AddComponent
                                       // 代价:场景序列化字段不注入(为默认值)—— 输出 meta 会响亮标注,结果置信降级
    }

    public class OracleProbe : MonoBehaviour
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Bootstrap()
        {
            var cfgPath = Environment.GetEnvironmentVariable("ORACLE_PROBE_CONFIG");
            if (string.IsNullOrEmpty(cfgPath) || !File.Exists(cfgPath)) return; // 未配置 → 探针不激活
            var go = new GameObject("__OracleProbe");
            DontDestroyOnLoad(go);
            // 坑:AddComponent 会同步执行 Awake,_cfg 必须在 Awake 跑之前就位 → 先失活再加组件赋值,再激活
            go.SetActive(false);
            var probe = go.AddComponent<OracleProbe>();
            probe._cfg = JsonUtility.FromJson<ProbeConfig>(File.ReadAllText(cfgPath));
            go.SetActive(true);
        }

        ProbeConfig _cfg;
        object _target;
        readonly StringBuilder _json = new StringBuilder();
        int _frame;
        float _time;
        bool _done;

        void Awake()
        {
            // 确定性三件套:固定物理步长 + 固定渲染帧步长 + 锁随机种子(§6 铁律③)
            Time.fixedDeltaTime = _cfg.determinism.fixedDelta;
            Time.captureDeltaTime = _cfg.determinism.fixedDelta; // 让 Update 也按固定步长推进
            UnityEngine.Random.InitState(_cfg.determinism.seed);
            ApplyPresets();
            _json.Append("[\n");
        }

        void ApplyPresets()
        {
            if (_cfg.presets == null) return;
            foreach (var p in _cfg.presets)
            {
                Type t = null;
                foreach (var asm in AppDomain.CurrentDomain.GetAssemblies()) { t = asm.GetType(p.targetType); if (t != null) break; }
                if (t == null) { Debug.LogWarning("[OracleProbe] preset 找不到类型: " + p.targetType); continue; }
                var f = t.GetField(p.field, BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Static);
                if (f == null) { Debug.LogWarning("[OracleProbe] preset 找不到静态字段: " + p.targetType + "." + p.field); continue; }
                object v = p.valueType == "int" ? (object)int.Parse(p.value)
                         : p.valueType == "float" ? (object)float.Parse(p.value)
                         : p.valueType == "bool" ? (object)bool.Parse(p.value)
                         : p.value;
                f.SetValue(null, v);
            }
        }

        int _resolveWait;
        const int ResolveRetryFrames = 120; // 目标可能延迟生成/激活,逐帧重试再 Fail

        object Resolve()
        {
            // 含未激活对象的查找:GameObject.Find 只搜激活对象,这里遍历场景(目标 inactive 是游戏常态)
            var go = GameObject.Find(_cfg.objectPath);
            if (go == null)
            {
                var scene = UnityEngine.SceneManagement.SceneManager.GetActiveScene();
                foreach (var root in scene.GetRootGameObjects())
                {
                    if (root.name == _cfg.objectPath) { go = root; break; }
                    var tr = root.transform.Find(_cfg.objectPath);
                    if (tr != null) { go = tr.gameObject; break; }
                }
            }
            if (go == null) return null;
            foreach (var asm in AppDomain.CurrentDomain.GetAssemblies()) // 跨程序集找类型(反射不受引用限制)
            {
                var t = asm.GetType(_cfg.targetType);
                if (t == null) continue;
                var c = go.GetComponent(t);
                if (c == null && _cfg.attachIfMissing)
                {
                    // 兜底路线:组件绑定 missing 但类型可用 → 动态挂载(场景序列化字段不注入,诚实标注)
                    c = go.AddComponent(t);
                    _attached = true;
                }
                return c;
            }
            return null;
        }
        bool _attached;
        string _invokeError;

        string Diagnose()
        {
            var sb = new StringBuilder();
            var scene = UnityEngine.SceneManagement.SceneManager.GetActiveScene();
            sb.Append("activeScene=").Append(scene.path).Append("\n");
            var go = GameObject.Find(_cfg.objectPath);
            sb.Append("GameObject.Find(").Append(_cfg.objectPath).Append(")=").Append(go == null ? "null" : "found").Append("\n");
            Type found = null;
            foreach (var asm in AppDomain.CurrentDomain.GetAssemblies())
            { var t = asm.GetType(_cfg.targetType); if (t != null) { found = t; sb.Append("type ").Append(_cfg.targetType).Append(" in ").Append(asm.GetName().Name).Append("\n"); break; } }
            if (found == null) sb.Append("type ").Append(_cfg.targetType).Append(" NOT FOUND in any assembly\n");
            if (go != null && found != null) sb.Append("GetComponent=").Append(go.GetComponent(found) == null ? "null(组件missing/类型不匹配)" : "ok").Append("\n");
            if (go != null)
            {
                sb.Append("components on ").Append(go.name).Append(": ");
                foreach (var c in go.GetComponents<Component>())
                    sb.Append(c == null ? "<missing>" : c.GetType().Name).Append(" | ");
                sb.Append("\n");
            }
            sb.Append("scene roots: ");
            foreach (var root in scene.GetRootGameObjects()) sb.Append(root.name).Append(root.activeSelf ? "" : "(inactive)").Append(" | ");
            return sb.ToString();
        }

        void Update()      { if (_cfg.tick == "Update") Capture(); }
        void FixedUpdate() { if (_cfg.tick == "FixedUpdate") Capture(); }
        void LateUpdate()  { if (_cfg.tick == "LateUpdate") Capture(); }

        bool _invoked;
        void InvokeEntry()
        {
            if (_invoked || _cfg.invoke == null || string.IsNullOrEmpty(_cfg.invoke.method)) { _invoked = true; return; }
            _invoked = true;
            var mi = _target.GetType().GetMethod(_cfg.invoke.method, BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance);
            if (mi == null) { Fail("invoke 方法不存在: " + _cfg.invoke.method); return; }
            var ps = mi.GetParameters();
            var argv = new object[ps.Length];
            for (int i = 0; i < ps.Length; i++)
            {
                var raw = (_cfg.invoke.args != null && i < _cfg.invoke.args.Length) ? _cfg.invoke.args[i] : "";
                var pt = ps[i].ParameterType;
                argv[i] = pt == typeof(int) ? (object)int.Parse(raw)
                        : pt == typeof(float) ? (object)float.Parse(raw)
                        : pt == typeof(bool) ? (object)bool.Parse(raw)
                        : raw;
            }
            try { mi.Invoke(_target, argv); }
            catch (Exception e)
            {
                // 动态挂载时场景注入字段为空,入口可能中途 NRE —— 不打断采集,但如实记录(NRE 之前的状态仍是有效观测)
                var inner = e.InnerException ?? e;
                _invokeError = inner.GetType().Name + ": " + inner.Message;
                Debug.LogWarning("[OracleProbe] invoke 异常(继续采集,已记录): " + _invokeError);
            }
        }

        // L2 主动驱动:首次禁目标自动 Update(改由探针逐帧手动调,与 Laya step 对称,帧数精确可控)
        bool _driveSetup;
        string _driveError;
        System.Reflection.MethodInfo _driveMethodInfo;
        void SetupDrive()
        {
            if (_driveSetup || string.IsNullOrEmpty(_cfg.driveMethod)) return;
            _driveSetup = true;
            var b = _target as Behaviour;
            if (b != null) b.enabled = false; // 引擎不再自动调其 Update/onUpdate,杜绝每帧未捕获 NPE 拖死 player loop
        }
        void DriveTarget()
        {
            if (string.IsNullOrEmpty(_cfg.driveMethod)) return;
            if (_driveMethodInfo == null)
            {
                _driveMethodInfo = _target.GetType().GetMethod(_cfg.driveMethod, BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance);
                if (_driveMethodInfo == null) { Fail("driveMethod 不存在: " + _cfg.driveMethod); return; }
            }
            try { _driveMethodInfo.Invoke(_target, null); }
            catch (Exception e)
            {
                // 容忍目标 Update 内的视觉注入 NPE(如 transitionImage 为 null)——观测字段在 NPE 前已更新,记录一次即可
                var inner = e.InnerException ?? e;
                if (_driveError == null) _driveError = inner.GetType().Name + ": " + inner.Message;
            }
        }

        void Capture()
        {
            if (_done) return;
            if (_target == null) // 帧循环内解析目标:容忍延迟生成/激活,重试预算用尽才 Fail(带完整诊断)
            {
                _target = Resolve();
                if (_target == null)
                {
                    if (++_resolveWait >= ResolveRetryFrames)
                        Fail("找不到目标 " + _cfg.targetType + " @ " + _cfg.objectPath + "(重试 " + ResolveRetryFrames + " 帧)\n" + Diagnose());
                    return;
                }
            }
            InvokeEntry(); // 第一帧采集前触发入口(场景此时已完成各自 Awake/Start)
            if (_done) return;
            SetupDrive();  // 首次:driveMethod 模式禁目标自动 Update,改探针主动驱动
            if (_done) return;
            if (_frame >= _cfg.frames) { Finish(); return; }
            DriveTarget(); // L2 主动驱动一帧(try-catch 容忍视觉 NPE),再采 Update 后状态;非 driveMethod 模式为 no-op
            _time += _cfg.determinism.fixedDelta;
            if (_frame > 0) _json.Append(",\n");
            _json.Append("{\"frame\":").Append(_frame)
                 .Append(",\"time\":").Append(_time.ToString("R"))
                 .Append(",\"fields\":{");
            for (int i = 0; i < _cfg.fields.Length; i++)
            {
                if (i > 0) _json.Append(",");
                _json.Append("\"").Append(_cfg.fields[i]).Append("\":");
                WriteValue(ReadPath(_target, _cfg.fields[i]));
            }
            _json.Append("}}");
            _frame++;
        }

        // 字段路径解析:逐段 字段(含私有) → 属性;"transform.localToWorldMatrix" 这类链式可解
        // "static:" 前缀从静态类型出发:逐段拼类型名直到命中,余下段先静态后实例链式读取
        static object ReadPath(object root, string pathExpr)
        {
            if (pathExpr.StartsWith("static:")) return ReadStaticPath(pathExpr.Substring(7));
            return ReadChain(root, pathExpr.Split('.'), 0);
        }

        static object ReadStaticPath(string expr)
        {
            var segs = expr.Split('.');
            // 逐段拼类型名:"Vars" / "UnityEngine.Camera" …,最长匹配优先
            for (int n = segs.Length - 1; n >= 1; n--)
            {
                var typeName = string.Join(".", segs, 0, n);
                Type t = null;
                foreach (var asm in AppDomain.CurrentDomain.GetAssemblies())
                { t = asm.GetType(typeName); if (t != null) break; }
                if (t == null) continue;
                // 第一个余段做静态成员,之后转实例链
                var f = t.GetField(segs[n], BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Static);
                var p = f == null ? t.GetProperty(segs[n], BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Static) : null;
                if (f == null && p == null) return "<no-static-member:" + segs[n] + ">";
                var cur = f != null ? f.GetValue(null) : p.GetValue(null, null);
                return ReadChain(cur, segs, n + 1);
            }
            return "<no-type:" + expr + ">";
        }

        static object ReadChain(object cur, string[] segs, int from)
        {
            for (int i = from; i < segs.Length; i++)
            {
                if (cur == null) return null;
                var t = cur.GetType();
                var f = t.GetField(segs[i], BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance);
                if (f != null) { cur = f.GetValue(cur); continue; }
                var p = t.GetProperty(segs[i], BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance);
                if (p != null) { cur = p.GetValue(cur, null); continue; }
                return "<no-member:" + segs[i] + ">";
            }
            return cur;
        }

        void WriteValue(object v)
        {
            if (v == null) { _json.Append("null"); return; }
            switch (v)
            {
                case bool b: _json.Append(b ? "true" : "false"); return;
                case int i: _json.Append(i); return;
                case float f: _json.Append(f.ToString("R")); return;
                case double d: _json.Append(d.ToString("R")); return;
                case string s: _json.Append("\"").Append(s.Replace("\"", "\\\"")).Append("\""); return;
                case Vector2 v2: _json.AppendFormat("[{0:R},{1:R}]", v2.x, v2.y); return;
                case Vector3 v3: _json.AppendFormat("[{0:R},{1:R},{2:R}]", v3.x, v3.y, v3.z); return;
                case Vector4 v4: _json.AppendFormat("[{0:R},{1:R},{2:R},{3:R}]", v4.x, v4.y, v4.z, v4.w); return;
                case Quaternion q: _json.AppendFormat("[{0:R},{1:R},{2:R},{3:R}]", q.x, q.y, q.z, q.w); return;
                case Matrix4x4 m: // 行主序导出(compare 的 matrix 规则按行主序)
                    _json.Append("[");
                    for (int r = 0; r < 4; r++) for (int c = 0; c < 4; c++)
                        _json.Append(m[r, c].ToString("R")).Append(r == 3 && c == 3 ? "" : ",");
                    _json.Append("]"); return;
                case IEnumerable e: // 顶点数组/法线数组 等(E1 几何数据)
                    _json.Append("[");
                    bool first = true;
                    foreach (var item in e) { if (!first) _json.Append(","); WriteValue(item); first = false; }
                    _json.Append("]"); return;
                default: _json.Append("\"").Append(v.ToString().Replace("\"", "\\\"")).Append("\""); return;
            }
        }

        void Finish()
        {
            _done = true;
            _json.Append("\n]");
            File.WriteAllText(_cfg.outPath, _json.ToString());
            // 探针自述(sidecar):动态挂载/入口异常等降级事实,由 capture-unity 并入溯源头
            File.WriteAllText(_cfg.outPath + ".probe-meta.json",
                "{\"attachedDynamically\":" + (_attached ? "true" : "false")
                + ",\"invokeError\":" + (_invokeError == null ? "null" : "\"" + _invokeError.Replace("\\", "/").Replace("\"", "'") + "\"")
                + ",\"driveError\":" + (_driveError == null ? "null" : "\"" + _driveError.Replace("\\", "/").Replace("\"", "'") + "\"") + "}");
            Exit(0);
        }
        void Fail(string msg)
        {
            _done = true;
            File.WriteAllText(_cfg.outPath + ".error", msg);
            Debug.LogError("[OracleProbe] " + msg);
            Exit(3);
        }
        static void Exit(int code)
        {
            // 编辑器 PlayMode 下需反射调 EditorApplication.Exit(运行时程序集不直接引用 UnityEditor)
            var ea = Type.GetType("UnityEditor.EditorApplication, UnityEditor");
            if (ea != null) ea.GetMethod("Exit", BindingFlags.Public | BindingFlags.Static).Invoke(null, new object[] { code });
            else Application.Quit(code);
        }
    }
}
