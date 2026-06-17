# package

**名称** 构建可分发产物:`dist/<名>-<版本>/` 目录 + 压缩包 + 更新日志骨架(商品门的机械部分)。

**用法** `node tools/package/package.mjs --name <产品名> --version <x.y.z> [--include src,docs/api,examples,README.md,LICENSE]`

**说明** 复制 include 清单进版本目录,生成 MANIFEST.txt,维护 CHANGELOG.md(同版本不重复加段),压缩(Windows 用 Compress-Archive,其它平台 tar.gz)。**打包 ≠ 过商品门**:接口文档/示例/迁移指南/更新日志是否填实,人最后把关(§12 两道门别混)。

**输入** 命令行参数;include 相对仓库根。

**输出** `dist/<名>-<版本>/`、`dist/<名>-<版本>.zip`、`CHANGELOG.md` 新版本段。

**退出码** `0` 成功(个别 include 缺失只警告);`1` 缺参/版本号非法。

**确定性** 写 dist 与 CHANGELOG;重复执行覆盖同版本目录(幂等)。

**示例** `node tools/package/package.mjs --name laya-cloth --version 1.0.0`

**失败场景** include 缺项 → 警告并跳过(商品门自查清单会暴露);PowerShell 执行策略禁 Compress-Archive → 目录产物仍可用,手工压缩。

**版本** 1.0.0 — 初版(2026-06-11)。
