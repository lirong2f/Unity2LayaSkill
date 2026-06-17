---
id: map-time-units
kind: api
unity: UnityEngine.Time.deltaTime(秒)
laya: Laya.timer.delta(毫秒)
category: lifecycle
status: guessed
source: laya-types
links: []
---
## 对应
两边都是「上一帧耗时」,但单位差 1000 倍:Unity 秒,Laya 毫秒。
## 坑
- 漏除/漏乘 1000 是移植后「快/慢 1000 倍」类缺陷的头号来源,所有时间量过界都要过一遍单位检查
- 采集时双端用同一 `fixedDelta`(秒)驱动,harness 内部换算,别把毫秒值写进 oracle 契约
## 示例
Unity: `pos += v * Time.deltaTime;` → Laya: `pos += v * (Laya.timer.delta / 1000);`
## 历史
- 2026-06-11 初建(guessed, 来源=laya-types)

---
id: feat-update-loop
kind: feature
unity_feature: MonoBehaviour 生命周期(Awake/Start/Update/FixedUpdate/LateUpdate)
laya_impl: [Laya.Script 的 onAwake/onStart/onUpdate/onLateUpdate, FixedUpdate 需自实现固定步长累加器]
category: lifecycle
status: guessed
source: laya-types
links: [map-time-units]
---
## 怎么实现
挂组件类继承 `Laya.Script`,生命周期一一对应改名;**Laya 没有内建 FixedUpdate** —— 物理/确定性逻辑用累加器模式在 onUpdate 里固定步长推进。
## 步骤 / 坑
- 对应表:Awake→onAwake · OnEnable→onEnable · Start→onStart · Update→onUpdate · LateUpdate→onLateUpdate · OnDestroy→onDestroy
- FixedUpdate 累加器:`acc += dt; while (acc >= FIXED) { tick(FIXED); acc -= FIXED; }`(这也正是采集 harness 固定步长驱动的形态,移植后天然可测)
- 执行顺序差异:Unity 同帧内多脚本顺序由 Script Execution Order 定,Laya 按组件添加顺序 —— 依赖顺序的逻辑要显式化(由一个总控 onUpdate 依序调用),别靠引擎隐式顺序
## 示例
Unity: `void FixedUpdate(){ Step(Time.fixedDeltaTime); }` → Laya: onUpdate 内累加器调 `this.step(FIXED_DT)`
## 历史
- 2026-06-11 初建(guessed, 来源=laya-types):执行顺序差异属推断,标记待验证

---
id: feat-coroutine-delay
kind: feature
unity_feature: 协程 yield return new WaitForSeconds(t) 的延时
laya_impl: [Laya.timer.once(ms, caller, fn), 或 async/await + 受步长驱动的自实现调度器]
category: lifecycle
status: guessed
source: laya-types
links: [map-time-units]
---
## 怎么实现
Unity 协程「等 t 秒再继续」,在 Laya 用一次性定时器回调实现;多段 yield 串行 → 串成回调链或 async/await。
## 步骤 / 坑
- `Laya.timer.once(t * 1000, this, next)` —— 单位:秒 → 毫秒(×1000),漏乘快 1000 倍(见 [[map-time-units]])
- **别用浏览器 setTimeout**:不受固定步长驱动控制,采集时行为不可复现,真值就是假的
- `yield return null`(等一帧)→ `Laya.timer.frameOnce(1, this, next)`
- 确定性要求高的逻辑,建议干脆改成显式状态机(相位字段进 observeFields,可逐帧对比)
## 示例
Unity: `yield return new WaitForSeconds(0.5f);` → Laya: `Laya.timer.once(500, this, next);`
## 历史
- 2026-06-11 初建(guessed, 来源=laya-types):待真值验证

