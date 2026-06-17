# gen-status

**名称** 生成状态面板 `reports/STATUS.md`:进度/风险一眼看清,兼作知识入库决策界面(暂存候选可勾选清单)。

**用法** `node tools/gen-status/gen-status.mjs [--root <仓库根>] [--manifest reports/port-manifest.json]`

**说明** 汇总维度:环境能力矩阵、总卡数、lane 分布(auto·semi-auto·human·blocked·skip,尤其 blocked 缺料挂起数)、state 分布、代码类型覆盖、真值回归集规模、人工清单未决数、知识库三态计数、**暂存区候选知识(带机器初判:对过真值/容差余量/置信)**。

**输入** `reports/port-manifest.json`、`reports/env-report.json`、`reports/human-verify-queue.md`、`knowledge/`、`oracles/`(都可缺,缺则该栏显示提示)。

**输出** 覆写 `reports/STATUS.md`(生成物,勿手改)。

**退出码** `0` 成功;`1` 运行错误。

**确定性** 只读汇总 + 写一个文件;同输入同输出(生成时间戳除外)。

**示例** `node tools/gen-status/gen-status.mjs`

**失败场景** manifest 还没生成 → 面板照出,进度栏显示「无卡」;候选机器初判缺失 → 显示「?」(提示 kb-stage 时把 --oracle-matched 等填全)。

**版本** 1.0.0 — 初版(2026-06-11)。
