# port-doctor

**名称** 开局环境自检 + 任务说明源材料校验:产出能力矩阵(env-report.json)与资料问题清单(validation-report.json),驱动「降级而非崩溃」与「打回补充循环」。

**用法** `node tools/port-doctor/port-doctor.mjs --task porting-task.yaml [--root <仓库根>]`

**说明** 两件事:① 检环境(Unity 编辑器/版本匹配/测试框架包、Laya 项目/引擎依赖/Node、dotnet、Git、磁盘);② 拿任务说明逐项对现实(路径在不在、源码读不读得到、声称的类找不找得到、场景/参考媒体存不存在)。**硬问题**(说有却没有)→ 打回人补,循环到 0 才放行;**软缺口**(如实声明没有)→ 降级放行,受影响卡标 `blocked` 挂起(不标 `human`)。注意:batchmode/许可证能力**不在此实测**(标 `untested`),阶段 1 小样本打通时第一次真跑见分晓。

**输入** `porting-task.yaml`(唯一前置输入,六类信息:移植什么/Unity 源材料/Laya 目标/范围/怎么验/算完成)。

**输出** `reports/env-report.json`(每项 ok|degraded|blocked + 降级方式/修复指引 + verdict)、`reports/validation-report.json`(`{ok, issues:[{field,problem,fix}]}`)。

**退出码** `0` 可开工(可能带降级);`2` 有硬问题(打回补充);`1` 运行错误。

**确定性** 只读环境与任务说明;写两份报告;能力矩阵每次开工重跑(环境会变)。

**示例** `node tools/port-doctor/port-doctor.mjs --task porting-task.yaml`

**失败场景** Unity 装在非 Hub 默认路径 → 在任务说明加 `unity.editorPath` 显式指定;target 写的是功能描述而非类名 → 类存在性检查自动跳过(只对纯类名列表生效)。

**版本** 1.0.0 — 初版(2026-06-11)。
