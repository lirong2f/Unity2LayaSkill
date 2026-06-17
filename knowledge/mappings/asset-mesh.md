---
id: asset-mesh-vertex
kind: feature
unity_feature: Unity Mesh 顶点属性(Position/Normal/Tangent/Color/UV0/UV1)
laya_impl: [Laya .lm 单个交错顶点缓冲;vbDeclaration 字符串声明布局, token 与字节:POSITION(12)/NORMAL(12)/TANGENT(16)/COLOR(16=RGBA各float32)/UV(8)/UV1(8), 可逐项剥离(IgnoreVerticesNormal/Color/UV/Tangent)只 POSITION 必有, X 翻转 + UV 取 1-v(见 asset-coordinate-system)]
category: asset-mesh
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity Mesh 的各顶点流翻译成 Laya .lm 的一个交错顶点缓冲。存在哪些流由 vbDeclaration 声明,运行时据此算 stride。对应关系:mesh.vertices→POSITION、mesh.normals→NORMAL、mesh.tangents→TANGENT(Vector4)、mesh.colors→COLOR、mesh.uv→UV、mesh.uv2→UV1。每顶点按声明顺序交错写出。坐标转换见 [[asset-coordinate-system]]。
## 坑 / 边界
- COLOR 是裸 float32×4(16 字节),不是 RGBA8 压缩——顶点色体积偏大。
- 静态网格的 UV1 只看 uv2 是否存在、无剥离开关;蒙皮网格的 UV1 受 IgnoreVerticesUV 控制——两条路对 UV1 门控不一致。
- .lm 头是 magic `LAYAMODEL:0501`,其后是内容信息区/段落区/字符区/网格区/子网格区/VB/IB 的二进制分区。
## 示例
Unity 角色网格(有法线/切线/UV/骨骼)→ vbDeclaration = `POSITION,NORMAL,TANGENT,UV,BLENDWEIGHT,BLENDINDICES`。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-mesh-skin
kind: feature
unity_feature: Unity 蒙皮(BoneWeight:weight0-3 + boneIndex0-3,全局骨骼下标)
laya_impl: [Laya VB 内 BLENDWEIGHT(Float32×4)+ BLENDINDICES(Uint8×4 局部下标)+ 每绘制组一张 boneDic(局部→全局), 每绘制调用 ≤24 骨骼;超出按三角形贪心拆分绘制组, 跨组的顶点会被复制一份(导出顶点数可能多于 Unity 原始数)]
category: asset-mesh
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity 的全局骨骼索引蒙皮翻译成 Laya 的「分绘制组 + 局部骨骼表」结构。每绘制组上限 24 骨骼(MaxBoneCount=24)。按子网格遍历三角形,把骨骼集合贪心并入绘制组(≤24 则扩组,否则新建组);同一顶点被分到不同组时**复制一份**,其 boneIndex 改写成该组局部表下标。每组写一张 boneDic(局部→全局,ushort 数组)。
## 坑 / 边界
- 导出顶点数 > Unity 原始顶点数(因跨组复制)——移植对比不能按顶点数相等校验。
- 局部索引压成 byte(≤24 安全),全局骨骼用 ushort,单网格全局骨骼上限 65535。
## 示例
Unity 角色网格引用 85 根骨骼、原始 18727 顶点 → 拆多个 ≤24 骨骼绘制组,导出 19629 顶点(+902 复制顶点)。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-mesh-submesh
kind: feature
unity_feature: Unity 子网格(mesh.subMeshCount,多材质槽各一段索引)
laya_impl: [Laya SUBMESH 索引区间(每子网格记 ibStart/ibLength + drawCount 个绘制组), 索引格式:仅当 indexFormat=UInt32 且顶点>65535 才用 UInt32 否则 UInt16]
category: asset-mesh
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity 一个网格挂多材质时有多个子网格,每个子网格翻译成 Laya 一个 SUBMESH 块(记 ibStart/ibLength,内含若干绘制组)。运行时按区间分材质绘制。静态网格 drawCount=1;蒙皮网格 drawCount=该子网格的骨骼绘制组数。
## 坑 / 边界
- 索引格式判定是「且」关系:UInt32 格式但顶点 ≤65535 仍写 UInt16。
## 示例
Unity 挂 2 材质的网格 → Laya 2 段 SUBMESH 索引区间,各对应一个材质槽。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-mesh-bindpose
kind: feature
unity_feature: Unity mesh.bindposes(蒙皮绑定姿势矩阵数组)
laya_impl: [Laya inverseGlobalBindPoses(每骨骼 16 个 float), 左右手变换:取逆→transpose 后 TRS 分解→position.x/quaternion.x/quaternion.w 取反→归一化重组→再取逆]
category: asset-mesh
status: guessed
source: unity-source
---
## 对应 / 怎么翻译
Unity bindpose 翻译成 Laya inverseGlobalBindPoses,需做左右手等价变换:对每个 bindpose 取逆、transpose 后分解出 scale/quat/position、对 position.x 和 quaternion 的 x/w 取反(y/z/缩放不变)、归一化后 TRS 重组、再取逆,最后按 m[0..15] 写 16 个 float。原理同 X 镜像(见 [[asset-coordinate-system]])。
## 坑 / 边界
- 比顶点多了「取逆→分解→翻转→重组→再取逆」五步,漏掉 transpose 或两次取逆顺序错会导致骨骼朝向乱。
## 示例
某骨骼 bindpose 分解得 position (1,2,3) → 翻转 (-1,2,3);quaternion (qx,qy,qz,qw) → (-qx,qy,qz,-qw) 再归一化。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-mesh-unsupported
kind: feature
unity_feature: Unity BlendShape 形变 / UV2-7(uv3..uv8)/ 网格几何压缩量化
laya_impl: [Laya 无对应:全部不翻译, BlendShape 形变动画丢失;只取 uv 与 uv2(UV2-7 忽略);顶点一律裸 float32 无量化]
category: asset-mesh
status: guessed
source: unity-analysis
---
## 对应 / 边界(不能翻译什么)
- **BlendShape(形变/表情动画)→ Laya 无对应**:完全不读取,移植时需在 Unity 端烘焙,或改用骨骼/额外网格替代。
- **UV2-7(uv3..uv8)→ 无对应**:只翻译 uv(→UV)与 uv2(→UV1),其余 UV 通道忽略。
- **几何压缩/量化 → 无对应**:Laya .lm 顶点恒为 float32,无量化压缩空间(Unity 的 Mesh Compression 在读出阶段已解包,不影响 .lm)。
## 坑 / 边界
- 依赖 .lm 体积优化的项目要知道:顶点恒 float32,没有量化压缩。
## 示例
带 50 个 BlendShape 的脸部网格 → 导出后只有基础形状、表情全丢;含 uv3 的网格 uv3 被忽略。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)

---
id: asset-mesh-simplify
kind: feature
unity_feature: Unity Mesh 减面(顶点超限,主要是粒子系统 mesh)
laya_impl: [Laya 减面后的 Mesh(QEM 二次误差度量优先;否则均匀抽取整三角形兜底), 与 Unity LODGroup 无关;普通网格默认不简化]
category: asset-mesh
status: guessed
source: unity-analysis
---
## 对应 / 怎么翻译
这是导出工具自带的减面能力(非 Unity LODGroup 导入),主要给粒子网格超限兜底:装了 UnityMeshSimplifier 包且开宏则走 QEM 高质量减面,否则按比例均匀抽取整三角形(保拓扑、质量低)。普通网格导出默认不简化。
## 坑 / 边界
- 与 Unity 的 LOD 系统无关;两个编译宏默认未开,导出面板看不到该开关。
## 示例
粒子 mesh 目标 28 顶点、质量 0.7 → 实际目标 ceil(28/0.7)=40 顶点。
## 历史
- 2026-06-17 从 LayaAir 官方 Unity 导出插件 v1.1.7 源码+文档提炼入库(Unity→Laya 资产对应字典)
