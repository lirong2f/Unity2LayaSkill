# kb-update

**名称** 人手写补条目:新增 / 追加提示 / 标失效。**升「已验证」不在这里**(走 `kb-promote` 人工门);自动闭环写候选只许用 `kb-stage`。

**用法**
```
node tools/kb/kb-update.mjs --add --id <id> --kind api|feature --category <类别> --source <来源> \
     (--unity <U类型> --laya <L类型> | --unity_feature "<功能>" --laya_impl "<实现1>|<实现2>") [--note "说明"] [--links a,b]
node tools/kb/kb-update.mjs --append <id> --note "要追加的提示/坑"
node tools/kb/kb-update.mjs --mark-broken <id> --note "失效原因"
```

**说明** 新增条目一律 `status=guessed` 起步;追加提示写进「## 坑」段并记历史;标失效保留条目(负面知识资产,不删)。每次成功后自动重跑 `kb-index`。

**输入** 命令行参数。`--source` ∈ oracle-verified|unity-source|unity-analysis|laya-source|laya-types|inferred。

**输出** 修改 `knowledge/mappings/<类别>.md`;重建 INDEX.md 与 mappings.json。

**退出码** `0` 成功;`1` 参数缺失/条目已存在/不存在。

**确定性** 写磁盘(知识库文本);同参数重复执行第二次会因「已存在」报错(幂等保护)。时间戳仅入历史记录,不参与判定。

**示例**
```
node tools/kb/kb-update.mjs --add --id map-time-units --kind api --unity "Time.deltaTime(秒)" --laya "Laya.timer.delta(毫秒)" --category lifecycle --source laya-types --note "单位差 1000 倍"
node tools/kb/kb-update.mjs --append map-time-units --note "Laya.timer.delta 受 timeScale 影响"
```

**失败场景** 条目 body 内出现行首 `---` 会破坏多条目解析 → 约定正文不用 `---` 水平线(用 `***`);并发写同一文件无锁 → 单人/单智能体顺序使用。

**版本** 1.0.0 — 初版(2026-06-11)。
