# regress

**名称** 回归护栏:重跑全部已验证真值用例,确保任何改动没碰坏已对齐的东西(一次性验证 → 永久防线)。

**用法** `node tools/regress/regress.mjs [--root <仓库根>] [--only <模块>] [--recapture] [--json]`

**说明** 回归集结构约定:`oracles/<模块>/<用例>/` 下放 `oracle.json`(真值,带溯源头)+ `laya.json`(过验时的 Laya 端存档)+ `compare-config.json`(当时的尺子)+ 可选 `capture.json`(重采参数:`{probe, url|module}`)。两档:默认对**存档双端数据**重跑 compare(对比逻辑/容差/白名单变更的回归);`--recapture` 重新采 Laya 端再比(**移植代码变更后的真回归**,需 capture.json)。

**输入** `oracles/` 回归集;`--only` 限定单模块。

**输出** 逐用例裁决到标准输出 + `reports/regress-report.json`。

**退出码** `0` 全部通过(skip 不算败);`1` 有退步或回归集为空。

**确定性** 默认模式纯只读+一份报告;--recapture 会调 capture-laya(写临时 laya.recapture.json)。

**示例**
```
node tools/regress/regress.mjs                       # 改了 compare 配置/白名单后
node tools/regress/regress.mjs --recapture           # 改了移植代码后(任何改动重跑全套)
```

**失败场景** 退步了 → 按 §8 失败分类学先分类再修(结构错修采集、缺映射补知识库、噪声调白名单、真分叉改实现),别盲改代码;真值过期(上游升版/采集工具升级/确定性参数变)→ 看 oracle.json 溯源头,重采真值而不是改尺子。

**版本** 1.0.0 — 初版(2026-06-11)。
