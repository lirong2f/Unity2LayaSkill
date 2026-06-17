#!/usr/bin/env node
// code-scan — 解析 + 分类 C# 源码(确定性信号提取;最终归类由剖析员拍板)
// 解析手段:结构化正则(无 Roslyn 依赖时的退化方案,§4);抽取类型/基类/生命周期/协程/引用信号/公开接口/依赖边
// 用法: node code-scan.mjs --src <C#源码目录> [--out reports/port-manifest.raw.json] [--root <仓库根>]
import path from 'node:path';
import { parseArgs, readText, writeJson, walk, info, fail, exists } from '../_lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
if (!args.src) fail('用法: --src <C#源码目录> [--out reports/port-manifest.raw.json]');
if (!exists(args.src)) fail(`源码目录不存在: ${args.src}(对照 porting-task.yaml 的 unity.src;port-doctor 应已拦下这种硬问题)`);
const outFile = args.out || path.join(args.root || process.cwd(), 'reports', 'port-manifest.raw.json');

const files = walk(args.src, ['.cs']);
if (!files.length) fail(`目录里没有 .cs 文件: ${args.src}`);

/* ---------- 粗清洗:去注释与字符串字面量(避免误报信号) ---------- */
function clean(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ')
    .replace(/@"(?:[^"]|"")*"/g, '""')
    .replace(/"(?:[^"\\\n]|\\.)*"/g, '""');
}

