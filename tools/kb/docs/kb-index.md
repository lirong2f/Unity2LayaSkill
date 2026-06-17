# kb-index

**名称** 重建知识库总索引 `INDEX.md` 与机器可读镜像 `mappings.json`。

**用法** `node tools/kb/kb-index.mjs [--root <仓库根>]`

**说明** 人读写的文本条目是唯一真相源;本工具派生两份镜像:INDEX.md(一行一条,人快速查「有没有」)与 mappings.json(程序精确查表,compare 的坐标转换规则、复刻员的程序化查询都读它)。**两份镜像只读勿手改**,kb-update/kb-promote/kb-edit 成功后会自动调用本工具。

**输入** 无配置;读 `knowledge/mappings|decisions|_candidates` 全部条目。

**输出** 覆写 `knowledge/INDEX.md`、`knowledge/mappings.json`。

**退出码** `0` 成功;`1` 运行错误。

**确定性** 同库内容 → 同输出(条目按 类别+id 排序);写磁盘但只写两份派生文件,可随时重建。

**示例** `node tools/kb/kb-index.mjs`

**失败场景** 镜像与文本不一致 → 永远以文本为准,重跑本工具即修复。

**版本** 1.0.0 — 初版(2026-06-11)。