---
id: map-setactive
kind: api
unity: UnityEngine.GameObject.SetActive(bool)
laya: Laya.Node.active
category: lifecycle
status: guessed
source: laya-types
---
## 对应
SetActive(bool) → node.active(get/set,LayaAir.d.ts Node.active)。每帧重复 SetActive(true/false) 两端均幂等,可照抄无需去重。
## 坑
- 若目标节点挂脚本组件,Laya active=false 触发 onDisable、onUpdate 停跑,与 Unity 一致;操作其它无脚本节点时无生命周期副作用。
## 示例
PlayButtonOptions.cs:42-43 standard.gameObject.SetActive(true/false) → standard.active = true/false
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-setactive-node-active)

---
id: map-gameobject-find
kind: api
unity: UnityEngine.GameObject.Find(name) / Destroy(GameObject.Find(name))
laya: 自 Laya.stage 深度优先按 node.name 查找(找到即返回);销毁=找到才 destroy(),找不到 no-op
category: lifecycle
status: guessed
source: inferred
---
## 对应
GameObject.Find 全局按名查找 → Laya 无对等 API,用 stage 根递归 DFS(name 相等即返回,含根自身)。
## 坑
- Unity Find 只返回激活对象 → 若目标会被 SetActive(false),DFS 须加 active 过滤;全程激活则可省。
- Destroy(null) 在 Unity 容忍 no-op → Laya 必须先判空再 destroy()。
- Unity Destroy 帧末延迟 vs Laya 立即:先销毁旧、再 Init 建新在 Laya 天然安全,但反序(先建后销)会把新节点按名找到误杀 → 保持源码销毁→重建次序(见 feat-object-destroy)。
## 示例
GameObject.Find('GameManager') → findNodeByName(Laya.stage, 'GameManager')(DFS)
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-gameobject-find-name-walk)

---
id: map-dontdestroyonload
kind: api
unity: UnityEngine.Object.DontDestroyOnLoad(obj)
laya: Laya.stage.addChild(node)(挂持久根)
category: lifecycle
status: guessed
source: laya-types
---
## 对应
DontDestroyOnLoad → Laya 无对应 API。等价:跨场景存活节点直挂 Laya.stage 持久根。Scene.open/close/closeAll 只管理 Scene 实例,stage 直挂的非 Scene 节点不受场景切换影响(LayaAir.d.ts 3.3.11)。
## 坑
- Unity 侧 DontDestroyOnLoad 仅对场景根对象生效,采集时须挂根 GameObject。
- 跨引擎对比观测点归一化为布尔 isPersistent(Unity: scene.name=='DontDestroyOnLoad';Laya: owner.parent===Laya.stage 且未销毁),纯字符串硬比不成立。
## 示例
DontDestroyOnLoad(soundRoot) → Laya.stage.addChild(soundRoot)
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-dontdestroyonload-stage-root)

---
id: map-findobjectsoftype
kind: api
unity: UnityEngine.Object.FindObjectsOfType(type)
laya: 类内静态存活实例注册表 private static _live: T[](onAwake 注册、onDestroy 注销,计数=_live.length)
category: lifecycle
status: guessed
source: laya-types
---
## 对应
Laya 3.3 无全局按组件类型查找 API(仅节点级 getComponent/getComponents)。等价:静态存活实例注册表 _live,onAwake push、onDestroy 移除,实例计数 = _live.length。
## 坑
- Unity 单例去重 if(FindObjectsOfType(GetType()).Length>1) Destroy(gameObject) 依赖帧末延迟销毁 → 同帧 Awake 多个新实例会全部读到 Length>1 而全自毁(病态分支)。
- 移植按先到者存活注册表语义实现(与卡契约首实例存活、计数==1 对齐),不复刻病态分支。
## 示例
FindObjectsOfType(typeof(Sound)).Length → Sound._live.length
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-findobjectsoftype-live-registry)

