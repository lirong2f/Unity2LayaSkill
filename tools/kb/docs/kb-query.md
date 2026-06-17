# kb-query

**名称** 检索知识库映射条目,返回状态/来源/置信与坑(复刻员起手必调)。

**用法** `node tools/kb/kb-query.mjs [--unity <Unity类型名>] [--feature <功能关键词>] [--category <类别>] [--id <条目id>] [--status guessed|verified|broken] [--weakest] [--root <仓库根>] [--json]`

**说明** 只读检索 `knowledge/mappings/ + decisions/` 下的条目;多个过滤条件取交集。`--weakest` 列出全部弱证据条目(source ∈ inferred/unity-analysis/laya-types 或 status=guessed),排错从这里查起。不做模糊语义检索,接口名是精确键。

**输入** 命令行参数;无配置文件。`--root` 默认当前工作目录(须含 `knowledge/`)。

**输出** 人读格式到标准输出;`--json` 输出条目数组(含 confidence 与 file 字段)。

**退出码** `0` 有命中;`2` 无命中(明确信号:库里没有,按取数纪律去读一手源码);`1` 运行错误。

**确定性** 纯只读,无副作用,同库同参数同输出。

**示例**
```
node tools/kb/kb-query.mjs --unity UnityEngine.Vector3
node tools/kb/kb-query.mjs --weakest --json
```

**失败场景** `knowledge/` 不存在 → 返回 0 条(退出码 2);条目 frontmatter 损坏 → 该条被跳过(用 kb-validate 查)。

**版本** 1.0.0 — 初版(2026-06-11)。
