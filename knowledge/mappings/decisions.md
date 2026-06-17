---
id: decision-l1-runner-recipe
kind: feature
unity_feature: L1 真值采集——用 Node 跑移植 TS 产物取样(纯类 / 装饰器 Laya.Script 类 / 无后缀相对 import / 跨模块垫片传染)
laya_impl: [纯类无装饰器无 Laya 全局依赖:node --experimental-strip-types 直跑 .mts 驱动(file:// 绝对 URL import), 含无后缀相对 import 或装饰器:npx -y -p typescript@5.4.5 tsc --target es2017 --module commonjs --moduleResolution node --experimentalDecorators --skipLibCheck 编 CJS 后 require, 装饰器/模块顶层 const{}=Laya:require 前注入最小 globalThis.Laya 垫片(regClass/property/Script/Sprite/Node 身份桩, 不掺被测逻辑), 凡 require 编译产物的 runner 一律预防性带垫片(避免接线后 import 兄弟模块致 ReferenceError), 改共享文件后回跑上游 L1 确认无回归]
category: decisions
status: verified
source: oracle-verified
verified_by: oracles/Vars/l1-table compare pass; oracles/TileColor-core/l1-table; oracles/AddNewTiles-core/l1-table(compare pass 1121 frames)
---
## 场景 / 问题
L1 用 Node 跑移植 TS 产物采真值表,文件形态各异:纯类、带 @regClass()/@property 的 Laya.Script 类、含无后缀相对 import、接线后 import 兄弟模块。
## 怎么实现 / 结论
- 纯类(无装饰器、模块求值期不碰 Laya 全局):node --experimental-strip-types 直跑 .mts 驱动,内以 file:///D:/... 绝对 URL 静态 import 移植产物 .ts(带 .ts 后缀);跨盘/深层相对路径用 file:// URL 避脆弱 ../。
- 但含无后缀相对 import(import {Vars} from './Vars')时 strip-types 直接 ERR_MODULE_NOT_FOUND(ESM 不补扩展名)→ 退回 tsc 编 CJS。
- 带装饰器或模块顶层 const{regClass}=Laya 的类:strip-types 跑不了(装饰器非可剥离语法)→ npx -y -p typescript@5.4.5 tsc --target es2017 --module commonjs --moduleResolution node --experimentalDecorators --skipLibCheck --outDir <tmp> <文件.ts> <LayaAir.d.ts> 编 CJS,runner require 前注入最小 globalThis.Laya 垫片(regClass=()=>t=>t、property=()=>()=>{}、Script/Sprite/Node/Slider/Color 惰性桩,只给身份等价物不掺逻辑)。
- 垫片传染性:接线卡 import 兄弟模块(顶层 const{...}=Laya)后,原本无垫片的纯类 runner 裸 Node 必炸 ReferenceError → 凡 require 编译产物的 L1 runner 一律预防性带最小垫片;改了共享文件后必须回跑上游已 pass 的 L1 确认无回归。
- TS private 字段运行时可直读,采样无需改源码。
## 结果
Vars(strip-types,5帧)、TileColor-core(tsc+垫片)、CreateTiles-core(tsc,3帧36字段)、AddNewTiles-core(tsc,1121帧 epsilon=1e-9 精确相等)均 compare pass。
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-node-strip-types-l1-driver, cand-l1-decorated-ts-node-shim, cand-l1-decorator-class-node-recipe, cand-l1-pureclass-extensionless-import-cjs, cand-cross-import-shim-contagion)

---
id: decision-tsc-l0-flags
kind: feature
unity_feature: L0/L1 编译门禁——本机 tsc 6.0.3 裸 CLI 对规程命令产生与被测代码无关的假失败
laya_impl: [tsc 统一 npx -y -p typescript@5.4.5, 或追加 --ignoreDeprecations 6.0(消 TS5107 moduleResolution=node10 弃用 error), 追加 --strictNullChecks false 对齐 Laya 项目 tsconfig(消 null 初始化 TS2322 / null 实参 TS2345), 复刻代码 timer args 占位写 undefined 而非 null 保门禁净, 检测员勿把 TS5107/TS2322/TS2345 误判 l0-failed]
category: decisions
status: guessed
source: inferred
---
## 场景 / 问题
卡片标准 L0/L1 编译命令以显式文件参数调 tsc,项目 tsconfig 被忽略;本机/skill 仓 node_modules 的 tsc 已是 6.0.3,产生与被测代码无关的假失败。
## 怎么实现 / 结论
- 裸 npx tsc 解析到 TS6/7,--moduleResolution node(=node10)在 TS6 升为 error TS5107(exit 2)→ 统一用 npx -y -p typescript@5.4.5 tsc <同参数>(本项目验证零错),或追加 --ignoreDeprecations 6.0(仅消音弃用,不改解析)。
- TS6 裸 CLI 默认 strict(含 strictNullChecks)ON → Laya 惯用 x: Laya.Sprite = null 报 TS2322、timer.once(...,null,false) 的 null 实参报 TS2345 → 追加 --strictNullChecks false 对齐 Laya 项目 tsconfig(strict:true 但 strictNullChecks:false)。
- 复刻规范:移植代码里 timer 的 args 占位一律写 undefined 而非 null(运行时等价),保证门禁净;检测侧不得擅自给门禁加 --strictNullChecks false 弱化。
- 临时 extends 项目 tsconfig 须放项目根目录内(放 %TEMP%/C盘 会 TS18003 找不到输入)。
- 检测员复跑勿把 TS5107/TS2322/TS2345 误判 l0-failed(实测:TS5.4.5 exit 0;TS6 加两旗标后 exit 0)。
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-npx-tsc-version-pin, cand-tsc6-ignore-deprecations, cand-tsc6-l0-ignore-deprecations, cand-tsc6-strictnull-default-on, cand-tsc6-strictnullchecks-default, cand-tsc6-ts5107-modres-node)

