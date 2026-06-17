# 真值回归集

每个**已验证**的真值永久留存于此,攒成回归护栏(一次性验证 → 永久防线,§11)。

目录约定(regress 按此遍历):
```
oracles/<模块>/<用例>/
├─ oracle.json          ← Unity 端真值(带溯源头 meta:工具版本/上游提交/确定性参数/引擎版本)
├─ laya.json            ← 过验时的 Laya 端存档
├─ compare-config.json  ← 当时的尺子(转换规则/容差/白名单)
└─ capture.json         ← 可选,重采参数 {probe, url|module}(regress --recapture 用)
```

规则:
- 没有溯源头的真值不可信 —— 上游升版/采集工具升级/确定性参数变,旧真值即失效,重采而不是改尺子
- 任何改动(移植代码/对比配置/白名单)→ `node tools/regress/regress.mjs` 重跑全套
