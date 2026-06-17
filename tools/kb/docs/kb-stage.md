# kb-stage

**名称** 把候选知识写入暂存区 `knowledge/_candidates/`。**自动闭环只许用它,绝不直接写正式库**(入正式库是人工门 `kb-promote` 的事)。

**用法**
```
node tools/kb/kb-stage.mjs --id cand-<名> --candidate_type new|append|broken|note --note "内容" \
     [--kind api|feature --unity … --laya … --category … --source …] [--target <正式条目id>] \
     [--oracle-matched true|false] [--tol-margin <数值>] [--confidence high|medium|low] [--evidence <真值运行标识>] [--by <谁>] [--force]
```

**说明** 候选四类:`new` 新映射、`append` 给已有条目补提示(--target 指向它)、`broken` 用错追溯(用了哪条→错在哪→怎么改)、`note` 人工解释/验证流程记录。**机器初判三件套**(--oracle-matched / --tol-margin / --confidence)让人扫一眼就能快判。记录始终做,收割可选 —— 不收割也不影响交付(§9)。

**输入** 命令行参数;`--note` 必填。

**输出** `knowledge/_candidates/<id>.md` 一个文件一条候选。

**退出码** `0` 成功;`1` 缺参/候选已存在(无 --force)。

**确定性** 写磁盘(仅暂存区);同 id 重复写需 --force,防覆盖。

**示例**
```
node tools/kb/kb-stage.mjs --id cand-quat-flip --candidate_type new --kind api --unity UnityEngine.Quaternion --laya Laya.Quaternion --category math --source oracle-verified --oracle-matched true --tol-margin 0.0008 --evidence "oracle-run-2026-06-11#FooController" --note "手性翻转:x,z 分量取负后逐帧对上"
node tools/kb/kb-stage.mjs --id cand-misuse-1 --candidate_type broken --target map-time-units --note "复刻 FooTimer 时直接用了秒,没乘1000;已修,建议条目里加粗这条坑"
```

**失败场景** 忘填机器初判 → 不报错但人工收割时难快判,gen-status 会显示「?」。

**版本** 1.0.0 — 初版(2026-06-11)。