---
id: decision-dotnet-oracle-gen
kind: feature
unity_feature: dotnet 生成 C# 真值表时 stdout 被污染(MSBuild 警告/--nologo 透传)致脏 JSON
laya_impl: [csproj 设 <Nullable>disable</Nullable> 消 CS8618/CS8625 警告, 真值走文件而非 stdout(dotnet build -c Release 后直接执行 bin 下 exe > oracle.json, 或 dotnet run -v q -- <out文件>), net10 的 dotnet run 不认 -v q 之后位置的 --nologo(会当 args[0] 透传致 FileNotFoundException 假失败)]
category: decisions
status: guessed
source: inferred
---
## 场景 / 问题
dotnet run 把 MSBuild 警告(CS8618/CS8625 nullable)混进 stdout,重定向 > oracle.json 得到带警告前缀的脏 JSON(compare 报 structural_error);net10 SDK 还会把 -v q 之后位置的 --nologo 当应用参数透传(args[0]=='--nologo',FileNotFoundException 假失败)。
## 怎么实现 / 结论
- csproj 设 <Nullable>disable</Nullable>,先 dotnet build -c Release,再直接执行 bin 下 gen.exe > oracle.json;或真值输出走文件(非 stdout)时 dotnet run -v q -- <out文件> 即可(-v q 抑制还原/编译噪音)。
- net10 用 dotnet run -v q -- <args>,不要在 -- 后写 --nologo。
- CreateTiles-core/AvailableMoves-core 检测时实测踩中并按此修复。
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-dotnet-run-nologo-net10, cand-dotnet-run-stdout-pollution)

