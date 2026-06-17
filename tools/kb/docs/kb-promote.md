# kb-promote

**名称** 人工确认后,把候选从暂存区移入正式库(新增 / 合并进已有 / 否决留痕)。这是知识入库的**唯一人工门**。

**用法**
```
node tools/kb/kb-promote.mjs --id <候选id> [--as <正式id>] [--verify-evidence <真值运行标识>]   # 新增入库
node tools/kb/kb-promote.mjs --id <候选id> --merge-into <正式条目id> [--verify-evidence …]      # 合并进已有
node tools/kb/kb-promote.mjs --id <候选id> --reject --reason "<原因>"                           # 否决留痕
```

**说明** 入库时状态按证据定:带 `--verify-evidence`(或候选自带 evidence)→ `verified` 并写 verified_by;否则保持 `guessed`。否决不删记录,写入 `knowledge/decisions/rejected.md`(负面知识,避免自动闭环下次再提)。成功后自动重跑 kb-index。

**输入** 命令行参数;候选必须已在 `_candidates/`。

**输出** 正式库条目新增/修改;候选文件删除;否决时追加 decisions/rejected.md。

**退出码** `0` 成功;`1` 候选不存在/目标冲突/缺 --reason。

**确定性** 写磁盘;一条候选只能处理一次(处理后即从暂存区移除)。

**示例** `node tools/kb/kb-promote.mjs --id cand-quat-flip --as map-quaternion --verify-evidence "oracle-run-2026-06-11#FooController"`

**失败场景** `--as` 与已有 id 撞名 → 报错,改用 --merge-into;误否决 → 从 rejected.md 的存档段手工恢复。

**版本** 1.0.0 — 初版(2026-06-11)。
