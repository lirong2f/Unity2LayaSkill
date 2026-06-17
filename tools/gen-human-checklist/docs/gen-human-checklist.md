# gen-human-checklist

**名称** 自动生成结构化人工验证清单 `reports/human-verify-queue.md`:每条带复现步骤、期望、判据、签收槽。

**用法** `node tools/gen-human-checklist/gen-human-checklist.mjs [--root <仓库根>] [--manifest reports/port-manifest.json]`

**说明** 只收 `lane ∈ {human, semi-auto}` 的卡 —— **`blocked` 不进清单**(它在资料问题清单等补料,别让「做不了」占人工名额),`skip` 排除(§10)。卡上可选字段丰富清单内容:`humanTitle/humanReason/reproSteps/expected/criteria[]/refMedia/semiAutoAid`,缺省给占位提示。重新生成时,**已签收(`## [x]`)的条目按模块名原样保留**,不丢人工劳动。

**输入** `reports/port-manifest.json`(移植用例卡)。

**输出** `reports/human-verify-queue.md`;人工在文件里打勾、填验收人/日期/结论;全绿 = 人工层通过(质量门之一)。

**退出码** `0` 成功;`1` 找不到 manifest。

**确定性** 读 manifest + 旧清单,写一个文件;同输入同输出。

**示例** `node tools/gen-human-checklist/gen-human-checklist.mjs`

**失败场景** 卡上没填 reproSteps/expected → 条目带「(剖析员/人补…)」占位,签收前必须补全;模块改名 → 旧签收按 id 对不上而丢失,改名前先存档清单。

**版本** 1.0.0 — 初版(2026-06-11)。
