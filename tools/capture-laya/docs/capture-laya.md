# capture-laya

**名称** LayaAir 端逐帧行为采集:在 **Laya 真实运行时**里喂同样输入、跑同样帧数,导出与 `oracle.json` 结构完全一致的 `laya.json`。

**用法** `node tools/capture-laya/capture-laya.mjs --probe probe-config.json --out laya.json (--url <Laya构建页面地址> | --module <bundle.mjs>) [--laya-version 3.x] [--timeout 300]`

**说明** 复刻的目标是「在 LayaAir 里的行为」,所以默认方式是 `--url`:Playwright 无界面浏览器加载 Laya 构建页面,页面内 `window.__runCapture` 在真 Laya 引擎(数学库/向量/定时/浮点)里固定步长驱动采集。**`--module` 裸 Node 是临时退路**(Laya 运行时起不来时用):跑的是孤立移植逻辑、不是 Laya 引擎实现,输出 `meta.degraded=true`,**不当已验证**。集成步骤(每个 Laya 项目一次):把 `harness/capture-harness.ts` 复制进项目 `src/capture/`,写 `capture-entry.ts` 实例化目标类并 `registerCaptureTarget(factory)`,构建后即可被本工具驱动。

**输入** 与 capture-unity 同一份 `probe-config.json`(用其中 fields/frames/determinism/singleStep 四项;`fields` 路径按移植后的 TypeScript 成员名解析,通常与 C# 同名)。

**输出** `laya.json`:`{meta:{captureTool,runtime,degraded?,determinism,layaVersion,capturedAt}, frames:[{frame,time,fields}]}`,帧结构与 Unity 端逐字段对齐。

**退出码** `0` 成功;`1` 缺参/无 playwright/页面无 harness/模块契约不符。

**确定性** 固定时间步手动推进(不靠浏览器 requestAnimationFrame)+ LCG 锁 `Math.random`;同输入同输出。E1 几何数值直接读;E2 最终像素不走本工具(LayaAir 预览/构建真渲染后截图半自动比对,或进人工清单)。

**示例**
```
npx http-server D:/LayaProj/bin -p 8000          # 起静态服务(或 Laya IDE 预览)
node tools/capture-laya/capture-laya.mjs --probe reports/probe-FooController.json --out reports/laya.json --url http://localhost:8000/index.html
```

**失败场景**
- 页面没有 `__runCapture` → harness 未集成或未构建进 bundle,按文件头集成步骤检查;
- 用了 `setTimeout`/浏览器回调驱动的移植代码在固定步长下行为不同 → 这正是要暴露的问题:改用 `Laya.timer` 并受 step 驱动(见知识库 [[feat-coroutine-delay]]);
- `--module` 模式过了、`--url` 模式不过 → 典型的「裸 Node 真值是假的」案例,以 Laya 运行时结果为准。

**版本** 1.0.0 — 初版(2026-06-11)。
