# capture-unity

**名称** Unity 端逐帧真值采集:通用反射探针 + 无界面批处理编排,零侵入、可还原、确定性,导出带溯源头的 `oracle.json`。

**用法** `node tools/capture-unity/capture-unity.mjs --probe probe-config.json --project <Unity工程> --editor <Unity.exe或版本目录> --out oracle.json [--keep-copy] [--timeout 900] [--copy-mode no-library|full]`

**说明** 三段式:① 反射探针(`probe/*.cs`)按配置读任意对象任意字段(公开+私有,链式路径如 `targetMesh.vertices`、`transform.localToWorldMatrix` —— E1 几何数据照采);② 编排:复制隔离副本 → 注入探针 → `-batchmode -nographics -executeMethod` 进 PlayMode 采集 → 拷出 → 删副本 → 源工程指纹还原校验;③ 输出契约与 capture-laya 完全同构。**前提:真实 Unity 工程 + 插件 C# 源码在场**;不在场时本工具跑不起来,Unity 侧真值退化为读分析文档(置信中,须标注,不当真值基准)。

**输入** `probe-config.json`:
```json
{
  "targetType": "PluginNamespace.FooController",
  "objectPath": "Root/Player/Foo",
  "fields": ["velocity", "_internalState", "targetMesh.vertices",
             "static:Vars.numberOfTiles", "static:UnityEngine.Camera.main.orthographicSize"],
  "frames": 120,
  "tick": "Update",
  "scene": "Examples/Foo.unity",
  "determinism": { "fixedDelta": 0.0166667, "seed": 12345 },
  "invoke": { "method": "Init", "args": ["20", "10"] }
}
```
- `fields` 支持 `static:` 前缀:从静态类型出发读静态字段/属性再链式实例读取(最长类型名匹配),覆盖「目标产物落在静态类/单例上」的场景;
- `invoke`(可选):第一帧采集前反射调用目标的方法(参数按签名转 int/float/bool/string)—— 一次性初始化类模块(入口靠 UI 触发的)必须用它显式触发,对应任务说明的 `verify.entry`。**注意双端对齐:Laya 侧 capture-entry 的 step() 首帧也要做同样的入口调用。**

**输出** `--out` 指定的 `oracle.json`:`{meta:{captureTool,upstreamCommit,determinism,unityVersion,capturedAt,…}, frames:[{frame,time,fields}]}`。没有溯源头的真值不可信(§6)。

**退出码** `0` 成功;`1` 参数/路径错、Unity 退出异常、超时、探针报错(`.error` 文件内容会打印)。

**确定性** 锁 `Time.fixedDeltaTime` + `Time.captureDeltaTime` + `Random.InitState(seed)`;副本隔离,跑完即删(`--keep-copy` 留作排查);源工程指纹前后比对,不一致响亮警告。

**示例**
```
node tools/capture-unity/capture-unity.mjs --probe reports/probe-FooController.json --project "D:/UnityProj" --editor "C:/Program Files/Unity/Hub/Editor/2021.3.30f1" --out oracles/FooController/base/oracle.json
```

**失败场景**
- ⚠ **环境前提(阶段1阻断点,先确认再谈"全链路可用"):** capture-unity 要求 Unity 能进入 batchmode PlayMode,前提有二 —— ① **许可证已激活/在线**:否则日志报 `Access token is unavailable`,batchmode 起不来;② **脚本已编译完成**:首次打开或改动后 Unity 要跑 `bee_backend` 全量编译(大工程数分钟),可能超过 `--timeout` 被判超时。**所以 capture-unity → capture-laya → compare 全链路并非任意环境开箱即用,以 Unity 环境就绪为前提;在无许可证/未预热的机器上,这是阶段1的硬阻断点。** 应对:先用 GUI 打开工程编译完(预热)再跑批处理;`--timeout` 首跑给 600~1200;`--keep-copy` 首跑后用副本复用跳过重导入;实在过不去则降级人值守(开编辑器人工跑探针场景),Unity 侧真值标降级、不当基准。
- `no-library` 副本首次跑要全量导入,大工程很慢 → 首跑加 `--keep-copy`,之后 `--reuse-copy <副本路径>` 跳过导入(探针文件每次重新注入);
- 工程内第三方插件在 Unity 退出后驻留子进程(实测:unity-ai-relay 的 bun 进程断连后驻留 180s 且日志目录指向副本)→ 锁住副本目录,清理自动重试 3 次,仍失败则保留路径请人手删;Windows 长路径残留(PackageCache `source~`)用 robocopy 镜像空目录法删;
- 探针时序(已修,勿回退):`AddComponent` 同步执行 `Awake`,配置必须在激活前注入 —— Bootstrap 用 SetActive(false)→AddComponent→赋值→SetActive(true) 模式;
- 字典/集合遍历顺序、多线程时序、系统时间依赖 → 探针锁不住,真值不稳定时按 §6 非确定性清单逐项排查;
- 混沌/迭代系统逐帧必飘 → probe-config 加 `"singleStep": true` 并换 compare 判据。

**版本**
- 1.1.0 — 探针新增 `invoke` 入口调用与 `static:` 字段前缀(2026-06-11,阶段1 打样 CreateTiles 暴露的通用需求)
- 1.0.0 — 初版(2026-06-11)
