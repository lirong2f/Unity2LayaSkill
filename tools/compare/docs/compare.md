# compare

**名称** 带容差的对比裁决:坐标归一 → 序列对齐 → 容差比对 → 白名单 → 结构化裁决(纯函数,永远脚本,绝不做服务)。

**用法** `node tools/compare/compare.mjs --unity oracle.json --laya laya.json --config compare-config.json [--out verdict.json]`

**说明** 判定前先把 Unity 数据按字段语义**确定性转换**到 Laya 参考系(转换公式来自知识库坐标系映射条目,如 [[map-coordinate-system]] / [[map-units-ppu]]),转换后判定规则不变。三层别混:**转换(必做)≠ 容差(噪声)≠ 白名单(残差)**;红线:绝不为让测试通过而反向凑转换参数。空间语义字段(position/rotation/matrix/vertices…)未配规则 → 直接裁决「缺映射」,不带病比对。

**输入**
- 两端帧文件:`[{frame,time,fields:{…}}]` 或 `{meta,frames:[…]}`(双端结构必须一致)
- `compare-config.json`:
```json
{
  "epsilon": 1e-4,            // 全局容差(字段可覆盖)
  "noiseBand": 1e-3,          // ≤此值的超差裁决为 noise(建议白名单,人确认)
  "frameAlign": { "maxShift": 2 },
  "whitelist": [ { "field": "phase", "maxAbsErr": 0.01, "reason": "单双精度固有偏差,2026-06-11 人工确认" } ],
  "fields": {
    "phase":    { "type": "scalar" },
    "position": { "type": "point",  "ppu": 100, "flipY": true },
    "velocity": { "type": "vector", "ppu": 100, "flipY": true },
    "rotation": { "type": "angle",  "negate": true },
    "rotationQ":{ "type": "quaternion", "flip": "x,z" },
    "transform.localToWorldMatrix": { "type": "matrix", "basis": "unity2laya", "ppu": 100, "flipY": true },
    "targetMesh.vertices": { "type": "point", "ppu": 100, "flipY": true, "stride": 3 }
  }
}
```

**输出** 结构化裁决 JSON(标准输出,`--out` 同步写文件):`verdict` + `firstDivergence{frame,field,unityRaw,unityNormalized,laya,absErr,transform}` + 统计。差异值一律是**转换归一后**的值。

**退出码** `0` pass(通过) / `2` noise(噪声,建议白名单) / `3` missing_mapping(缺映射,先补知识库) / `4` divergence(真分叉,反哺复刻员) / `5` structural_error(结构错,先修采集) / `1` 参数错误。

**确定性** 纯函数:同输入同配置 → 同裁决;只在 `--out` 时写一个文件,无其它副作用。字符串字段按 charCode 数组逐字符精确比对(scalar 规则,长度不一致裁决 shape 结构错);字符串数组内含字符串元素不支持(展平为 NaN,会判不匹配)——把文本拆成独立字段。

**版本**
- 1.1.0 — 字符串字段 charCode 精确比对(2026-06-12);序列对齐改不匹配率评分防退化解
- 1.0.0 — 初版(2026-06-11)

**示例**
```
node tools/compare/compare.mjs --unity oracles/FooController/base/oracle.json --laya reports/laya.json --config oracles/FooController/base/compare-config.json --out reports/verdict.json
```

**失败场景**
- 混沌/迭代系统(布料、物理求解)长序列必然超差 → **不是本工具的错**,按 §6 换判据:单步验证(judge=single-step,每帧重置输入态)/ 短时窗 / 统计量,在采集层解决;
- 矩阵布局假定行主序 4x4,列主序数据须在采集端转好;
- 序列对齐只支持 Laya 滞后(shift ≥ 0),Laya 超前时交换 --unity/--laya 两参并在记录中注明。

