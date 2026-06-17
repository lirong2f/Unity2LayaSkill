# 暂存区(候选知识)

自动闭环与人工过程的**全程记录**落在这里(始终做);**入正式库是做完产品后人自行决定的可选收割**(kb-promote,不卡交付)。

- 写入:只许经 `kb-stage`(检测员/复刻员/人),一个文件一条候选
- 候选四类:`new` 新映射 · `append` 给已有条目补提示 · `broken` 用错追溯 · `note` 人工解释/验证流程记录
- 每条候选带机器初判(对过真值? 容差余量? 置信度?),人扫一眼即可快判
- 收割:看 `reports/STATUS.md` 的候选清单 → `kb-promote --id <候选> [--as|--merge-into|--reject --reason]`
- 否决不删:`--reject` 自动留痕到 `knowledge/decisions/rejected.md`(负面知识,避免下次再提)
