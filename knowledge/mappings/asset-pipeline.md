---
id: asset-export-model
kind: feature
unity_feature: 整个 Unity 场景/工程(GameObject 层级 + 美术资源)
laya_impl: [Laya 场景 .ls / 预制体 .lh 节点树 + 配套资源文件(.lm/.lmat/.lani/.atlas/贴图), 只迁移美术资产, 运行逻辑(脚本玩法)不迁移、须在 Laya 端用 TS 重写]
category: asset-pipeline
status: guessed
source: unity-source
---
## 对应 / 能翻译什么
Unity→Laya 的资产迁移本质是「把美术资产搬过去,逻辑留在原地重写」。可翻译的是:场景层级、网格、材质、贴图、灯光、相机、动画、粒子、2D 精灵这些**数据型美术资产**。**不可翻译**的是任何「靠脚本逻辑驱动」的东西(角色控制器、相机 Rig、Cinemachine、交互玩法)——这些在 Laya 端必须用引擎 API 重新实现。
迁移产物:整场景导出 → 一个 .ls;按预制体导出 → 每个根节点一个 .lh。每个 GameObject 变成一个 Laya 节点(默认 Sprite3D,挂相机的变成 Camera 节点),组件按类型翻译成对应的 Laya 组件/资源文件。
## 坑 / 边界
- 「MonoBehaviour 只导序列化属性值、不转逻辑」是硬边界:移植一个 Unity 项目,美术能自动过来,代码逻辑要 100% 重写。
- 整场景导出时 Prefab 实例会被**内联展开**,不保留预制体引用关系;只有「按预制体导出」才保留 _$prefab 引用。
## 示例
3D Game Kit 关卡场景 → 导出后在 Laya 中:场景层级、角色网格、材质贴图、灯光、骨骼忠实还原;但角色的移动/战斗逻辑(脚本)完全不在内,需重写。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-coordinate-system
kind: feature
unity_feature: Unity 左手坐标系(美术资产的位置/旋转/法线/UV)
laya_impl: [Laya 右手坐标系, 统一「沿 X 轴翻转」对齐, 顶点位置/法线/切线:X 分量取反, UV:V 取反 v→1-v(纹理原点左下→左上), 旋转四元数:x、w 取反;欧拉角:y、z 取反, 相机/灯光本体:额外施加 Y180 旋转补偿]
category: asset-pipeline
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity 左手系、Laya 右手系,两者差一次镜像。迁移任何空间数据都要做这套转换(这是 Unity→Laya 移植最普遍的坑):
- **网格顶点**:position / normal / tangent 仅 X 分量取反(tangent.w 不变)。
- **UV**:u 不变,v 取 `1 - v`(Unity 纹理原点左下,Laya 左上)。
- **包围盒**:中心 X 取反、尺寸不变(写出时 min/max 的 X 互换)。
- **旋转**:四元数 x、w 取反(y、z 不变);欧拉角 y、z 取反。
- **没有网格可翻的节点**(如 2D 精灵):改在节点 transform.localScale.x 取反来等效补偿。
- **相机/灯光**:本体额外左乘一个 Y180 旋转;其直接子节点改用「Z 取反」而非「X 取反」并补父级 Y180。
## 坑 / 边界
- 三角形绕序不反转,靠 X 镜像配合右手系剔除规则恰好抵消——移植若又手动改了绕序会导致正反面错。
- 3D→3D 才需要;若目标是 Laya 2D,翻转规则不同(另见 2D 精灵)。
## 示例
Unity 顶点 (1, 2, 3) → Laya (-1, 2, 3);UV (0.3, 0.8) → (0.3, 0.2);欧拉 (0, 90, 0) → (0, -90, 0)。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-product-formats
kind: api
unity: Unity 资源类型(场景/预制体/网格/材质/动画/纹理/图集)
laya: Laya 资源文件扩展名:.ls / .lh / .lm / .lmat / .lani / .atlas / .mc / .mcc / .cubemap
category: asset-pipeline
status: guessed
source: unity-source
---
## 对应表(Unity 资源 → Laya 文件)
| Unity | Laya 产物 | 内容 |
|---|---|---|
| 场景 Scene | `.ls` | Scene2D→Scene3D 根(天空盒/环境光/球谐 SH/雾) |
| 预制体 / 节点 | `.lh` | 节点树(可按一级子节点批量拆分) |
| Mesh | `.lm` | 二进制网格(magic `LAYAMODEL:0501`):顶点流/子网格范围/骨骼绑定 |
| Material | `.lmat` | 材质(magic `LAYAMATERIAL:04`):贴图/颜色/浮点参数/渲染状态 |
| AnimationClip(3D)| `.lani` | 骨骼/属性曲线动画 |
| SpriteRenderer 子区域 | `.atlas` + 贴图 | 2D 图集 |
| SpriteRenderer 颜色动画 | `.mc` + `.mcc` | 2D 动画片段 + 2D 状态机 |
| Texture2D | `.png`/`.jpg`/`.hdr` | 纹理(按含 Alpha / HDR 决定) |
| Skybox 6 Sided | `.cubemap` | 立方体贴图 |
## 怎么翻译
落盘时:场景模式构 Scene2D→Scene3D 根输出 .ls;预设模式每个根节点输出 .lh。保存过程会动态产生引用文件(如动画又引用材质),用「已处理集合 + 循环」确保不漏。
## 示例
一个含角色的关卡 → 1 个 .ls + 若干 .lm/.lmat/.lani + 贴图;角色预制体单独导 → 1 个 .lh。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-node-type-mapping
kind: api
unity: Unity GameObject + Transform 层级(name/active/layer/tag/isStatic)
laya: Laya Sprite3D 节点 + transform;挂 Camera 的对象 → Camera 节点
category: asset-pipeline
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
每个 GameObject 翻译成一个 Laya 节点,默认 _$type=Sprite3D;**挂了 Camera 组件的对象** _$type 直接标成 Camera(相机参数随节点本体写出,不作为子组件)。节点属性 name / active / layer / tag / isStatic 完整保留。父子关系按 _$child 树重建;字段用 Laya 场景文件的 _$ 前缀约定(_$id 自增、_$child、_$prefab、_$comp、_$type)。
## 坑 / 边界
- 带 Canvas(uGUI)的对象及其整棵子树被整体跳过(UI 2D 暂未启用)——uGUI 界面不迁移。
- 没有匹配翻译分支的组件被直接忽略(静默丢弃),不报错也不阻断。
## 示例
Unity「Main Camera」对象 → Laya Camera 节点;普通「Cube」对象 → Sprite3D 节点 + MeshFilter/MeshRenderer 组件。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)
