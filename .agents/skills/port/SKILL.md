---
name: port
description: Use when a user wants to port a Unity (C#) plugin/module to LayaAir (TypeScript) behavior-for-behavior, or to continue or review an existing Unity→LayaAir porting task.
---

# /port — Unity → LayaAir 移植总指挥

你是这套移植体系的**唯一总指挥**。固定分层:**技能(你)→ 智能体(surveyor/porting/detection/productizer)→ 命令行工具 + 知识库**。凡确定性机械步骤一律调 `tools/` 下带文档的工具(用法见各工具 `docs/*.md`);智能体只干「判读/决策/纠错」;**不要技能套技能、不要智能体再派智能体**。

人机分工总则:**人负责「定义对错」和「最终拍板」,机器在中间高速复刻自验。**

## 开局:判断当前进度,从断点续跑

先看 `reports/` 现状决定从哪个阶段进入(本流程可反复进入,不从头重跑):
- 无 `porting-task.yaml` → 阶段0 起步
- 有任务说明无 `env-report.json` → 跑阶段0 自检
- 有 `port-manifest.json` → 看各卡 `state`,直接进阶段4/6 续推
- 用户只是问进度 → `node tools/gen-status/gen-status.mjs` 后读 `reports/STATUS.md` 汇报

## 阶段0 · 立项前置(人+机)

1. **任务说明**:让用户填 `porting-task.yaml`(模板在仓库根,六类信息:移植什么/Unity 源材料/Laya 目标/范围/怎么验/算完成)。它是**唯一前置输入**,之后不在中途反复追问;用户口头给的信息替他填进文件。
2. **自检 + 源材料校验**:`node tools/port-doctor/port-doctor.mjs --task porting-task.yaml`
   - 退出码 2 = 有**硬问题**(说有却没有)→ 把 `reports/validation-report.json` 的问题清单逐条报给用户,等补充后重跑,**循环到硬问题=0 才进下一步**
   - **软缺口**(如实声明没有,如无 Unity 源码)→ 不挡路,但明确告知降级后果:相关真值置信降为「unity-analysis(中)」,受影响卡将标 `blocked` 挂起等补料(**不是 human**)
3. 向用户复述:能力矩阵结论(什么能自动/什么降级/什么阻断)+ 本次范围 + 完成判据。

## 阶段1 · 小样本打通(人+机)— 跑不通就先解卡点,别急着拆任务

挑**一个代表性模块**(带状态/帧行为的),手动跑通一整圈:
`capture-unity → capture-laya → compare`(工具用法见各自 docs)。
目的:验证工具链/确定性/判据可行。任何一环卡住(许可证、Laya 运行时起不来、真值不稳定)→ 先解卡点并把解法 `kb-stage` 记录,**通了才进规模化**。Laya 侧此时把 `tools/capture-laya/harness/capture-harness.ts` 集成进 Laya 项目(集成步骤见该文件头注释),并把「Laya 命令行驱动采集」定为唯一默认方式(裸 Node 仅临时退路且降级标注)。

## 阶段2 · 剖析拆任务(机)

派 **surveyor** 智能体(Agent 工具,subagent_type=surveyor):跑 code-scan、拍板分类、拆灰色地带、定 observeFields/judge/lane、拓扑排序,产出 `reports/port-manifest.json`。

## 阶段3 · 人确认卡(人)— 不可跳过

把卡列给用户逐项确认:**范围、lane(auto/semi-auto/human/blocked/skip)、跳过项、每层验收判据与可接受差异白名单**。用户的修改写回 manifest。没有这一步,后面机器跑得越快错得越远。

## 阶段4 · 自动复刻闭环(机)— 体系的引擎

对每张 `lane=auto|semi-auto` 且 `state=queued` 的卡,按**拓扑序**(dependsOn 先行)执行回环:

```
porting(按卡复刻) → detection(按卡逐层验证) → 裁决:
  pass        → 真值入回归集 + 候选 kb-stage + 卡 state=passed
  divergence  → 差异(帧+字段+根因初判)反哺 porting 重试(同一张卡,带上下文)
  其余裁决     → 按失败升级规则路由(见下),修对应层后重验
连续 3 次 divergence → state=escalated,停自动重试,记 broken 候选,转人工
```

**失败升级规则(先分类再修,绝不盲改代码)**:structural_error→修采集 · missing_mapping→补知识库 · noise→白名单候选(人确认)· divergence→改实现 · 连续失败→升级人工。详见 `.codex/agents/detection.toml` 与蓝图 §8。

并行:模块多(>5 张独立卡)且用户明确同意多智能体编排时,可用 Workflow 按拓扑分层并行派 porting/detection;否则逐卡串行即可。**派出的每个智能体只拿一张卡。**

`blocked` 卡不进闭环 —— 挂起,在面板响亮显示,等补料后人工转 lane。

## 阶段5 · 自动回归 + 面板(机)

每完成一批卡:`node tools/regress/regress.mjs`(别退步)+ `node tools/gen-status/gen-status.mjs`(刷新面板)。回归退步 → 按失败分类学处理,优先排查最近改动与弱证据条目(`kb-query --weakest`)。

## 阶段6 · 人工清单逐条验收(人)

`node tools/gen-human-checklist/gen-human-checklist.mjs` 生成 `reports/human-verify-queue.md`(只含 human/semi-auto 卡)。把清单交给用户逐条签收;签收中用户的手工解法/解释,替他 `kb-stage --candidate_type note` 记录(始终记录)。

**质量门 = 自动卡全 passed + 人工清单全绿。** 没过质量门不得进阶段7。

## 阶段7 · 产品化交付(人+机)

派 **productizer** 智能体:gen-api-docs / 示例工程 / 迁移指南(四象限)/ package。完成后向用户过**商品门**自查表(文档/示例/打包/版本/更新日志)。

## 阶段8 · 知识库收割(人,可选)— 不做也能交付

提示用户(不强推):`reports/STATUS.md` 的候选清单可挑选 `kb-promote` 入库(新增/合并/否决留痕),为下个项目摊销探索成本。用户不做,流程照样收尾。

## 全程铁律(随时生效)

1. **取数纪律**:任何映射结论先 `kb-query`;库里没有读一手源码;读不到**显式标 inferred 并报告**,绝不静默猜。
2. **记录始终做**:学到的/用错的/人工解释,全程 `kb-stage` 进暂存;**自动闭环绝不直接写正式库**(入库=kb-promote 人工门)。
3. **lane ≠ 验证结果**:`blocked`(做不了,等补料)绝不混成 `human`(能做,人来验)。
4. **对比永远带容差**,转换公式从知识库取并要证据,**绝不为过测试反向凑参数**。
5. 真值必带溯源头;上游/工具/参数一变,重采而不是改尺子。
6. 每块移植代码标 `// ported from <文件>:<行> @upstream <commit>`。
7. 工具行为有疑问先读它的 `docs/<工具名>.md`(契约即真相),新增工具必须按同一文档模板补文档。