---
id: map-unity-tag
kind: api
unity: UnityEngine gameObject.tag / FindGameObjectsWithTag(tag)
laya: 节点自定义属性 __unityTag + setTag/getTag/findNodesByTag(全插件单一信源,深度优先按创建序)
category: lifecycle
status: guessed
source: inferred
---
## 对应
Laya 无 tag 系统 → 统一用节点自定义属性(__unityTag)+ setTag/getTag/findNodesByTag 辅助函数,深度优先按子节点添加序(创建序)遍历收集。同插件所有类必须走同一套读写,否则按名/按 tag 查找互相找不到(单一信源:建议统一 setTag/findNodesByTag,名字寻址仅用于卡内明文钉序)。
## 坑
- FindGameObjectsWithTag 返回顺序 Unity 无文档保证(实测≈创建序)→ 凡源码拿数组下标当语义索引(如 column<N> 列号→x 坐标),移植端必须显式解析序号升序排序、钉死名字序号=创建序契约,不复刻未定义顺序。
- 各文件易各自选不同等效机制(CreateTiles 用 __unityTag、Score 用 name='score'、AddNewTiles 用 column<N> 正则)→ Menus.ClearTheScene 按 tag 批量清场只认一种就会漏清(飘字残留)。移植 FindGameObjectsWithTag 前先对齐全插件契约。
## 示例
FindGameObjectsWithTag('column') → findNodesByTag(root, TAG_COLUMN),再按 column<N> 解析 N 升序排序
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-unity-tag-to-custom-prop, cand-findtag-order-pinning, cand-tag-equivalent-single-source)

---
id: map-timescale
kind: api
unity: UnityEngine.Time.timeScale
laya: Laya.timer.scale
category: lifecycle
status: verified
source: laya-types
verified_by: oracle-run-2026-06-16#Menus-core
---
## 对应
Time.timeScale(全局时间缩放,0=暂停/1=正常)→ Laya.timer.scale(LayaAir.d.ts Timer.scale:number,缩放 timer/缓动时钟)。Menus-core L1 oracle 实证:暂停-恢复处 timeFactor 0↔1 两端逐字一致(scale 数值口径已验)。另:Laya.timer.delta 已乘 timer.scale(未缩放间隔是 unscaledDelta),Unity Time.deltaTime↔delta/1000、Time.unscaledDeltaTime↔unscaledDelta/1000。
## 坑
- 语义差(必须显式声明):Time.timeScale 暂停 Unity 全局(物理/Update/动画全停),Laya.timer.scale 只冻结 timer 与缓动 → 自驱 onUpdate/物理需另行同步暂停。移植把暂停收敛为单一入口(Vars.pause 标志 + Laya.timer.scale)。全局停摆 vs 仅冻 timer 的语义差仍需 L2/L4 端到端确认,不因本 L1 自动升级。
- 复刻受 timeScale 影响的延时(Destroy(go,t)/Invoke)必须用受 scale 影响的 delta,选 unscaledDelta 会在暂停(scale=0)期仍计时。
- 观测名含 scale 命中 compare SPATIAL_HINT,用别名 timeFactor 规避(见 decision-compare-scalar-field)。
## 示例
Time.timeScale = 0 → Laya.timer.scale = 0
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-timescale-timer-scale, cand-timer-delta-scaled)

---
id: feat-static-monobehaviour
kind: feature
unity_feature: 纯静态 MonoBehaviour 容器(全成员 static、零生命周期、从不实例挂载,如 Vars.cs)
laya_impl: [普通 TS 静态类(不继承 Laya.Script、不挂节点), 行为 1:1]
category: lifecycle
status: guessed
source: inferred
---
## 怎么实现
纯静态容器移植为普通 TS 静态类即可,行为 1:1。佐证:Vars.cs 复核通过 strict tsc + 逐字段比对。
## 坑
- 浏览器无 Unity domain reload,静态字段在页面不刷新时跨局残留 → 与 Unity 运行时(运行中静态也不重置)一致,调试勿误判为移植 bug。
- 有生命周期钩子的类才需要 Laya.Script(见 feat-update-loop)。
## 示例
public static class Vars{...} → export class Vars{ static ... }
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-static-monobehaviour-container)