---
id: decision-l2-runtime-capture
kind: feature
unity_feature: L2 真实运行时双端逐帧采集(Laya 真引擎 + Unity 探针主动驱动),及其采集边界
laya_impl: [Laya 侧:加载 release/web/libs 真引擎(core+d3+webgl_2D+webgl_3D+ui2 顺序关键)+灌 index.js 同款 config+Laya.init(w, h);headless Chromium 加 --use-gl=swiftshader;写 Laya.timer.delta+手调 script.onUpdate() 做固定步长;tsc 编 ES module 后给相对 import 补 .js 后缀, Unity 侧:探针 driveMethod 主动驱动(禁目标 enabled+每帧反射调 Update()+try-catch 容忍注入 NPE), 与 Laya 手动 step 对称、不依赖 batchmode player loop, 边界:仅当核心观测字段更新早于注入字段 NPE 时 Unity 侧才采得到, 否则归 L3 集成]
category: decisions
status: verified
source: inferred
verified_by: l2-run-2026-06-16#MenuTransitionAnimation-core
---
## 场景 / 问题
L2 需双端真实运行时逐帧采集对齐;本工程 batchmode 绑定失联只能动态挂载,Unity 引擎不自动调 Update。
## 怎么实现 / 结论
- Laya 侧:自建采集页加载 release/web/libs 真引擎(core+d3+webgl_2D+webgl_3D+ui2,顺序关键,缺 d3 则 webgl_3D 报 Class extends undefined)+灌 index.js 同款 config(尤其 UIConfig2.alwaysIncludeDefaultSkin)+Laya.init(w,h) 返回 Promise;headless Chromium 加 --use-gl=swiftshader 可 init;Laya.timer.delta 是可写实例属性,设它+手动调 script.onUpdate() 做固定步长驱动;移植类 tsc 编 ES module 后须给相对 import 补 .js 后缀(浏览器 ESM 要求)。
- Unity 侧:探针 driveMethod 主动驱动 —— 挂载后禁目标 enabled+探针每帧反射调 Update()+try-catch 容忍视觉注入 NPE(transitionImage 为 null),与 Laya 手动 step 对称、帧数精确可控、不依赖 batchmode player loop。两端 driveError/动态挂载降级如实记录进 probe-meta。
- 采集边界:仅当核心观测字段更新早于注入字段 NPE 时 Unity 侧 L2 真值才采得到(成功例 MenuTransitionAnimation/TimeModeTimer;采不到例 PlayButtonOptions 的 SetActive 注入 NPE 在 scale+= 之前→scale 恒0、DestroyParticle 仅 Start 延迟销毁无 Update 可驱动)→ 这两类归 L3 集成验证。
## 结果
MenuTransitionAnimation-core 60帧 alignShift=0 pass(首次打通)。
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-l2-runtime-recipe, cand-l2-attach-npe-boundary)

---
id: decision-l3-engine-loop
kind: feature
unity_feature: L3 集成测试(引擎真实主循环)+ 真实 Unity 引擎他证(回应模拟测试怎么保证真对得上)
laya_impl: [Laya 侧:L3 用引擎真实主循环(非 L2 固定步长手动驱动);Laya.init 后建组件→await 真实延迟(~400ms)让主循环跑帧激活组件(onAwake/onStart 引擎调)→destroy() 才触发 onDestroy, Unity 侧:程序化重建同布局跑消除主链采 combo/numberOfTiles 与 Laya 版+推导预期三方一致(自证升他证), Move while 下落须加 guard<100000 防 batchmode 物理查询不可靠无限下移卡死]
category: decisions
status: verified
source: inferred
verified_by: l3-run-2026-06-16#NearbyTilesWithSameColor-core; l3-unity-oracle-2026-06-16#combo3
---
## 场景 / 问题
L3 集成验证消除→onDestroy 级联→跨模块协同;并回应模拟测试怎么保证真的对得上。
## 怎么实现 / 结论
- 与 L2 固定步长手动驱动不同,L3 必须用引擎真实主循环。关键坑:headless 手动 addComponent 的组件 owner.destroy() 不触发 onDestroy(而 combo++/numberOfTiles--/递归泛洪全在 onDestroy 里→不激活则消除链断,combo 恒0)→ 解法:Laya.init 后建组件→await 真实延迟(~400ms)让主循环跑帧激活组件→destroy() 才触发 onDestroy。消除是即时事件不依赖帧率确定性,故可用真实循环。
- 他证:真实 Unity 引擎程序化重建同布局跑消除主链,采出 combo=3/numberOfTiles=22,与 Laya 移植版、推导预期三方一致 → L3 从自证升级他证。坑:Unity 原版 Move() while 下落依赖 Physics2D.OverlapCircle(radius=0) 命中地板、无 guard,batchmode 物理查询不可靠会无限下移卡死(27分钟)→ 采集取 Move(0.25s Invoke)触发前的消除联动稳态(combo 连续两帧不变即完成),score 靠 L1 scoreDelta 他证;印证 Laya 版加 guard<100000+网格查找替代物理是必要防护。删 com.unity.ai.assistant 插件提速(单轮 1分30秒)。
## 结果
5×5 点击3连通→combo=3/numberOfTiles 25→22/score=9/清零/解锁9项全过,NearbyTiles→onDestroy 级联→Move 计分→GameManager 转发 ArrangeColumns/Score 跨模块协同正确。
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-l3-engine-loop-recipe, cand-l3-unity-oracle-otherproof)

