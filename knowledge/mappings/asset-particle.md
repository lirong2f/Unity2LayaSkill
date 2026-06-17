---
id: asset-particle-gpu-cpu
kind: feature
unity_feature: Unity ParticleSystem(Shuriken)
laya_impl: [Laya GPU 粒子(ShurikenParticleRenderer)或 CPU 粒子(ParticleSystem+Plus* 模块, 需扩展包 com.layabox.cpu-particles), 两条互斥路径:启用 LimitVelocity/Trails/Noise 任一自动强制 CPU, 否则按默认模式(出厂 GPU)]
category: asset-particle
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity Shuriken 粒子翻译成 Laya 两种互斥实现之一。选择规则:① 挂了 LayaParticleExportSetting 用其 exportMode;② 否则若启用了 LimitVelocity/Trails/Noise 任一 → 强制 CPU;③ 否则用全局默认(出厂 GPU)。GPU 适合广告牌类简单粒子;CPU 保真度高、能导全部模块但有运行时开销。
## 坑 / 边界
- 只认 Shuriken;VFX Graph(VisualEffect)不识别,整个物体被跳过。
- 自动检测只看那 3 个模块;其它 GPU 不支持的模块(Force/Collision/SubEmitters)想要效果必须手动设 CPU,否则按 GPU 导、效果静默丢。
## 示例
勾了 Noise 的粒子 → 自动转 CPU;纯 Billboard 粒子 → 默认 GPU。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-particle-modules
kind: feature
unity_feature: Unity 粒子模块(Main/Emission/Shape/over Lifetime 系/Trails/Noise/Collision/Force/SubEmitters)
laya_impl: [GPU 路径:基础模块 + 四种 over-Lifetime 曲线;曲线降常量、Shape 部分回退球形、曲线关键帧上限 4 个, CPU 路径:几乎全模块完整(Trails/Noise/Collision/Force/SubEmitters 等), 曲线完整关键帧, 两路都不导:Lights/Trigger/Custom Data]
category: asset-particle
status: guessed
source: unity-analysis
---
## 对应 / 怎么翻译(模块矩阵)
- **GPU**:Main/Emission/Shape(部分:startLifetime/startSpeed/rate 曲线降成常量;startColor 的 Gradient/Random 降成首帧色;Shape 归并到 5 种、不支持类型回退球形),Velocity/Color/Size/Rotation over Lifetime(完整,四种曲线模式,关键帧 >4 个被重采样成 4 点)。
- **CPU**:上述 + Trails/Noise/Collision/Limit·Inherit Velocity/Force/by Speed/External Forces(+ForceField)/SubEmitters 全可导,曲线完整。
- **两路都不导**:Lights、Trigger、Custom Data。
## 坑 / 边界
- GPU 路径 Shape 的 rotation/position 偏移不写出(发射朝向/位置偏移丢失,需并入 Transform);Emission Burst 的 cycleCount/probability 丢。
- 这些降级在导出时无告警(检测被关),移植后要目视核对粒子形态。
## 示例
GPU 下 startColor=Gradient → 取渐变第 0 帧色;6 关键帧 size 曲线 → 重采样成 4 点。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-particle-rendermode
kind: api
unity: ParticleSystemRenderer.renderMode(Billboard/Stretch/HorizontalBillboard/VerticalBillboard/Mesh)
laya: Laya renderMode 0/1/2/3/4
category: asset-particle
status: guessed
source: unity-source
---
## 对应表
| Unity | Laya renderMode |
|---|---|
| Billboard | 0(默认,值为 0 时不写字段)|
| Stretch | 1(+stretchedBillboardSpeedScale/LengthScale)|
| HorizontalBillboard | 2 |
| VerticalBillboard | 3 |
| Mesh | 4(+mesh 引用,总顶点=maxParticles×网格顶点数)|
## 坑 / 边界
- Mesh 粒子总顶点上限 65535,超限目前不在导出期检查、推迟到 Laya 运行时报错——移植大量 Mesh 粒子要自己控顶点数。
## 示例
Unity HorizontalBillboard → renderMode=2;默认 Billboard → 产物无 renderMode 字段。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-particle-alignment-stretch
kind: api
unity: ParticleSystemRenderer.alignment(View/World/Local/Facing/Velocity)与 Stretch 拉伸参数
laya: Laya 粒子对齐字段(GPU 路径目前不导出 → 退默认 View);stretchedBillboardLengthScale
category: asset-particle
status: guessed
source: unity-analysis
---
## 对应 / 怎么翻译 + 坑
- **RenderAlignment**:Unity 的 View/World/Local/Facing/Velocity 对齐,**GPU 路径目前不导出** → Laya 退回默认 View(朝相机),非 View 对齐的粒子朝向会错(如 World 平躺贴地的粒子在 Laya 立起来)。CPU 路径会导 alignment。移植平躺/特殊朝向粒子要注意改用 CPU 或手动补。
- **Stretch + LengthScale=0**:导出参数正确,但 Laya 渲染端对「长度纯靠速度拉伸」的处理与 Unity 不一致,放射尖刺类会塌成细环——属 Laya 运行时差异。
## 示例
Unity Billboard + RenderAlignment=World(平躺)→ GPU 导出无 alignment 字段 → Laya 立起;改 CPU 路径可保留。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)