---
id: feat-pureclass-holder-forward
kind: feature
unity_feature: core 卡 MonoBehaviour 仅被 GetComponent 调方法、不用生命周期钩子(如 AddNewTiles)
laya_impl: [移植为不 extends Laya.Script 的纯类(可 headless 直跑 L1), 纯类非 Component, getComponent 取不到 → GameManager 节点持有实例属性 (gm as any).addNewTiles 转发, 判空 no-op]
category: lifecycle
status: guessed
source: inferred
---
## 怎么实现
MonoBehaviour 若不用任何生命周期钩子(仅被 GetComponent 调方法),Laya 侧移植为不 extends Laya.Script 的纯类 —— 类体在模块求值期不触碰 Laya 全局,Node 端可直接 import 跑 L1 真值表(extends Laya.Script 会在 import 时因 Laya 未定义抛错);方法体内 Laya.*(timer/stage)仅运行时求值,不影响导入。
## 坑
- 纯类不是 Component,gm.getComponent(AddNewTiles) 取不到 → 走 GameManager 侧持有实例约定:onMouseDown 从 (gm as any).addNewTiles 取持有实例再 .NewTiles();未接线/batchmode 即 null → no-op(core 不依赖场景对象非空)。
- 对照同 GameManager 上的 ArrangeColumns/Score(均 Laya.Script,getComponent 正常)。
- 持有属性名是跨卡接线约定,待 AddNewTiles-interaction L3 落地后统一;若后续卡需组件形态,用薄 Laya.Script 壳转发而非改回继承。
## 示例
GameObject.Find('GameManager').GetComponent<AddNewTiles>().NewTiles() → (gm as any).addNewTiles?.NewTiles()
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-pure-class-no-script-for-core, cand-pureclass-getcomponent-holder-forward)

---
id: feat-object-destroy
kind: feature
unity_feature: UnityEngine.Object.Destroy(go) 帧末统一延迟销毁 / Destroy(go,t) 延迟销毁 / OnDestroy 级联泛洪消除
laya_impl: [Node.destroy(destroyChild=true) 立即生效、当场离父+清事件/timer(removeSelf 只摘不毁), 循环内销毁改先标记、循环后统一 destroy 保中间态轨迹, 延迟销毁用 onUpdate 帧累计 (delta/1000)>=t 或 timer.once(±1帧抖动), 邻居/占位查找显式排除 node.destroyed, destroy 幂等(_destroyed 守卫)→ onDestroy 恰一次, combo/numberOfTiles 与销毁顺序无关]
category: lifecycle
status: verified
source: laya-source
verified_by: release/web/libs/laya.core.js Node.destroy 一手核验; oracle-run-2026-06-16#NearbyTilesWithSameColor-core; oracle-run-2026-06-16#ArrangeColumns
---
## 怎么实现
Unity Destroy(go) 帧末统一延迟销毁(同帧内对象仍可 Find/读写);Laya Node.destroy() 立即生效:当场从父节点移除、清理自身事件/timer、destroyChild 默认 true 连子节点一起销毁(LayaAir.d.ts:28722-28728);removeSelf() 只摘不毁,清理必须走 destroy()。延迟销毁 Destroy(go,t) → onUpdate 帧累计 (Laya.timer.delta/1000)>=t 后 destroy()(帧驱动、与固定步长采集对齐),或 timer.once(t*1000,...)(回调落帧有 ±1 帧抖动)。
## 坑
- 销毁当帧的中间态两端必然不一致 → 对比口径取次帧稳态(judge=short-window/第 2 帧)。
- 循环内销毁改先标记、循环后统一 destroy 以保持 Unity 中间态轨迹(ArrangeColumns 列压缩同结论:空列继续参与位移叠加,不可优化掉自减)。
- 一手核验引擎(release/web/libs/laya.core.js)Node.destroy 幂等(!this._destroyed 守卫)→ 同一 tile onDestroy 恰触发一次,combo++/numberOfTiles-- 每片同色连通域各计一次,与立即/递归销毁顺序无关;destroyAllComponent(触发各 Script.onDestroy)发生在 _removeChild 之前 → onDestroy 期间节点 destroyed=true 但短暂仍在父树。
- 邻居/占位查找必须显式排除 node.destroyed(等价 Unity 销毁体已离开物理),杜绝把正在销毁的节点当活邻居。
- onDestroy 里 this.owner 仍有效可读位置,但同节点其它组件(TileColor)可能已先销毁 → onStart 缓存其 JS 引用再读字段。
- 延迟受 Time.timeScale 影响 → 必须用受 scale 影响的 delta(unscaledDelta 不受缩放,勿混用),禁 setTimeout;Unity 倒计时即使 inactive 仍走,Laya onUpdate 在 inactive 停跑,中途失活/复活有语义差;对象池复用须 onEnable 归零计时器。
- 核验缺口:destroyChild 默认值 d.ts 未注明,若实为 false 则子节点只摘不毁→子粒子泄漏 → 防御写法显式 this.owner.destroy(true),或 L2 用场景树残留断言实证后回写。
## 示例
Destroy(go) → node.destroy(true);Destroy(go,1f) → onUpdate 累计 delta/1000 到 1s 后 this.owner.destroy()
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-destroy-deferred-vs-immediate, cand-unity-delayed-destroy, cand-destroychild-default-unverified, cand-immediate-destroy-flood-fill-idempotent)

