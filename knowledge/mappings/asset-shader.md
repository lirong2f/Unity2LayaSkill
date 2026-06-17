---
id: asset-shader-hlsl-glsl
kind: feature
unity_feature: Unity 自定义 ShaderLab/CG/HLSL shader(未在内置映射表里的)
laya_impl: [Laya .shader + GLSL(启发式正则改写, 实验性, 默认关闭), 类型 float4→vec4/float4x4→mat4;函数 lerp→mix/frac→fract/ddx→dFdx/rsqrt→inversesqrt;约 150 条属性名映射(_MainTex→u_AlbedoTexture 等)]
category: asset-shader
status: guessed
source: unity-analysis
---
## 对应 / 怎么翻译(到什么程度)
没有内置映射的自定义 shader,工具用「一连串正则替换」把 HLSL 改写成 Laya 风格 GLSL——**不是真正的编译/语义分析**:类型名替换(float4→vec4)、数学函数替换(lerp→mix、frac→fract)、约 150 条属性名映射、纹理采样改写。可靠度递增:内置正则 < JSON 映射表 < 手工预转换模板。整体定位「实验性」,会打印预估转换率,<80% 提示需手动调整。
## 坑 / 边界
- 纯文本改写覆盖不全,常残留非法 GLSL(.rrrr 非法 swizzle、vec4/vec3 维度不匹配、texture 重载不匹配)→ Laya 端编译报错。
- 未知 HLSL 类型一律兜底成 vec4,容易引发维度错。
- 移植复杂/重要 shader 不要指望自动转,直接在 Laya 端手写或用预转换模板(见 [[asset-shader-template]])。
## 示例
自写 shader 里 _MainTex 自动改名 u_AlbedoTexture;lerp(a,b,t)→mix(a,b,t)。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-shader-boundary
kind: feature
unity_feature: Unity 多 Pass /
laya_impl: [Laya 无对应:只转首个 Pass 的 vert/frag 入口,
category: asset-shader
status: guessed
source: unity-analysis
---
## 对应 / 边界(不能翻译什么)
自定义 shader 转换的硬边界(超出即失真,需手动重写):
- **多 Pass**:只解析第一个 CGPROGRAM 块,后续 Pass 全丢(描边等多 Pass 效果丢失)。
- **#include**:不内联展开,只记列表 → 库函数/宏缺失留下未定义符号。
- **URP/HDRP 宏**(CBUFFER_START/TEXTURE2D/SAMPLER)、**multi_compile/shader_feature 变体**:不处理。
- **入口**:只认 vert/frag 命名;表面着色器 surf、URP 的 LitPassVertex 等抓不到。
- **#pragma surface 表面着色器**:完全盲区——surf 函数被当死代码塞进 VS/FS 却无人调用,FS 退化成普通贴图采样,效果静默丢失(不报错但全错)。
## 示例
Unity 表面着色器 "Custom/Shield"(#pragma surface)→ 转出 .shader 里 surf 是死代码、护盾效果丢失,只能改用预转换模板。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-shader-template
kind: feature
unity_feature: 对外观要求严格、自动转换不可靠的复杂 Unity shader
laya_impl: [Laya 手工预转换模板:在 Editor/Mappings/templat_Shaders/ 放手写好的同名 .shader, 命中模板则直接用、完全跳过启发式转译(最稳路径)]
category: asset-shader
status: guessed
source: unity-analysis
---
## 对应 / 怎么翻译(最稳用法)
自动 HLSL→GLSL 不可靠时,官方推荐路径:把人工转好的 Laya .shader 放进模板目录,转换时优先命中模板、直接采用,跳过不可靠的正则转译。这等于「用人工产物替换自动转换」。
## 坑 / 边界
- 代价是需要人工编写 Laya shader;但这是复杂 shader 移植唯一可靠的办法。
## 示例
放入 Mesh_Custom_Shield.shader 模板 → 导出 Custom_Shield 时直接采用,不跑正则转换。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)
