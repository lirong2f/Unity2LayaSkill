# code-scan

**名称** 解析 + 分类 C# 源码:抽取类型/基类/生命周期/协程/引用信号/公开接口/依赖边,给出代码类型分类建议(A~G)与移植用例卡骨架。

**用法** `node tools/code-scan/code-scan.mjs --src <C#源码目录> [--out reports/port-manifest.raw.json]`

**说明** 机械信号提取是确定性工具活;**最终归类由剖析员(surveyor)拍板**——尤其灰色地带(一个类既逻辑又渲染 → 拆分/标多类型 `E1+E2`)。解析用结构化正则(Roslyn 退化方案):先剥注释与字符串再匹配信号词典。分类规则优先级:editor→G,audio/input→F,physics→D,renderGpu+meshCpu→E1+E2,renderGpu→E2,meshCpu→E1,coroutine/frame→C,引擎组件→B,否则 A。

**输入** `--src` C# 源码目录(来自 porting-task.yaml 的 unity.src)。

**输出** `reports/port-manifest.raw.json`:`{types[], suggestedCards[]}`。`suggestedCards` 是移植用例卡骨架(含 codeTypeSuggestion / verifyLayers / lane 建议),`observeFields` 留空待剖析员按行为契约填。

**退出码** `0` 成功;`1` 目录不存在/无 .cs 文件。

**确定性** 纯只读 + 写一份报告;同源码同输出。

**示例** `node tools/code-scan/code-scan.mjs --src "D:/UnityProject/Assets/Plugins/Foo" --out reports/port-manifest.raw.json`

**失败场景**
- 同文件多个类型时,类型体切分是粗粒度的,信号可能串扰(前一个类的信号沾到后一个)→ 剖析员对多类型文件逐个复核;
- 正则解析不懂预处理指令(#if UNITY_EDITOR)→ editor 信号可能漏报,剖析员注意条件编译块;
- 局部函数/表达式体成员的公开接口抽取可能不全 → publicApi 仅作参考,行为契约以剖析员确认为准。

**版本** 1.0.0 — 初版(2026-06-11)。