---
id: feat-invoke-timer-once
kind: feature
unity_feature: UnityEngine MonoBehaviour.Invoke(method, t秒)
laya_impl: [Laya.timer.once(t*1000, caller, fn, undefined, false)(必须显式 coverBefore=false 复刻堆叠语义), onDestroy 里 Laya.timer.clear(this, fn) 防清场后幽灵回调]
category: lifecycle
status: guessed
source: laya-types
---
## 怎么实现
Invoke(method, t秒) → Laya.timer.once(t*1000, this, fn, undefined, false)(LayaAir.d.ts once(delay,caller,method,args?,coverBefore?) 默认 true)。单位秒→毫秒×1000(漏乘快 1000 倍,见 map-time-units)。
## 坑
- Unity Invoke 重复调用会堆叠(各自独立触发一次);Laya coverBefore 默认 true 会把同 caller+method 的待触发合并掉 → 必须显式传第5参 false,否则 0.1s/0.25s 窗口内连点丢回调。
- Unity 销毁 MonoBehaviour 时挂起 Invoke 自动取消;Laya timer 不会 → onDestroy 里 Laya.timer.clear(this, fn) 防清场后幽灵回调。
- Invoke 受 Time.timeScale 缩放 ↔ Laya.timer 受 timer.scale 缩放,暂停映射须两端一致(见 map-timescale)。
- args 占位写 undefined 而非 null(L0 strictNullChecks 门禁,运行时等价)。
- 注:kb-query --unity Invoke 实为 exit 2(库无),本条补录。
## 示例
Invoke('NewTiles', 0.25f) → Laya.timer.once(250, this, this.NewTiles, undefined, false)
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-invoke-stacking-coverbefore, cand-invoke-timer-once)

