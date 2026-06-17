---
id: asset-camera
kind: api
unity: UnityEngine.Camera
laya: Laya Camera 节点(_$type=Camera)
category: asset-scene
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity Camera 翻译成 Laya Camera 节点。可翻译字段:clearFlags(清屏标志)、正交/透视投影、近/远裁剪面、HDR、视口 viewport、背景色。
## 坑 / 边界
- **FOV 按 Laya 设计分辨率 1334/750 重算**,不是原值直搬——移植后视野要对照检查。
- 相机本体有额外 Y180 朝向补偿(见坐标系)。
- 不翻译:cullingMask(裁剪遮罩)、targetTexture(渲染目标)、物理相机参数。
- 相机若由脚本 Rig 驱动(如自由视角/Cinemachine),Laya 端只得到静态 transform,运行时视角逻辑需重写。
## 示例
Unity 透视相机 FOV 60、near 0.3、far 1000 → Laya Camera 节点:FOV 经 1334/750 换算、nearPlane 0.3、farPlane 1000。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-light
kind: api
unity: UnityEngine.Light(Directional / Point / Spot)
laya: DirectionLightCom / PointLightCom / SpotLightCom
category: asset-scene
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity 三种实时光按类型分流翻译:方向光→DirectionLightCom、点光→PointLightCom、聚光→SpotLightCom。可翻译:强度 intensity、颜色 color、阴影模式(硬/软)、烘焙类型(Realtime/Baked/Mixed)、range(点光/聚光范围)、spotAngle(聚光角度)。
## 坑 / 边界
- **Area / Disc / Rectangle 面光源不翻译**(Laya 无对应)。
- 灯光本体有 Y180 朝向补偿(见坐标系)。
## 示例
Unity 聚光灯 intensity 2 / range 10 / spotAngle 30 → Laya SpotLightCom:同名字段直搬,本体 Y180 补偿。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-mesh-renderer
kind: api
unity: MeshFilter + MeshRenderer / SkinnedMeshRenderer
laya: Laya MeshFilter + MeshRenderer / SkinnedMeshRenderer(+ .lm 网格)
category: asset-scene
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
- **静态网格**:MeshFilter+MeshRenderer → 同名 Laya 组件,网格数据出 .lm。可翻译:材质(→.lmat)、enabled、receiveShadow、castShadow。
- **蒙皮网格**:SkinnedMeshRenderer → 同名 Laya 组件,含骨骼引用、rootBone、bindpose、localBounds(中心 X 取反)。
## 坑 / 边界
- 不翻译:lightmap 索引、light probe 用法、运动矢量(motion vector)。
- 网格本身的格式细节(顶点流/蒙皮 24 骨骼上限/子网格)见 asset-mesh 系列。
## 示例
Unity 角色 SkinnedMeshRenderer(85 骨骼)→ Laya SkinnedMeshRenderer + Ellen_Body.lm(骨骼引用 + bindpose)。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-reflectionprobe-lod
kind: api
unity: ReflectionProbe / LODGroup
laya: Laya ReflectionProbe / LODGroup
category: asset-scene
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
- **ReflectionProbe**(部分):bounds、importance、boxProjection 等可翻译;包围盒经矩阵变换到局部空间。
- **LODGroup**(完整):各 LOD 层级 + 切换比例 + 每级 renderer 引用,逐节点引用翻译。
## 坑 / 边界
- ReflectionProbe 的 cullingMask、ambientColor、IBL 采样数为硬编码常量;**烘焙好的立方图不翻译**(需在 Laya 端重新烘焙)。
## 示例
Unity LODGroup 3 级(100%/50%/10%)→ Laya LODGroup:3 级切换比例 + 各级 renderer 引用。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-scene-render-settings
kind: feature
unity_feature: Unity 场景渲染设置(Lighting 面板:天空盒/环境光/球谐/雾)
laya_impl: [写入 Laya Scene(.ls)根节点, 天空盒材质、环境光及其模式、球谐 SH、雾效(start/range/color)]
category: asset-scene
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity 场景级渲染设置翻译进 Laya .ls 的 Scene 根:天空盒(skybox 材质)、环境光及其模式(Color/Gradient/Skybox)、球谐光照系数 SH、雾效(起始距离 start / 范围 range / 颜色 color)。
## 坑 / 边界
- 这些是场景全局设置,只在「整场景导出(.ls)」时写入;按预制体导出(.lh)不含。
## 示例
Unity 线性雾 start 10 / end 100 / 灰色 → Laya Scene 根:fogStart 10、fogRange 90、fogColor 灰。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-prefab
kind: feature
unity_feature: Unity Prefab 预制体实例(+ 实例 override 差异)
laya_impl: [Laya .lh 预制体 + _$prefab 引用 + override 差异(仅「按预制体/Sprite3D」导出路径), 整场景导出时会内联展开、不保留预制体引用]
category: asset-scene
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity 预制体实例 → Laya .lh 预制体,节点写 _$prefab 引用 + 记录实例上的 override 差异。
## 坑 / 边界
- **仅在「按预制体导出」路径生效**;**整场景导出时预制体被内联展开成普通节点,不保留 _$prefab 引用**——想保留预制体复用关系必须用预制体导出模式。
## 示例
场景里 10 个同一 Tree 预制体实例:预制体导出 → 1 个 Tree.lh + 10 处 _$prefab 引用;整场景导出 → 10 棵树各自内联成独立节点树。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)