---
id: decision-demo-playable
kind: feature
unity_feature: 阶段8 可玩 demo——15 个移植模块在真实 Laya 引擎组装成可交互游戏(端到端验证比 L3 集成更进一步)
laya_impl: [Laya.init 必须用固定尺寸(750, 1334)而非 (0, 0, WebGL)(后者组件系统/帧循环不正常→onDestroy 不触发+getImageData 报错), tileFactory 静态工厂注入渲染(core 产裸 Sprite, demo 替换画彩色方块+mouseEnabled 引擎点击自动调 onMouseDown), computeViewTransform 把数值相机状态换算 stage 缩放居中, headless swiftshader 不渲染矢量绘制(真浏览器真 GPU 可见)]
category: decisions
status: verified
source: inferred
verified_by: demo-2026-06-16#playable
---
## 场景 / 问题
把 15 个移植模块在真实 Laya 引擎组装成可交互运行的游戏,端到端验证(含渲染层接入+真实点击,比 L3 集成更进一步)。
## 怎么实现 / 结论
- 点击消除/泛洪连锁/onDestroy 联动(combo/numberOfTiles)/Move 计分(score=combo²)全跑通,数值正确。
- 关键坑:Laya.init(0,0,WebGL) 会让组件系统/帧循环不正常→组件 onDestroy 不触发(destroy 生效但 combo++ 不跑)+getImageData 渲染报错;必须 Laya.init(750,1334) 固定尺寸→组件正常激活。
- tileFactory 静态工厂注入渲染(复刻员预留接缝):core 产裸 Sprite 可测,demo 替换为画彩色方块(graphics.drawRect+colorForIndex)+mouseEnabled(引擎点击自动调 onMouseDown);computeViewTransform 把数值相机状态换算 stage 缩放居中。
- headless swiftshader 不渲染 Laya 矢量绘制(graphicsCmdCount=1 但截图空白),真实浏览器真 GPU 可见。
## 结果
demo 设施 reports/demo/(自包含 libs+build+colorblock-demo.html+serve-demo.cjs,http://localhost:8777)。
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-demo-playable-laya-init)

