# gen-api-docs

**名称** 从移植产物的公开接口签名 + 知识库映射条目自动生成接口参考 `docs/api/API.md`。

**用法** `node tools/gen-api-docs/gen-api-docs.mjs [--root <仓库根>] [--src src] [--out docs/api/API.md] [--manifest reports/port-manifest.json]`

**说明** 正则粗抽 TypeScript 导出类/函数与公开方法签名;每个类标注「移植自哪个 Unity 类型、代码类型、验证层」(来自移植用例卡),并列出其用到的知识库映射依据(可追溯)。机械生成是本工具的活;**示例工程/迁移指南的措辞由产品化员(轻量智能体)写**,按 教程/操作指南/参考/解释 四象限组织。

**输入** `src/`(移植出的 .ts)、`reports/port-manifest.json`、`knowledge/`。

**输出** `docs/api/API.md`(生成物,可重复生成)。

**退出码** `0` 成功;`1` 运行错误。

**确定性** 只读 + 写一个文件;同输入同输出。

**示例** `node tools/gen-api-docs/gen-api-docs.mjs`

**失败场景** 装饰器/复杂泛型签名抽取不全 → 生成后产品化员人工补;src 为空 → 输出占位文档。

**版本** 1.0.0 — 初版(2026-06-11)。
