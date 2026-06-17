---
id: map-coordinate-system
kind: feature
unity_feature: 坐标系(左手系、纵轴向上、单位米)
laya_impl: [3D:Laya.Vector3 同为左手系纵轴向上, 2D:屏幕坐标系纵轴向下]
category: math
status: guessed
source: laya-types
links: [map-units-ppu]
---
## 怎么实现
Unity 与 LayaAir 3D 同为左手系、纵轴向上 —— 3D 数据通常**不需要**翻纵轴;LayaAir 2D(Sprite/UI)是屏幕坐标系、纵轴向下 —— 2D 移植才需要纵轴取负。
## 步骤 / 坑
- 先判断目标是 Laya 3D 还是 2D:**2D 才纵轴取负**;3D 盲翻纵轴会制造假差异
- compare-config.json 的 `flipY` 按这里的结论配,并在本条目挂真值证据后才算「已验证」
- 旋转方向与手性绑定:若该字段确实翻了轴,旋转角/四元数对应分量须同步翻号(见 compare 文档)
## 示例
2D: Unity (1, 2, 0) → Laya node.pos(1*PPU, -2*PPU) ;3D: Unity (1,2,3) → Laya.Vector3(1,2,3)(再乘单位缩放,见 [[map-units-ppu]])
## 历史
- 2026-06-11 初建(guessed, 来源=laya-types):3D/2D 两支结论待真值各验一次

---
id: map-units-ppu
kind: feature
unity_feature: 长度单位(米)
laya_impl: [3D:米(一致, 缩放=1), 2D:像素(乘 PPU 缩放系数)]
category: math
status: guessed
source: laya-types
links: [map-coordinate-system]
---
## 怎么实现
Laya 3D 单位与 Unity 一致(缩放 1);Laya 2D 用像素,须定一个每米像素数(PPU,常用 100)全程统一。
## 步骤 / 坑
- PPU 一旦定下,采集、对比、移植代码三处必须同一个值(写进 compare-config.json 的 `ppu`)
- 速度/加速度等导出量同样要乘 PPU(它们是「长度/时间」量纲)
## 示例
PPU=100: Unity 速度 1.5 m/s → Laya 150 px/s
## 历史
- 2026-06-11 初建(guessed, 来源=laya-types)

---
id: map-vector3
kind: api
unity: UnityEngine.Vector3
laya: Laya.Vector3
category: math
status: guessed
source: laya-types
links: [map-coordinate-system, map-units-ppu]
---
## 对应
字段名一致(x,y,z);Laya.Vector3 是类(引用语义),Unity Vector3 是结构体(值语义)!
## 坑
- **值语义陷阱**:C# `var b = a;` 是拷贝,TS 里是引用 —— 凡 C# 里依赖结构体拷贝的代码,移植时必须显式 `clone()`,否则状态被悄悄共享(这类错对比能抓到,但根因难找,先记在这)
- 静态方法集不同:Unity 的 `Vector3.Lerp/Slerp/Cross` 在 Laya 多为静态方法且**结果经 out 参数返回**(`Laya.Vector3.lerp(a,b,t,out)`),查 LayaAir.d.ts 签名再用
- 2D 场景纵轴方向见 [[map-coordinate-system]]
## 示例
Unity: `var v = a; v.x += 1;`(a 不变) → Laya: `const v = a.clone(); v.x += 1;`
## 历史
- 2026-06-11 初建(guessed, 来源=laya-types):值语义坑来自 C#/TS 语言差异(确定),接口对应待真值验证

---
id: feat-int-division
kind: feature
unity_feature: C# 整数除法 int/int(向零截断)
laya_impl: [Math.trunc(a/b), 正数域可用 Math.floor(captureBoard.mts 实践)]
category: math
status: guessed
source: unity-source
---
## 怎么实现
C# 的 int/int 是整数除法(向零截断),TS 的 / 是浮点除,必须显式截断,否则奇数行列时棋盘坐标与 Unity 对不上。
## 坑
- 精确语义是向零截断 = Math.trunc;Math.floor 仅在非负数域等价。行列数恒为正所以实践用 floor 没出错,入库统一写 Math.trunc。
## 示例
numberOfRows/2(C# int)→ Math.trunc(numberOfRows/2)
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-int-division)

