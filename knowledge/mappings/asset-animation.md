---
id: asset-anim-lani
kind: feature
unity_feature: Unity AnimationClip 的 Transform 曲线(位置/旋转/缩放/Euler)
laya_impl: [Laya .lani(骨骼/属性曲线, 保留 Hermite 切线、帧率、循环、事件), 坐标转换:Position 取负 x;Euler 取负 y/z;Rotation 四元数取负 x/w;Scale 不变, 相机/灯光及其子节点额外 Y180 补偿]
category: asset-animation
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity Transform 动画曲线翻译成 Laya .lani。不重采样,直接搬原始关键帧及切线;逐分量做左右手坐标转换(见 [[asset-coordinate-system]])。保留总时长、循环位(wrapMode)、帧率、AnimationEvent(time + 函数名 + 固定 3 参数)。
## 坑 / 边界
- 加权切线被丢弃(关键帧恒写「不加权」)→ 曲线形状可能轻微偏差。
- 相机/灯光动画的子节点要额外 Y180 补偿。
## 示例
骨骼 m_LocalPosition.x 关键帧 2.0 → .lani 写 -2.0;Euler(0,90,0) → (0,-90,0)。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-anim-dispatch
kind: feature
unity_feature: Unity 动画曲线绑定(EditorCurveBinding.type:Transform/Camera/Renderer/MonoBehaviour/ParticleSystem)
laya_impl: [按绑定类型分发到不同读取器, 翻译成对应 Laya 节点曲线, Transform→变换曲线;Renderer→材质曲线;Camera→相机曲线;MonoBehaviour→脚本曲线(反射推断类型)]
category: asset-animation
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity 一条动画里可同时驱动多种对象,翻译时按 binding.type 路由:Transform/RectTransform/GameObject→变换动画;Camera→相机动画;Renderer→材质属性动画;MonoBehaviour→脚本属性动画;SpriteRenderer 的 m_Color→转 2D 动画。
## 坑 / 边界
- **命中不了任何分支、或读取器返回 null 的曲线被静默丢弃**(只警告不中断)——移植后要核对动画是否完整。
- 自定义脚本属性曲线:反射推断类型,**int/bool 被并入 Float 关键帧**(离散切换会被当连续浮点插值)。
## 示例
一条动画同时动 Transform + 材质 _Color + 脚本 bool → 分别翻译;脚本 bool isOpen 动画写成 Float(0/1)关键帧。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-anim-material-curve
kind: feature
unity_feature: Unity 材质属性动画曲线 + 材质切换(m_Materials 引用切换)
laya_impl: [属性曲线 → Laya Color/Float/Vector4 节点写 sharedMaterials+槽位+Laya属性名(须命中 shader 映射表), 材质引用切换 → MaterialSwap 节点(值为 .lmat 路径)]
category: asset-animation
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
- 材质属性动画(如动 _Color、_Glow)→ 查该 shader 的映射表决定 Laya 属性名与类型(Color/Float/Vector4)。
- 整材质切换(逐帧换材质)→ MaterialSwap 节点,每帧指向一个 .lmat。
## 坑 / 边界
- **shader 未在映射表注册、或属性名不在表里 → 整条材质曲线丢失**(不是按属性名命中)。自定义 shader 上动画的属性须先在映射配置里登记。
## 示例
动 _Glow(float),若映射表无 _Glow → 该曲线不翻译。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-anim-controller
kind: feature
unity_feature: Unity Animator + AnimatorController(layer/state/transition/parameter)
laya_impl: [Laya Animator + AnimationController(JSON):AnimatorControllerLayer/AnimatorState/转换, 仅导出 motion 为单个 AnimationClip 的顶层状态]
category: asset-animation
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity 3D 状态机翻译成 Laya AnimationController:逐层导出顶层状态(speed/clipStart/clipEnd/位置/id)、转换(exitTime/duration/solo/mute)、entry/anyState。状态骨架与 Unity 一一对应。
## 坑 / 边界
- **只处理顶层状态,不递归子状态机(sub-state machine)**。
- 只翻译 motion 为单个 AnimationClip 的状态;BlendTree 状态见 [[asset-anim-blendtree-unsupported]]。
## 示例
Unity 状态机 Death/Spawn(各挂单 clip)→ Laya AnimationController 对应状态 + 转换。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-anim-blendtree-unsupported
kind: feature
unity_feature: Unity Animator BlendTree(混合树,1D/2D 多 clip 混合)
laya_impl: [Laya 无对应:BlendTree 状态导出成空状态(无 clip 无 blendTree), 内部所有 clip 全丢;Laya 引用空状态会报错]
category: asset-animation
status: guessed
source: unity-analysis
---
## 对应 / 边界(不能翻译什么)
**Unity BlendTree → Laya 无对应**。motion 为 BlendTree 的状态会被导成空壳,混合树内部的 clip 全部丢失,Laya 端引用该空状态时报 "Cannot read properties of undefined (reading 'state')"。
## 坑 / 边界
- 移植要把需要的动画在 Unity 端从 BlendTree 改成「直接挂单个 AnimationClip」的状态再导;或在 Laya 端重建混合逻辑。
## 示例
角色 Hurt 是 8 方向受击 BlendTree → 导出后 Hurt 为空状态、8 个受击 clip 全丢。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-anim-2d-and-unsupported
kind: feature
unity_feature: Unity 2D 动画(SpriteRenderer m_Color)与不支持项(IK/根运动/重定向/BlendShape曲线)
laya_impl: [SpriteRenderer m_Color 颜色动画 → Laya .mc + .mcc(Animator2D)+ 注入 Animator2DSync.ts, 精灵帧切换 m_Sprite、IK、根运动、人形重定向、BlendShape 曲线、加权切线 → 无对应]
category: asset-animation
status: guessed
source: unity-analysis
---
## 对应 / 怎么翻译 + 边界
- **能翻译**:SpriteRenderer 的 m_Color 颜色动画 → Laya .mc(2D 动画)+ .mcc(2D 状态机,仅顶层状态/转换/参数);3D+2D 并存时注入 Animator2DSync.ts 做同步。
- **不能翻译**:精灵帧切换动画(m_Sprite 逐帧序列)、IK、根运动(Root Motion)、人形重定向(Mecanim Humanoid)、BlendShape 曲线、加权切线——这些移植时需在 Laya 端重写或改用骨骼动画。
## 坑 / 边界
- 人形动画依赖重定向/根运动的位移朝向在 Laya 不还原(角色可能原地踏步);序列帧动画要改用 Laya 自己的帧动画机制。
## 示例
精灵受击闪红(m_Color)→ Animator2D + .mcc;但「逐帧切 Sprite」的序列帧动画导出后丢失。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)
