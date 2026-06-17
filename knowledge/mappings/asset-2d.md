---
id: asset-2d-sprite
kind: feature
unity_feature: Unity SpriteRenderer(整图精灵)
laya_impl: [Laya 节点保 Sprite3D + UI3D 组件, UI3D 指向一个 2D 预制 .lh(root 为带 Mesh2DRender 的 Sprite), Mesh2DRender 直引纹理;color=SpriteRenderer.color;size=精灵像素尺寸, 坐标补偿:无网格可翻 → 节点 localScale.x 取反]
category: asset-2d
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity SpriteRenderer(精灵占满整张贴图)翻译成 Laya「Sprite3D + UI3D 组件」,UI3D 引用一个 2D 预制 .lh(里面是带 Mesh2DRender 的 Sprite)。Mesh2DRender 直引纹理,sharedMaterial 用全局默认 2D 材质。坐标补偿:2D 精灵没有网格可翻,改在节点 localScale.x 取反(见 [[asset-coordinate-system]])。
## 坑 / 边界
- 2D 渲染材质恒为默认 baseRender2D 材质,自定义材质不生效(见 [[asset-2d-custom-material]])。
- 空精灵(运行时才赋图的)会被跳过并告警。
## 示例
单图血条精灵 → blood_sprite.lh(Mesh2DRender)+ 节点 UI3D。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-2d-atlas
kind: feature
unity_feature: Unity SpriteRenderer(spritesheet 子区域)
laya_impl: [Laya .atlas 图集 + fileconfig.json;.lh 里 Mesh2DRender 用子贴图引用 uuid@spriteName, 帧 rect 做 Y 翻转(Unity 左下原点→Laya 左上);场景与预制双层 _$preloads 预加载图集]
category: asset-2d
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity 一张 spritesheet 上的子精灵 → Laya .atlas 图集(同母图所有子精灵累加进同一 .atlas)。每帧记母图内像素 rect 并做 Y 翻转(flippedY = texH - rect.y - rect.h)。子贴图引用格式 uuid@spriteName。
## 坑 / 边界
- **建图集时把母图上所有子精灵都打进去(含场景没用到的)**——图集可能比预期大。
## 示例
9 子图的血条 spritesheet → blood.atlas 含全部 9 帧,即使场景只用了 1 帧。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-2d-custom-material
kind: feature
unity_feature: Unity 2D SpriteRenderer 挂自定义材质
laya_impl: [Laya 无有效对应:2D 精灵恒用默认 2D 材质, 自定义材质会生成一个孤立 .lmat 但从不被引用, 自定义外观丢失]
category: asset-2d
status: guessed
source: unity-analysis
---
## 对应 / 边界(不能翻译什么)
**Unity 2D 精灵的自定义材质 → Laya 无有效对应**:导出会生成一个 .lmat 但预制体始终用默认 2D 材质,自定义材质(溶解/描边等)的外观丢失,自定义材质仅参与决定 renderMode(透明/叠加)。
## 坑 / 边界
- 移植带特效材质的 2D 精灵,需在 Laya 端自己实现该 2D 材质/shader。
## 示例
给精灵挂溶解材质 → 导出后仍按默认材质渲染,溶解效果丢失。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-texture-format
kind: api
unity: UnityEngine.Texture2D(普通/法线/Sprite/HDR)+ TextureImporter 设置
laya: Laya .png(有 alpha)/ .jpg(无 alpha,质量固定 75)/ .hdr + .meta importer 配置
category: asset-2d
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
- 扩展名:hdr/exr 源→.hdr;否则有 alpha→.png、无 alpha→.jpg(质量固定 75)。
- 采样状态完整映射:wrap(Repeat→0/Clamp→1/Mirror→2,U/V 同值无独立)、filter(Point→0/Bilinear→1/Trilinear→2)、mipmap、各向异性 anisoLevel、sRGB(法线贴图→false)。
## 坑 / 边界
- wrap 无法分轴(U/V 强制同值);jpg 质量固定 75 不可调。
- 精灵纹理走快速路径,meta 只写 textureType。
## 示例
法线贴图 → .png(sRGB=false、不可读);普通漫反射图 → .jpg(质量 75)。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-texture-compression-platform
kind: feature
unity_feature: Unity 压缩纹理(DXT/ETC/ASTC)+ 分平台覆盖(iOS/Android/WebGL)+ 纹理可读性
laya_impl: [Laya 强制未压缩 R8G8B8(A8):刻意丢弃 GPU 压缩格式,避免兼容问题(换稳定性、体积变大), 不支持分平台覆盖(只取 platformDefault);HDR 导出依赖 msvcrt.dll 实质仅 Windows, 导出需纹理可读:工具临时开 Read/Write;只读包内纹理改不了会致导出中断]
category: asset-2d
status: guessed
source: unity-analysis
---
## 对应 / 怎么翻译 + 边界
- **压缩格式 → 强制未压缩**:无论 Unity 端 DXT/ETC/ASTC,一律重编码成未压缩 R8G8B8(A8)。GPU 压缩优势丢失、体积变大,但避免 Laya 压缩纹理兼容问题(有意取舍,非 bug)。
- **分平台覆盖 → 不支持**:iOS/Android/WebGL 各自的压缩/尺寸覆盖被忽略,统一按 platformDefault。
- **HDR 导出仅 Windows**:RGBE 转换依赖 msvcrt.dll,macOS/Linux 编辑器不可用。
- **可读性**:导出会临时开纹理 Read/Write 读完还原;但只读/不可变包(如内置示例包)里的纹理改不了导入设置 → 读取会失败、可能中断导出(移植前把这类纹理复制成工程内可读资源)。
## 示例
DXT5 法线贴图 → 解码为 RGBA32 再编码 .png;Android 配 ASTC 的覆盖被忽略。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)
