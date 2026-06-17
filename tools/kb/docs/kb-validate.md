# kb-validate

**名称** 知识库静态检查:结构约定合法性 / 断链 / 证据 / 重复 id / 历史留痕(技能开局与持续集成调用)。

**用法** `node tools/kb/kb-validate.mjs [--root <仓库根>] [--json]`

**说明** 检查项:必填字段(kind/status/source/category)、枚举合法性、api/feature 各自必填、**verified 必挂 verified_by 证据**、`[[链接]]` 与 links 断链、重复 id、缺「## 历史」段(警告)、guessed+inferred 最弱组合(警告)、候选缺 candidate_type(警告)。

**输入** 无配置;读 `knowledge/` 全部条目。

**输出** 违规/警告列表到标准输出;`--json` 输出 `{ok, errors, warns, total}`。

**退出码** `0` 无违规(警告不挡);`1` 有违规。

**确定性** 纯只读,无副作用。

**示例** `node tools/kb/kb-validate.mjs --json`

**失败场景** frontmatter YAML 写坏 → 条目解析不出 id 被跳过,表现为「总数变少」,人工对照 INDEX.md 排查。

**版本** 1.0.0 — 初版(2026-06-11)。