/* ---------- 引用信号词典(→ 代码类型证据) ---------- */
const SIGNALS = {
  editor:   /\bUnityEditor\b|\[CustomEditor|\[MenuItem|EditorWindow|EditorGUILayout/,
  renderGpu:/\bShader\b|\bMaterial\b|ParticleSystem|LineRenderer|TrailRenderer|RenderTexture|CommandBuffer|Graphics\.|OnRenderImage|MaterialPropertyBlock/,
  meshCpu:  /\bMesh\b|\.vertices\b|\.normals\b|\.triangles\b|SkinnedMeshRenderer|bindposes|boneWeights|RecalculateNormals/,
  physics:  /\bRigidbody\b|\bCollider\b|\bJoint\b|Physics\.|OnCollision|OnTrigger|WheelCollider|ArticulationBody/,
  audio:    /\bAudioSource\b|\bAudioClip\b|AudioListener/,
  input:    /\bInput\.|InputSystem|\bTouch\b|EventSystem|IPointer\w+Handler/,
  network:  /UnityWebRequest|\bSocket\b|HttpClient|System\.IO\.File/,
  coroutine:/\bIEnumerator\b[\s\S]{0,400}?\byield\b|\byield return\b/,
  frame:    /\bvoid\s+(Update|FixedUpdate|LateUpdate)\s*\(/,
  transform:/\btransform\.|localToWorldMatrix|TransformPoint|\bQuaternion\b|\bVector[23]\b/,
};
const LIFECYCLE = /\b(void|IEnumerator)\s+(Awake|Start|OnEnable|OnDisable|OnDestroy|Update|FixedUpdate|LateUpdate|OnValidate|Reset)\s*\(/g;

/* ---------- 逐文件抽取类型 ---------- */
const types = [];
const typeBodies = new Map(); // fullName → 类型体(依赖边按类型体算,别把同文件邻居误判成依赖)
for (const file of files) {
  const raw = readText(file);
  const code = clean(raw);
  const ns = (code.match(/\bnamespace\s+([\w.]+)/) || [])[1] || '';
  const typeRe = /\b(?:public|internal|private|protected)?\s*(?:abstract|sealed|static|partial)?\s*(class|struct|interface|enum)\s+(\w+)(?:<[^>]*>)?\s*(?::\s*([^{]+))?\{/g;
  let m;
  while ((m = typeRe.exec(code))) {
    const [, kindKw, name, basesRaw] = m;
    // 类型体:从声明处往后取到文件尾(粗粒度;同文件多类型时信号可能串扰 → 文档已声明此边界,剖析员复核)
    const bodyStart = m.index;
    const nextIdx = code.slice(typeRe.lastIndex).search(typeRe.source ? /\b(?:class|struct|interface|enum)\s+\w/ : /$^/);
    const body = nextIdx === -1 ? code.slice(bodyStart) : code.slice(bodyStart, typeRe.lastIndex + nextIdx);
    const bases = (basesRaw || '').split(',').map(s => s.trim()).filter(Boolean);
    const lifecycle = [...body.matchAll(LIFECYCLE)].map(x => x[2]);
    const signals = {};
    for (const [k, re] of Object.entries(SIGNALS)) signals[k] = re.test(body);
    signals.usesUnityEngine = /\bUnityEngine\b|\bMonoBehaviour\b/.test(body) || bases.includes('MonoBehaviour');
    // 公开接口签名(方法 + 属性,粗抽取)
    const publicApi = [
      ...[...body.matchAll(/\bpublic\s+(?:static\s+|override\s+|virtual\s+|async\s+)*([\w<>\[\],.]+)\s+(\w+)\s*\(([^)]*)\)/g)]
        .filter(x => !['if', 'for', 'while', 'switch', 'class', 'struct'].includes(x[2]))
        .map(x => `${x[1]} ${x[2]}(${x[3].trim()})`),
      ...[...body.matchAll(/\bpublic\s+(?:static\s+)?([\w<>\[\],.]+)\s+(\w+)\s*\{\s*get/g)]
        .map(x => `${x[1]} ${x[2]} { get }`),
    ].slice(0, 50);
    const fullName = ns ? `${ns}.${name}` : name;
    typeBodies.set(fullName, body);
    types.push({
      file: path.relative(args.src, file).replace(/\\/g, '/'),
      namespace: ns, kind: kindKw, name, fullName,
      bases, isMonoBehaviour: bases.includes('MonoBehaviour'),
      lifecycle: [...new Set(lifecycle)],
      hasCoroutine: signals.coroutine, signals, publicApi,
    });
  }
}

/* ---------- 依赖边:类型体内出现的其它工程内类型名 ---------- */
const nameSet = new Set(types.map(t => t.name));
for (const t of types) {
  const body = typeBodies.get(t.fullName) || '';
  t.dependsOn = [...nameSet].filter(n => n !== t.name && new RegExp(`\\b${n}\\b`).test(body));
}

/* ---------- 分类建议(确定性规则;灰色地带留给剖析员) ---------- */
function suggest(t) {
  const s = t.signals;
  if (s.editor) return { type: 'G', why: '引用 UnityEditor → 编辑器工具' };
  if (s.audio || s.input) return { type: 'F', why: '音频/输入交互' };
  if (s.physics) return { type: 'D', why: '物理依赖(须锁步长才条件自动)' };
  if (s.renderGpu && s.meshCpu) return { type: 'E1+E2', why: '既改处理器侧几何又碰显卡渲染 → 剖析员拆分:顶点/矩阵走 E1 自动,材质/像素走 E2 人工' };
  if (s.renderGpu) return { type: 'E2', why: '着色器/材质/粒子 → 像素级,人工为主' };
  if (s.meshCpu) return { type: 'E1', why: '网格顶点/法线等处理器侧几何数据 → 逐帧数值可自动比对' };
  if (s.coroutine || s.frame) return { type: 'C', why: '帧驱动/协程时序' };
  if (s.usesUnityEngine || t.isMonoBehaviour) return { type: 'B', why: '有状态引擎组件(不碰渲染)' };
  return { type: 'A', why: '不引用引擎 → 纯算法/纯逻辑(最干净,可 dotnet test 抽离)' };
}
// 验证层推导(§5 矩阵):建议值,剖析员可改
const LAYERS = { A: ['L0', 'L1'], B: ['L0', 'L1', 'L2'], C: ['L0', 'L2', 'L3'], D: ['L0', 'L2'], 'E1': ['L0', 'L2'], 'E1+E2': ['L0', 'L2', 'L4'], 'E2': ['L0', 'L4'], F: ['L0', 'L4'], G: ['L0', 'L4'] };
const LANES = { A: 'auto', B: 'auto', C: 'auto', D: 'auto', 'E1': 'auto', 'E1+E2': 'auto', 'E2': 'human', F: 'human', G: 'skip' };

const cards = types.filter(t => t.kind === 'class' || t.kind === 'struct').map(t => {
  const sug = suggest(t);
  return {
    id: t.name, what: t.fullName,
    dependsOn: t.dependsOn, output: `src/${t.name}.ts`,
    codeTypeSuggestion: sug.type, suggestionWhy: sug.why,
    publicApi: t.publicApi, lifecycle: t.lifecycle,
    verifyLayers: LAYERS[sug.type] ?? ['L0'],
    observeFields: [],                        // 剖析员按行为契约填(喂给采集探针)
    judge: 'per-frame',                       // per-frame|single-step|short-window|statistical(混沌系统换挡,§6)
    lane: LANES[sug.type] ?? 'auto',          // 剖析员/人工确认阶段可改
    state: 'queued', sourceFile: t.file,
  };
});

writeJson(outFile, {
  tool: 'code-scan@1.0.0', src: path.resolve(args.src),
  scannedFiles: files.length, typesFound: types.length,
  note: '这是原始信号+分类建议(机器);最终 port-manifest.json 由剖析员拍板生成(灰色地带拆分/补 observeFields/定 judge)',
  types, suggestedCards: cards,
});
info(`✓ 扫描 ${files.length} 个文件、${types.length} 个类型 → ${outFile}`);
info(`  分类建议分布: ${JSON.stringify(cards.reduce((a, c) => (a[c.codeTypeSuggestion] = (a[c.codeTypeSuggestion] || 0) + 1, a), {}))}`);