---
id: feat-frame-rate-stepping
kind: feature
unity_feature: Unity Update 内每帧 ±常量的帧数制动画 / 累加式步进计时器 timer+=dt; if(timer>=阈值){timer=0;step;}
laya_impl: [onUpdate 内每帧等量累加(不改 deltaTime 制), 到点 timer=0 丢弃溢出量(非 timer-=阈值 补偿式), 运行端锁 60fps(stage.frameRate)/采集走固定步长 harness 驱动 onUpdate]
category: lifecycle
status: guessed
source: inferred
---
## 怎么实现
Unity Update 内非 deltaTime 制的帧数动画(如 scale±=0.07f)移植到 onUpdate 保持每帧等量累加,不要好心改成 deltaTime 制 —— 动画时长随帧率变是原版语义。另一种怪癖:累加式步进 timer+=dt; if(timer>=阈值){ timer=0; step; } 到点把 timer 归零、丢弃溢出量(非 timer-=阈值 补偿式计时)。
## 坑
- 当采集 fixedDelta(0.0166667s)> 阈值(0.01s)时每帧恰触发一次,每 0.01s 步进在 60fps 退化成每帧步进,总时长随帧率漂移 —— 这是原版语义,移植必须 1:1 保留 timer=0,严禁改成减阈值/累计补偿(会改变步进帧数,L2 逐帧比对必崩)。
- 运行端锁 60fps(stage.frameRate);L2 采集走固定步长 harness 直接驱动 onUpdate 规避真实帧率。
## 示例
void Update(){ timer+=Time.deltaTime; if(timer>=0.01f){ timer=0; color+=...; } } → onUpdate 内同构,timer=0 不补偿
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-frame-rate-dependent-anim, cand-timer-reset-discard-overflow)

---
id: feat-dependency-cycle-injection
kind: feature
unity_feature: 两个 MonoBehaviour 互相 GameObject.Find+GetComponent 调用形成双向依赖环(如 Menus↔TimeModeTimer)
laya_impl: [被依赖方不 import 依赖方、暴露回调注入点(onTimeUp:(()=>void)|null), 依赖方单向 import 并在已有接线点注入真实实现(tmt.onTimeUp=()=>this.ClearTheScene()), 未注入时回调为 null 判空跳过]
category: lifecycle
status: guessed
source: inferred
---
## 怎么实现
打破 Unity 双向依赖环的统一做法(消费侧反向注入回调):被依赖方(TimeModeTimer)不 import 依赖方(Menus),改暴露回调注入点(onTimeUp:(()=>void)|null);依赖方(Menus)单向 import 被依赖方,在已有接线点注入真实实现(tmt.onTimeUp=()=>this.ClearTheScene())。环单向化(Menus→TimeModeTimer)。
## 坑
- 被依赖方在裸 harness/采集(未注入)时回调为 null、判空跳过,其自身数值契约(倒计时曲线)不受影响。
- 源码调用位点 1:1 保留(TimeModeTimer.cs:21/25 连调两次幂等怪癖 → onTimeUp 也被连调两次,不合并)。
## 示例
TimeModeTimer 到点 this.onTimeUp?.();Menus.StartTheGame 注入 tmt.onTimeUp=()=>this.ClearTheScene()
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-broken-ring-consumer-injection)

---
id: feat-null-injected-field-guard
kind: feature
unity_feature: 场景注入字段(Inspector 拖拽,batchmode 为 null)的 core 卡处理
laya_impl: [Laya 侧判空跳过该字段副作用、其余构建照常, Unity 采集侧用桩对象保命, null 场景差异由卡 notes 显式记录,验收别拿 null 场景做对比基准]
category: lifecycle
status: guessed
source: inferred
---
## 怎么实现
core 卡处理场景注入字段的统一做法:Laya 侧判空跳过该字段的副作用、其余构建照常(显式注释声明与 Unity NRE 中断语义的差异);Unity 采集侧用桩对象保命 —— 两端在桩/真值场景下行为一致,null 场景差异被卡 notes 显式记录。
## 坑
- 验收复刻别拿 null 场景做对比基准。
- 实例:CreateTiles.ts Init 对 tilesLeftIndicatiorSlider(原码 CreateTiles.cs:66 会 NRE 且中断 border 构建)判空跳过。
## 示例
if(this.tilesLeftIndicatiorSlider){ this.tilesLeftIndicatiorSlider.max = n; }
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-null-injected-field-guard)
