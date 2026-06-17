# kb-edit

**名称** 修改某条已有知识(条目错了/要补充时直接改)。改完自动记历史;实质性修改使 verified 状态**回落 guessed,需重新走验证**。

**用法**
```
node tools/kb/kb-edit.mjs --id <条目id> --set "key=value;key2=value2" --note "为什么改"
node tools/kb/kb-edit.mjs --id <条目id> --section 坑 --append-line "新发现" --note "为什么改"
```

**说明** `--set` 改 frontmatter 字段(分号分隔多组;source/status 受枚举校验);`--append-line` 往指定正文段追加一行(默认「坑」段)。`--note` 必填 —— 修改原因必须入历史(这是用错追溯链的一环)。`--keep-status` 可保住 verified(仅限改措辞等非实质修改,慎用)。

**输入** 命令行参数。

**输出** 就地修改条目文件;自动重跑 kb-index。

**退出码** `0` 成功;`1` 条目不存在/缺 --note/非法枚举。

**确定性** 写磁盘;历史段追加式,不丢旧记录。

**示例** `node tools/kb/kb-edit.mjs --id map-vector3 --set "source=laya-source" --note "已对照 LayaAir 引擎源码确认实现"`

**失败场景** verified 条目被改后忘了重新验证 → kb-validate 不报错(状态已是 guessed),靠 STATUS.md 的 guessed 计数提醒;改错字段名 → frontmatter 多出未知字段,kb-validate 不查未知字段,人工复核。

**版本** 1.0.0 — 初版(2026-06-11)。