---
id: decision-searchroot-gamemanager
kind: feature
unity_feature: demo/场景接线——组件 static searchRoot 未覆盖 GameManager 导致跨组件 findByName 失败
laya_impl: [searchRoot 必须同时覆盖棋盘 tile 和 GameManager 节点(指向同时含二者的场景根, 如 Laya.stage, 勿只指棋盘容器 board), 否则 onMouseDown 里 findNodeByName 找不到 GM→ArrangeColumns/AddNewTiles/Score 全不触发, 而消除/下落/计分不依赖 GM 照常→bug 隐蔽]
category: decisions
status: verified
source: inferred
verified_by: demo-2026-06-16#column-compact-fix
---
## 场景 / 问题
端到端抓到:各组件 static searchRoot 只指棋盘容器 board,onMouseDown 里 findNodeByName(searchRoot,'GameManager') 找不到 GM → ArrangeColumns.MoveColumns/AddNewTiles.NewTiles/Score.ShowScore 全不触发,而消除/下落/计分不依赖 GM 照常 → bug 表现为消空的列不销毁、右列不左移(隐蔽)。
## 怎么实现 / 结论
- searchRoot 指向同时含棋盘和 GM 的场景根(demo 里是 Laya.stage),勿只指棋盘容器 board。
- 隔离测确认:修后 column1 消空被销毁、column2/3 各左移1格(colX -100,tileWorldX 0→-100/100→0),ArrangeColumns 列压缩逻辑本身完全正确(非移植 bug,是 demo 场景结构 bug)。
## 教训
真实搭 Laya 游戏时场景层级/searchRoot 要保证组件能互相 findByName 到。
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-searchroot-must-cover-gamemanager)

---
id: decision-compare-scalar-field
kind: feature
unity_feature: compare-config 字段命名/类型——逻辑序号数组被误套 PPU/flipY 或被 SPATIAL_HINT 误判 missing_mapping
laya_impl: [凡 L1 纯函数返回逻辑序号/枚举/计数(非世界坐标):type=scalar + epsilon=1e-9 精确比, 绝不套 map-units-ppu/map-coordinate-system 的 PPU/flipY, 字段名避开 position/pos/scale/bound/vertex/velocity 等空间词(compare.mjs SPATIAL_HINT 正则会在配规则前拦截强判 missing_mapping)→ 用 survivorXs/survivorCount 而非 columnPositions]
category: decisions
status: verified
source: oracle-verified
verified_by: oracle-run-2026-06-16#ArrangeColumns
---
## 场景 / 问题
L1 列压缩 survivorXs 被比字段是逻辑列号序列(列号/数组索引,经 compactColumns 的 x-1 已是最终列号),不是空间像素坐标。
## 怎么实现 / 结论
- 必须 type=scalar 且 epsilon=1e-9 精确比,绝不能套 map-units-ppu/map-coordinate-system 的 PPU/flipY 转换(列号无 PPU、无 Y 翻转)。
- compare.mjs 的 SPATIAL_HINT 正则会把字段名含 position/pos/scale/bound/vertex/velocity 等的字段在配规则前拦截、强判 missing_mapping(即便 type=scalar 已配规则)→ L1 真值表里逻辑索引/计数数组字段命名要避开这些词(本卡用 survivorXs/survivorCount;若顺手叫 columnPositions 就会被误判)。
- 适用面:凡 L1 抽离纯函数返回的是逻辑序号/枚举/计数而非世界坐标,一律 scalar + 避空间词。
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-compare-index-array-scalar-field)

---
id: decision-preserve-quirk-identifiers
kind: feature
unity_feature: 移植纪律——源码拼错的公共标识符 / 故意不完整的方法 是契约不是疏漏
laya_impl: [拼错的公共标识符(Vars.canDestoryTiles)逐字保留,严禁顺手修正拼写(否则跨类引用与两端采集字段名全断裂), 故意保留的怪癖(RestartVariables 只重置 8/12 字段、Menus 重开局依赖 mode 留存)不得补全]
category: decisions
status: guessed
source: inferred
---
## 场景 / 问题
源码里拼错的公共标识符(ColorBlock Vars.canDestoryTiles,被 NearbyTilesWithSameColor.cs:22/23/62 原样引用)与故意不完整的方法。
## 怎么实现 / 结论
- 拼错的公共标识符必须逐字保留,严禁顺手修正拼写,否则跨类引用与 Unity/Laya 两端对照采集的字段名全部断裂。
- 同类怪癖如 Vars.RestartVariables() 只重置 8/12 字段(故意保留 currentMenu/mode/numberOfTiles/restart,Menus 重开局依赖 mode 留存)是契约不是疏漏,不得补全。
- 复核 Vars 卡时验证成立。
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-preserve-source-quirk-identifiers)