---
id: feat-random-range-int
kind: feature
unity_feature: UnityEngine.Random.Range(int,int)(上界排除)
laya_impl: [Math.floor(Math.random()*n)(n 非负域 floor==trunc), 跨引擎 RNG 不可对齐:依赖随机索引的映射抽纯函数 test-export, 随机路径只验区间不变量 0<=v<n]
category: math
status: verified
source: inferred
verified_by: oracles/TileColor-core/l1-table/capture.json invariantResult
---
## 怎么实现
Random.Range(int,int) 上界排除 → Math.floor(Math.random()*n)。注意 float 重载 Random.Range(float,float) 上界包含,勿混淆。
## 坑
- 跨引擎 RNG 序列不可对齐(Unity Random 与 JS Math.random 无法对齐 seed)→ auto 验证必须解耦随机:把依赖随机索引的映射抽成纯函数 test-export(如 TileColor.colorForIndex),随机路径只验区间不变量 0<=v<n。
## 示例
Random.Range(0,n) → Math.floor(Math.random()*n);实证:color∈{3,4,5} 各 100000 次 onStart 采样全为整数且 0<=v<n、distinctValues 恰 [0..n-1]、上界从未出现、违例 0;colorForIndex 真值表 vs dotnet compare verdict=pass(maxShift=0)
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-random-range-int, cand-random-range-int-verified)

---
id: feat-float32-fround
kind: feature
unity_feature: C# float(float32)逐帧累加的帧状态机
laya_impl: [常量先量化 const STEP=Math.fround(0.07), 每步 s=Math.fround(s±STEP)(IEEE 正确舍入, 等价 C# float 加法, 无双重舍入)]
category: math
status: guessed
source: inferred
---
## 怎么实现
C# float32 逐帧累加 → TS 逐位镜像:常量先 Math.fround 量化,每步 fround(s±STEP)。原理:两 float32 之和在 double 中精确可表示,fround 即 IEEE 正确舍入,等价 C# float 加法,无双重舍入。
## 坑
- 不用 fround 用纯 double,阈值(>=1/<=0)附近会差 ±1 帧导致 L2 逐帧比对失败。
- 实测(PlayButtonOptions scale 状态机):up 相 15 步 0.07→0.98→1.0499999523;down 相第 15 步残差 +4.47e-8>0 致第 16 步落 -0.0699999556(短暂负值)。
## 示例
const STEP=Math.fround(0.07); scale=Math.fround(scale+STEP)
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-float32-fround-mirror)

---
id: feat-screen-to-world
kind: feature
unity_feature: Camera.main.ScreenToWorldPoint(屏幕坐标→世界坐标,如飘字落点)
laya_impl: [Laya 2D 无透视相机, 调用方直接传 Laya 舞台点击坐标(stage.mouseX/Y), 飘字挂场景坐标系原位, 观感留 -ui 卡 L4 人工核对]
category: math
status: guessed
source: inferred
---
## 怎么实现
Camera.main.ScreenToWorldPoint(x,y,z) 把 Input.mousePosition 转世界坐标(Score 飘字落点)→ Laya 2D 无透视相机,调用方直接传 Laya 舞台点击坐标,飘字挂场景坐标系原位。kb-query --unity Camera.main exit 2(库无)。
## 坑
- 坐标系:Unity 屏幕坐标 y 向上(左下原点),Laya 舞台 y 向下(左上原点)→ 若 ui 卡发现落点上下镜像,先查这一层。
- 落点观感一致性留 -ui 卡 L4 人工核对(偏差 ≤ 一个方块尺寸)。
- 另:Resources.Load('ScoreTxt') TextMesh 预制 Laya 无对应资产 → new Laya.Text + 节点名 'score'(tag 等效,Menus.ClearTheScene 按同名清场)代替,字号/颜色/上浮归 ui 卡。
## 示例
Camera.main.ScreenToWorldPoint(new Vector3(Input.mousePosition.x, y, 9)) → 直接用 Laya.stage.mouseX/mouseY
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-screen-to-world-2d-scoretxt)

