---
id: map-slider-max
kind: api
unity: UnityEngine.UI.Slider.maxValue / value
laya: Laya.Slider.max / value
category: render
status: guessed
source: laya-types
---
## 对应
Slider.maxValue→max、Slider.value→value(LayaAir.d.ts:91264-91277 get/set max、get/set value;另有 setSlider(min,max,value) 一次设全)。
## 坑
- 照抄 maxValue 在 Laya 编译期即报错;strict 关闭时易漏。CreateTiles/NearbyTilesWithSameColor 两处须统一用 max。
## 示例
slider.maxValue = n → slider.max = n
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-slider-max-vs-maxvalue)

---
id: map-color
kind: api
unity: UnityEngine.Color
laya: Laya.Color
category: render
status: guessed
source: laya-types
---
## 对应
两端 r/g/b/a 均为 0..1 浮点(LayaAir.d.ts:40745 constructor(r?,g?,b?,a?)),跨引擎比对不要换算 0..255。
## 坑
- Unity 3 参 new Color(r,g,b) 隐含 a=1;Laya 构造默认值 d.ts 未注明 → 移植显式传 a=1 防御。
- 精度:C# float32 字面量(0.7f≈0.69999999)与 TS double 量化差约 1e-8,常量赋值在 epsilon=1e-4 下直接照抄字面量即可;仅累加场景才需 Math.fround 镜像(见 feat-float32-fround)。
## 示例
new Color(0.7f,0.3f,0.2f) → new Laya.Color(0.7,0.3,0.2,1)
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-unity-color-to-laya-color)

---
id: map-image-alpha
kind: api
unity: UnityEngine.UI.Image.color = new Color(r,g,b,a)(RGB 恒定只动 alpha)
laya: Laya.Sprite.alpha(0-1,1:1 对应 color.a)
category: render
status: guessed
source: laya-types
---
## 对应
仅 alpha 变化的 Image(黑幕渐变/淡入淡出),Laya 不需 ColorFilter,直接写 Sprite.alpha(LayaAir.d.ts:31365 get/set alpha:number,范围0-1默认1),与 color.a 1:1。observeField transitionImage.color.a 在 Laya 端即 transitionImage.alpha(field-mapping)。
## 坑
- 脚本挂渲染节点上,onStart 取 owner as Laya.Sprite(对应 C# GetComponent<Image>());取不到判空跳过(core 不依赖宿主组件非空)。
- LayaAir 引擎实现源码不随项目分发,alpha setter 对 >1/负值是否钳位无法核实 → 逻辑值可能 >1(scale 终值 1.05)或短暂为负时按原值直写、依赖显示端钳位,核心观测字段勿与 alpha 耦合。
## 示例
transitionImage.color = new Color(0,0,0,a) → transitionImage.alpha = a
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-ui-image-alpha-fade, cand-ugui-image-alpha-rectscale)

---
id: map-recttransform-scale
kind: api
unity: UnityEngine.RectTransform.localScale = new Vector2(s,s)
laya: Laya.Sprite.scaleX / scaleY
category: render
status: guessed
source: laya-types
---
## 对应
RectTransform.localScale.x/y → sprite.scaleX/scaleY(LayaAir.d.ts 已验证 get/set)。
## 坑
- 逻辑缩放值可 >1(如按钮呼吸动画 scale 终值 1.05),直写即可;核心数值字段勿与渲染钳位耦合。
## 示例
rect.localScale = new Vector2(s,s) → sprite.scaleX = s; sprite.scaleY = s
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-ugui-image-alpha-rectscale)

---
id: feat-camera-ortho-numeric
kind: feature
unity_feature: Camera.main.orthographicSize / transform.position(Laya 2D 无对应物)
laya_impl: [降为纯数值静态状态 static cameraOrthographicSize/cameraPosition 与 Unity 观测 1:1(可全自动比对), 渲染另走 stage 缩放偏移 scale=stageHeight/(2*ortho*PPU)+相机中心平移+y 翻转]
category: render
status: guessed
source: inferred
---
## 怎么实现
Unity Camera 正交参数在 Laya 2D 无对应物 → 移植模式:降为纯数值静态状态(static cameraOrthographicSize/cameraPosition)与 Unity 观测值 1:1 对齐(可全自动比对);渲染另走 stage 缩放偏移换算(scale=stageHeight/(2*ortho*PPU),相机中心平移到 stage 中心,y 先翻转)。
## 坑
- 换算公式按 Unity 正交相机语义(可视半高=orthographicSize)推导,标 inferred 待 -ui 卡截图校准;computeViewTransform 把数值相机状态换算 stage 缩放居中。
## 示例
Camera.main.orthographicSize → CreateTiles.cameraOrthographicSize(数值状态);渲染:stage.scale = stageHeight/(2*ortho*PPU)
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-camera-ortho-numeric-state)

---
id: feat-spriterenderer-tint
kind: feature
unity_feature: UnityEngine.SpriteRenderer.color(对白底 sprite 的乘法 tint)
laya_impl: [Laya.Sprite 无 color 属性 → ColorFilter(乘法颜色矩阵)或 UI Image.color, 收敛为独立 applyTint() 方法且 no-op 安全(无渲染目标不抛错), 观感需 L4 人眼签收]
category: render
status: guessed
source: inferred
---
## 怎么实现
SpriteRenderer.color 在 Laya 3.3 无直接对应:Laya.Sprite 无 color 属性,等效方案 ColorFilter(乘法颜色矩阵)或 UI Image.color。移植结构:把数值→像素收敛为独立 applyTint() 方法且 no-op 安全(无渲染目标不抛错),core 数值卡与 ui 视觉卡共用同一文件互不阻塞。
## 坑
- 观感需人眼签收(L4),ColorFilter 方案尚未在 Laya 端实跑验证(status guessed)。
- batchmode 动态挂载时 GetComponent<SpriteRenderer>() 宿主无该组件会 NPE,Unity 采集端须先 AddComponent。
- 注意区分:仅 alpha 变化用 Sprite.alpha(见 map-image-alpha),乘法 tint 才用 ColorFilter。
## 示例
spriteRenderer.color = colorForIndex(i) → applyTint(colorForIndex(i))(ColorFilter,无目标 no-op)
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-spriterenderer-color-tint)
