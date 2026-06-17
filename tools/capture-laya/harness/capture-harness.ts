/**
 * capture-harness.ts — Laya 端行为采集 harness(模板,复制进 LayaAir 项目 src/ 下)
 *
 * 设计(§6):在 LayaAir 自带运行时里跑(经 Laya IDE/命令行构建后浏览器加载,Playwright 驱动),
 * 不是裸 Node.js —— 这样用的才是 Laya 的引擎实现(数学库/向量/定时/浮点行为)。
 * 确定性:固定步长手动推进(不靠浏览器不定帧回调)+ 锁随机种子。
 * 契约:输出与 capture-unity 完全同构的帧数组 [{frame,time,fields}]。
 *
 * 集成步骤(每个 Laya 项目做一次):
 *   1. 把本文件复制到 Laya 项目 src/capture/ 下;
 *   2. 写一个 capture-entry.ts:按移植用例卡实例化目标类,实现 CaptureTarget 接口;
 *   3. 构建后页面上 window.__runCapture 即就绪,capture-laya.mjs 会调它。
 */

export interface CaptureConfig {
  frames: number;
  fields: string[];                  // 与 Unity 探针同一组字段路径
  determinism: { fixedDelta: number; seed: number };
  singleStep?: boolean;              // 单步验证:每帧由外部喂统一上一帧状态(混沌系统判据)
}

export interface CaptureTarget {
  /** 固定步长推进一帧(对应卡上的 tick 契约,如 Tick(dt)/Update 翻译后的入口) */
  step(dt: number): void;
  /** 可选:单步模式下,把两端共同的上一帧状态灌进来 */
  loadState?(state: unknown): void;
  /** 被反射读取的宿主对象(字段路径从它出发解析) */
  readonly host: object;
}

/** 锁随机种子:确定性 LCG 替换 Math.random(Laya 内部取随机也走它) */
export function lockRandom(seed: number): void {
  let s = seed >>> 0;
  Math.random = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 字段路径解析:与 Unity 探针对称("velocity"、"mesh.vertices"、"owner._state")
 *  扁平 key 优先:host 上与探针字段名逐字相同的 key(含 "static:…" 前缀)直接命中 */
function readPath(root: object, pathExpr: string): unknown {
  const flat = (root as Record<string, unknown>)[pathExpr];
  if (flat !== undefined) return serialize(typeof flat === "function" ? (flat as () => unknown).call(root) : flat);
  let cur: unknown = root;
  for (const seg of pathExpr.split(".")) {
    if (cur == null) return null;
    cur = (cur as Record<string, unknown>)[seg];
    if (typeof cur === "function") cur = (cur as () => unknown).call(root);
  }
  return serialize(cur);
}

/** 数值化:Laya.Vector3 等对象 → 数组;TypedArray → 数组;保持与 Unity 端 JSON 同构 */
function serialize(v: unknown): unknown {
  if (v == null || typeof v === "number" || typeof v === "boolean" || typeof v === "string") return v;
  if (ArrayBuffer.isView(v)) return Array.from(v as unknown as ArrayLike<number>);
  if (Array.isArray(v)) return v.map(serialize);
  const o = v as Record<string, unknown>;
  // Vector2/3/4 / Quaternion 形状的对象 → [x,y,z,w]
  if (typeof o.x === "number") {
    const out = [o.x as number];
    if (typeof o.y === "number") out.push(o.y as number);
    if (typeof o.z === "number") out.push(o.z as number);
    if (typeof o.w === "number") out.push(o.w as number);
    return out;
  }
  if (o.elements && ArrayBuffer.isView(o.elements)) return Array.from(o.elements as unknown as ArrayLike<number>); // Laya.Matrix4x4
  return JSON.parse(JSON.stringify(o));
}

export interface Frame { frame: number; time: number; fields: Record<string, unknown> }

/** 核心采集循环:固定步长驱动 N 帧,逐帧读字段 */
export function runCapture(target: CaptureTarget, cfg: CaptureConfig, states?: unknown[]): Frame[] {
  lockRandom(cfg.determinism.seed);
  const frames: Frame[] = [];
  let time = 0;
  for (let i = 0; i < cfg.frames; i++) {
    if (cfg.singleStep && states && target.loadState) target.loadState(states[i]); // 隔离累积误差
    target.step(cfg.determinism.fixedDelta);
    time += cfg.determinism.fixedDelta;
    const fields: Record<string, unknown> = {};
    for (const f of cfg.fields) fields[f] = readPath(target.host, f);
    frames.push({ frame: i, time, fields });
  }
  return frames;
}

/** 浏览器侧入口:capture-entry.ts 调 registerCaptureTarget 注册工厂,Playwright 调 window.__runCapture */
declare global {
  interface Window {
    __captureTargetFactory?: (cfg: CaptureConfig) => CaptureTarget | Promise<CaptureTarget>;
    __runCapture?: (cfg: CaptureConfig) => Promise<Frame[]>;
  }
}
export function registerCaptureTarget(factory: (cfg: CaptureConfig) => CaptureTarget | Promise<CaptureTarget>): void {
  if (typeof window === "undefined") return;
  window.__captureTargetFactory = factory;
  window.__runCapture = async (cfg: CaptureConfig) => runCapture(await factory(cfg), cfg);
}
