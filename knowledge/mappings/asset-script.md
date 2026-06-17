---
id: asset-script-monobehaviour
kind: feature
unity_feature: Unity 自定义 MonoBehaviour 脚本
laya_impl: [Laya 脚本组件 _$comp + 序列化属性值(需在「组件脚本导出配置」里配 UUID 映射), 只搬序列化属性值(Float/Int/Bool/String/Enum/Color/Vector2-4/Quaternion/Rect), 不转逻辑代码;未配 UUID 的脚本静默丢弃]
category: asset-script
status: guessed
source: unity-source
---
## 对应 / 怎么翻译(到什么程度)
Unity MonoBehaviour **只迁移序列化属性值,不迁移逻辑**。需手动在「组件脚本导出配置」里给脚本配 UUID 映射(对应 Laya 端的 TS 组件),支持属性名重映射;映射后把 Inspector 上的序列化字段值搬到 Laya _$comp。支持的属性类型:Float/Int/Bool/String/Enum/Color/Vector2/3/4/Quaternion/Rect。
## 坑 / 边界
- **未配 UUID 映射的脚本被静默丢弃**——移植时要先在 Laya 端写好对应 TS 组件、再配映射,否则脚本及其数据全丢。
- 逻辑代码(Update/事件/算法)100% 不迁移,必须在 Laya 端用 TS 重写。
## 示例
Unity 脚本 EnemyConfig{ hp=100, speed=3 } → 配 UUID 后 Laya _$comp 带 hp=100/speed=3;但 EnemyConfig 的行为逻辑要重写。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-unsupported-components
kind: feature
unity_feature: Unity 物理/音频/特殊渲染/UI/地形组件(Rigidbody/Collider/AudioSource/TrailRenderer 等)
laya_impl: [Laya 无对应:导出时检测并警告但不阻断,相关功能静默丢弃, 移植时需在 Laya 端用引擎 API 重建]
category: asset-script
status: guessed
source: unity-analysis
---
## 对应 / 边界(明确不翻译的组件清单)
导出时会检测并在控制台/对话框列出、但**不阻断导出、相关功能静默丢弃**:
- 物理:Rigidbody、Box/Sphere/Capsule/Mesh Collider、所有 Joint 关节、CharacterController、Cloth 布料
- 音频:AudioSource、AudioListener
- 特殊渲染:TrailRenderer 拖尾、LineRenderer 线条、WindZone 风区
- UI/其它:Canvas(uGUI)、VideoPlayer、Terrain 地形
## 坑 / 边界
- 这些都是「靠引擎运行时/逻辑」的组件,移植时全部要在 Laya 端重建(物理用 Laya 物理、音频用 Laya 声音、UI 用 Laya UI)。
- 注意:独立 TrailRenderer 不导,但**粒子系统的 Trails 拖尾模块**可导(走 CPU 路径,见 [[asset-particle-modules]])。
## 示例
带 Rigidbody+Collider 的可推箱子 → 导出后只剩网格外观,物理行为需在 Laya 重建。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)
