---
id: asset-material-lmat
kind: feature
unity_feature: Unity Material(shader + 贴图槽 + 颜色 + float + 渲染状态)
laya_impl: [Laya .lmat(magic LAYAMATERIAL:04)props 对象, 按 material.shader.name 精确全名查表(大小写敏感)决定 Laya 材质 type 与字段映射, 未命中查表则报警跳过(关自定义shader时)或转 HLSL→GLSL 自定义导出]
category: asset-material
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity 材质翻译成 Laya .lmat。**核心机制:按 shader 精确名查表**——用 material.shader.name(精确字符串、大小写敏感)查内置映射表,命中则按表把贴图槽/颜色/float/渲染状态逐项映射成 Laya 字段,表里的目标类型名即 .lmat 的 type(PBR/BlinnPhong/Unlit/Sky*)。
## 坑 / 边界
- 查表是**精确全名匹配**,不做模糊/前缀匹配——shader 名大小写或多一个空格就命中不了。
- 未命中且未开「自定义 shader 导出」→ 该材质被跳过(渲染丢失);开了则走启发式 HLSL→GLSL(见 asset-shader)。
## 示例
shader 名 "Standard" → type=PBR;"Universal Render Pipeline/Lit" → type=PBR;自写 "Custom/Foo" 不在表里 → 跳过或转自定义。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-material-standard-pbr
kind: feature
unity_feature: Unity Standard(Metallic 工作流)shader
laya_impl: [Laya PBR 材质(type=PBR), _MainTex→u_AlbedoTexture / _BumpMap→u_NormalTexture / _MetallicGlossMap→u_MetallicGlossTexture / _EmissionMap→u_EmissionTexture / _OcclusionMap→u_OcclusionTexture(+Detail/Parallax), _Metallic→u_Metallic / _Glossiness→u_Smoothness / _BumpScale→u_NormalScale]
category: asset-material
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity Standard(Metallic)是最完整的映射 → Laya PBR,贴图槽全套对应:反照率/法线/金属光泽/自发光/AO/细节/视差。数值参数:_Metallic→u_Metallic、_Glossiness→u_Smoothness、_BumpScale→u_NormalScale。有法线贴图时自动追加 defines NORMALTEXTURE + NEEDTBN。
## 坑 / 边界
- **Standard(Specular setup)工作流 → Laya 无对应**(映射表无此条目),会警告或转自定义 shader 导出。移植时把 Specular 工作流材质改成 Metallic 工作流再导。
- 有金属光泽贴图时 u_Smoothness 改从 _GlossMapScale 取值(Laya 字段名不变)。
## 示例
Unity Standard 材质(金属 0.5、光滑 0.7、带法线图)→ Laya PBR:u_Metallic=0.5、u_Smoothness=0.7、u_NormalTexture、defines 含 NEEDTBN。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-material-urp-hdrp
kind: feature
unity_feature: Unity URP(Lit / Simple Lit / Unlit)与 HDRP(Lit)shader
laya_impl: [URP Lit→PBR(_BaseMap/_BaseColor 主键;_Smoothness→u_Smoothness), URP Simple Lit→BlinnPhong(_SpecGlossMap→u_SpecularTexture;_SpecColor→u_MaterialSpecular), URP Unlit→Unlit, HDRP Lit→PBR(部分:_BaseColorMap/_NormalMap/_MaskMap/_EmissiveColorMap)]
category: asset-material
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
- URP/Lit → PBR(贴图主键改 _BaseMap/_BaseColor)。
- URP/Simple Lit → BlinnPhong(_SpecGlossMap→u_SpecularTexture、_SpecColor→u_MaterialSpecular)。
- URP/Unlit → Unlit。
- HDRP/Lit → PBR(部分):_BaseColorMap→u_AlbedoTexture、_NormalMap→u_NormalTexture、_MaskMap→u_MetallicGlossTexture、_EmissiveColorMap→u_EmissionTexture。
## 坑 / 边界
- **HDRP MaskMap 通道语义与 Laya 不一致**:HDRP MaskMap 打包 (R=Metallic G=Occlusion B=Detail A=Smoothness),而 Laya u_MetallicGlossTexture 期望 (RGB=Metallic A=Smoothness)+独立 Occlusion → 直接塞会错读通道;且 HDRP 路径丢了 Occlusion/Detail/视差槽。HDRP 材质移植后需手动校正通道。
## 示例
URP/Lit 材质 → Laya PBR;HDRP/Lit 的 MaskMap → u_MetallicGlossTexture(但 G/B 通道语义要手动核对)。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-material-legacy-mobile
kind: feature
unity_feature: Unity Legacy Shaders / Mobile 系(Diffuse · Bumped · Specular · VertexLit)
laya_impl: [Laya BlinnPhong 材质, _MainTex→u_DiffuseTexture / _BumpMap→u_NormalTexture / _Shininess→u_Shininess, Mobile/Unlit(Supports Lightmap)→Unlit]
category: asset-material
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity 旧版/移动端光照 shader(Legacy Shaders/*、Mobile/*)统一翻译成 Laya BlinnPhong:主纹理→u_DiffuseTexture、法线→u_NormalTexture、高光度→u_Shininess,按变体映射高光等。
## 坑 / 边界
- Mobile/Unlit(Supports Lightmap)走 Unlit 而非 BlinnPhong。
## 示例
Unity "Mobile/Bumped Specular" → Laya BlinnPhong:u_DiffuseTexture + u_NormalTexture + u_Shininess。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-material-skybox
kind: feature
unity_feature: Unity Skybox(6 Sided / Procedural / Panoramic / Cubemap)
laya_impl: [Skybox/6 Sided→SkyBox(6 面贴图打包成 .cubemap;cubemapSize 512 R8G8B8A8), Skybox/Procedural→SkyProcedural(_SkyTint→u_SkyTint / _GroundColor→u_GroundTint), Skybox/Panoramic→SkyPanoramic(_MainTex→u_Texture), Skybox/Cubemap(单图)→ 目前无有效对应]
category: asset-material
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
- Skybox/6 Sided → Laya SkyBox:6 面贴图(_FrontTex/_BackTex/_LeftTex/_RightTex/_UpTex/_DownTex)打包进一个 .cubemap(512、R8G8B8A8、含 mipmap),.lmat type=SkyBox 引用其 u_CubeTexture。
- Skybox/Procedural → SkyProcedural(天空色/地面色/太阳尺寸/大气厚度)。
- Skybox/Panoramic → SkyPanoramic(全景图 _MainTex→u_Texture)。
## 坑 / 边界
- **单张 Cubemap 天空盒(Skybox/Cubemap)目前无有效对应**(导出工具映射表键名大小写写错、命中不了,会被跳过)。移植时用 6 Sided 或 Panoramic 替代。
## 示例
Unity 6 面天空盒 → SkyBox.lmat + 一个 .cubemap;程序化天空 → SkyProcedural.lmat。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-material-renderstate
kind: api
unity: Unity 渲染状态(_Cull / _SrcBlend / _DstBlend / _ALPHATEST_ON / _Cutoff / renderQueue)
laya: Laya s_Cull / s_Blend / s_BlendSrc / s_BlendDst / alphaTest / alphaTestValue / renderQueue
category: asset-material
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
- _Cull → s_Cull(2=背面剔除;特效/高 renderQueue 启发式判双面=0)。
- 混合开关 → s_Blend(0=不透明 1=混合);混合因子 _SrcBlend/_DstBlend → s_BlendSrc/s_BlendDst(枚举映射见 [[asset-material-blend-factor]])。
- _ALPHATEST_ON → alphaTest;_Cutoff → alphaTestValue(默认 0.5)。
- renderQueue 直搬;RenderType/_Mode → materialRenderMode(Opaque=0/Cutout=1/AlphaBlend=2/Additive=3)。
## 坑 / 边界
- **ZWrite/ZTest(深度状态)只对粒子材质写入**(s_DepthTest/s_DepthWrite);普通 PBR/BlinnPhong 不写、走 Laya 默认深度——若 Unity 里特意调了普通材质的 ZWrite/ZTest,移植后需在 Laya 端手动补。
## 示例
透明粒子材质 → s_DepthTest=1(Less)、s_DepthWrite=false;不透明 PBR → 无这两字段。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-material-blend-factor
kind: api
unity: UnityEngine.Rendering.BlendMode 枚举
laya: Laya BlendFactor 枚举
category: asset-material
status: guessed
source: unity-source
---
## 对应表(Unity BlendMode → Laya BlendFactor)
| Unity 值 | 含义 | Laya 值 |
|---|---|---|
| 0 Zero | Zero | 0 |
| 1 One | One | 1 |
| 2 DstColor | SrcColor 侧… | 4 |
| 3 SrcColor | | 2 |
| 4 OneMinusDstColor | | 5 |
| 5 SrcAlpha | | 6 |
| **6 OneMinusSrcColor** | | **3** |
| 7 DstAlpha | | 8 |
| 8 OneMinusDstAlpha | | 9 |
| **10 OneMinusSrcAlpha** | | **7** |
两套枚举顺序不同,必须逐值映射,**不能直接当数字相等搬**。关键易错点:Unity 6(OneMinusSrcColor)→Laya 3、Unity 10(OneMinusSrcAlpha)→Laya 7。
## 坑 / 边界
- **这两个值极易写反成 6→7、10→3**(导出工具某版本就因此把 Fade/Transparent 半透材质渲染错:带色边、浑浊)。Additive(Dst=One)/Opaque 不受影响。移植手写混合映射时务必对照本表。
## 示例
Unity Fade 材质 _DstBlend=10(OneMinusSrcAlpha)→ Laya s_BlendDst=7(不是 3)。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-material-emission-hdr
kind: feature
unity_feature: Unity 自发光 _EmissionColor(HDR,分量可 >1)+ 强度
laya_impl: [Laya u_EmissionColor(rgba 压到 ≤0.749 Gamma 空间)+ u_EmissionIntensity(单独 float), 过曝时按最大分量反算强度 m/0.749、颜色压缩并转 Gamma]
category: asset-material
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity 的 HDR 自发光颜色(单值含颜色+亮度)拆成 Laya 的「颜色 + 强度」两个字段:取最大分量 m,未过曝(m≤1)则颜色原样、强度系数 0;过曝(m>1)则颜色每通道压到 ≤0.749 并转 Gamma 空间、强度=m/0.749。常量 0.7490196(=191/255)。
## 坑 / 边界
- 写出的 u_EmissionIntensity 是反算值,**不等于** Unity 检查器里的强度滑杆原值——移植后自发光亮度需目视校。
## 示例
Unity 发射 RGB(0,143,191)、强度 2 → Laya:u_EmissionColor(压缩青、Gamma)+ u_EmissionIntensity(反算)。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-material-cutout
kind: feature
unity_feature: Unity Cutout 渲染模式材质(_Mode=1,_Cutoff,alpha 裁剪)
laya_impl: [Laya 材质 alphaTest=true + alphaTestValue=_Cutoff, 普通材质路径会写;粒子材质路径目前漏写 → Cutout 粒子会渲染成不透明硬块]
category: asset-material
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity Cutout(alpha 裁剪)材质 → Laya 需写 alphaTest=true + alphaTestValue=_Cutoff,才能正确做透明镂空。
## 坑 / 边界
- **粒子材质若是 Cutout,目前不会被正确翻译**(导出工具的粒子路径漏写 alphaTest、且把 Cutout 当 AlphaBlend)→ Laya 里渲染成整块不透明方片。移植粒子时:把 Unity 该粒子材质的 Rendering Mode 由 Cutout 改 Fade,或在 Laya 端手动补 alphaTest。
## 示例
Unity Cutout 粒子(_Cutoff=0.034)→ 期望 Laya alphaTest=true/alphaTestValue=0.034,实际易丢失 → 改用 Fade 规避。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)