---
id: feat-worldpos-setparent
kind: feature
unity_feature: Transform.position(世界坐标)赋值后再 transform.parent=p(setParent 保世界坐标)
laya_impl: [node.pos(局部坐标) + parent.addChild(node)(addChild 保局部坐标), 仅当目标父节点变换恒等(原点、无缩放旋转)时数值等价, 否则显式做 世界→局部 换算]
category: math
status: guessed
source: inferred
---
## 怎么实现
Unity 先设 transform.position(世界)再 setParent:挂父时 Unity 反算 localPosition 保世界位置不变;Laya 先 pos()(局部)再 addChild:挂父不做任何换算。两者数值等价当且仅当目标父节点变换为恒等(原点、无缩放旋转)。
## 坑
- 照抄先定位后挂父时序前必须核实父容器变换恒等(ColorBlock 列容器由 CreateTiles.Init 创建在 (0,0) 且时间模式不位移,等价成立)。
- 父节点会动的场合(ArrangeColumns 移列后)须显式做 世界→局部 换算,否则补块落点整体偏移(亦见 feat-column-container-logical-coord)。待 L3 运行时批以列子块坐标日志实证后升级。
## 示例
t.position=worldPos; t.parent=col → node.pos(localX,localY); col.addChild(node)(父恒等时 local==world)
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-worldpos-setparent-local-equiv)

---
id: feat-column-container-logical-coord
kind: feature
unity_feature: 列容器移动(column.position)后子 tile 的逻辑坐标与视觉坐标一致性(Unity 用世界坐标,OverlapCircle 取世界坐标)
laya_impl: [getLogicalPos 累加父链 logicalPos、setLogicalPos 减父链(对称),使 tile 世界逻辑=自身+父位移、与视觉一致, 一处修 CreateTiles 共享函数即覆盖泛洪/列压缩/下落所有用坐标的卡]
category: math
status: verified
source: inferred
verified_by: demo-2026-06-16#column-coord-fix
---
## 怎么实现
Unity 用世界坐标(column.position 移动则 tile 世界跟随,OverlapCircle 取世界坐标);移植引入 column 容器+tile 局部坐标建棋盘,破坏了 tile 逻辑坐标=世界坐标 假设。修:getLogicalPos 累加父链 logicalPos、setLogicalPos 减父链(对称),使 tile 世界逻辑=自身+父位移、与视觉一致;一处修 CreateTiles 共享函数即覆盖 NearbyTilesWithSameColor(泛洪)/ArrangeColumns/Move(下落)所有用坐标的卡。
## 坑
- 真实 bug(可玩 demo+用户实测抓到,L1 纯函数与 L3 他证均未覆盖!):ArrangeColumns 列压缩移动 column 容器,tile 视觉随父左移,但 getLogicalPos(tile) 只返回 tile 自身 logicalPos(原列号)不含 column 位移 → 泛洪 findTileAt 用的逻辑坐标与视觉错位一格 → 列压缩后再点击消除不完整(用户报告有时候消不干净)。
- 教训:纯函数 L1+简单布局 L3 他证(combo=3)未覆盖列压缩后再点击这类复杂状态,可玩 demo 端到端+真实玩才暴露 —— 验证有覆盖度局限,真实运行不可替代。
## 示例
修后:列压缩后视觉=逻辑、再点击泛洪期望6=实际6、回归 13/13
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-column-container-logical-coord)
