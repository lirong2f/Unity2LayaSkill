# 验证矩阵(§5 标准流程资产 —— 技能直接查表,智能体不临场设计验证方案)

## 代码类型 × 验证层(✅必跑 ○视情况 —不适用)

| 代码类型 | L0 静态/结构 | L1 单元/纯值 | L2 时序/逐帧 | L3 集成/端到端 | L4 感知/人工 | 默认 lane |
|---|---|---|---|---|---|---|
| A 纯算法/纯逻辑 | ✅ | ✅ | — | — | — | auto |
| B 有状态逻辑组件 | ✅ | ✅ | ✅ | ○ | — | auto |
| C 帧驱动/协程 | ✅ | ○ | ✅ | ✅ | — | auto |
| D 物理依赖 | ✅ | — | ✅*锁步长 | ○ | — | auto(条件:确定性可锁) |
| E1 渲染几何数据(处理器侧) | ✅ | ○ | ✅ | ○ | — | auto(顶点/矩阵真值) |
| E2 纯显卡/感知渲染 | ✅ | — | — | — | ✅ | human / semi-auto(有参考图时) |
| F 音频/输入/交互 | ✅ | — | ○ | ○ | ✅ | human |
| G 编辑器工具/平台接口 | ✅ | — | — | ○ | ✅ | skip(默认不移植;要移则 human) |

**铁律:低层不过,不验高层。失败止于最低层并立即定位。**

## 每层的执行配方(预写死,复刻时直接套用)

### L0 静态/结构(全类型必跑,最便宜)
- 配方: TypeScript 编译通过 → 公开接口签名与卡上 `publicApi` 对齐 → 可追溯注释齐全(`// ported from <文件>:<行> @upstream <commit>`)
- **标准门禁命令(ColorBlock 项目,2026-06-12 钉死,检测员一律原样跑)**:
  `npx tsc --noEmit --target es2017 --module es6 --moduleResolution node --experimentalDecorators --skipLibCheck --strictNullChecks false --ignoreDeprecations 6.0 "<卡output绝对路径>" "<Laya项目>/engine/types/LayaAir.d.ts"`
  - `--strictNullChecks false`:对齐 Laya 项目 tsconfig(产品真实编译环境),TS6 CLI 默认 ON 会产生项目里不存在的假错
  - `--ignoreDeprecations 6.0`:TS6 对 moduleResolution=node 的弃用报错(TS5107),与被检代码无关
  - 显式传文件 → 项目 tsconfig 被忽略,以上开关必须显式给齐;复刻员自验与门禁同命令,杜绝「我这边编译过了」口径漂移
- 判据: 编译零错;签名缺一即败
- 失败定位: 编译错误行 / 缺失的签名名

### L1 单元/纯值(A/B)
- 配方: 同输入比单次输出值。A 类优先 `dotnet test` 抽离跑 C# 原版取真值(env 里 dotnet 降级时回退运行模式采集);Laya 端直接调用移植函数
- 采集: `frames=1`,fields=函数返回值/输出字段;容差 `epsilon=1e-4`
- 判据: compare verdict=pass

### L2 时序/逐帧(B/C/D/E1)
- 配方: capture-unity(tick 按卡:Update/FixedUpdate)+ capture-laya 同 determinism(fixedDelta=0.0166667, seed=12345)跑 120 帧
- E1 字段示例: `targetMesh.vertices`、`transform.localToWorldMatrix`(数值进文件、带容差对比,字段从「一个数」变「一串数」而已)
- D 类前置: 锁 `Time.fixedDeltaTime`,tick=FixedUpdate,确认无多线程物理
- 判据按卡上 `judge` 字段换挡(混沌/迭代系统,§6):
  - `per-frame` 默认逐帧容差
  - `single-step` 喂两端完全相同的上一帧状态只比下一步(probe-config 加 `singleStep:true`)
  - `short-window` 只严格比前 N 帧(compare-config 截短 frames)
  - `statistical` 比能量/总长/包围盒/顶点云分布等统计量(采集字段改为统计量本身)
- 失败定位: compare 的 firstDivergence(帧+字段)

### L3 集成/端到端(C,及 F 可脚本部分)
- 配方: 多模块协作场景脚本化跑通(Laya 端 demo 场景 + Playwright 驱动),观察聚合输出字段
- 判据: 场景无报错跑完 + 关键聚合字段在容差内

### L4 感知/人工(E2/F/G)
- 配方: gen-human-checklist 生成结构化清单;有参考媒体的 E2 项给半自动辅助(Playwright 截 5 帧与参考图像素比对,仅供参考)
- 判据: 人逐条签收,清单全绿

## 路由速查(lane 由 代码类型允许度 × 环境/材料 共同决定)
- 环境 `unity.status != ok` → 本可 auto 的卡降 `blocked`(缺料挂起,**不标 human**)
- 环境 `laya.pixelRenderAuto = false` → E2 卡从 semi-auto 降 human
- `lane` 与验证结果正交:`auto + verify_failed` = 自动道上没过,不是「需要人工」
