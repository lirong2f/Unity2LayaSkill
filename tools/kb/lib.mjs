// tools/kb/lib.mjs — 知识库读写共享逻辑(所有 kb-* 工具共用)
// 唯一真相源 = knowledge/mappings/*.md + decisions/*.md 里的结构化文本条目
import fs from 'node:fs';
import path from 'node:path';
import { parseEntries, serializeEntry, readText, writeText, walk, exists } from '../_lib/common.mjs';

export const VALID_STATUS = ['guessed', 'verified', 'broken'];
export const VALID_SOURCE = ['oracle-verified', 'unity-source', 'unity-analysis', 'laya-source', 'laya-types', 'inferred'];
export const VALID_KIND = ['api', 'feature'];
// 置信度阶梯(§9):来源 → 置信
export const SOURCE_CONFIDENCE = {
  'oracle-verified': 'highest', 'unity-source': 'high', 'laya-source': 'high',
  'unity-analysis': 'medium', 'laya-types': 'medium', 'inferred': 'lowest',
};

export function kbRoot(root) { return path.join(root, 'knowledge'); }
export function mappingsDir(root) { return path.join(kbRoot(root), 'mappings'); }
export function candidatesDir(root) { return path.join(kbRoot(root), '_candidates'); }
export function decisionsDir(root) { return path.join(kbRoot(root), 'decisions'); }

// 加载正式库全部条目: [{fm, body, file}]
export function loadEntries(root) {
  const files = [
    ...walk(mappingsDir(root), ['.md']),
    ...walk(decisionsDir(root), ['.md']),
  ].filter(f => !path.basename(f).startsWith('_') && path.basename(f) !== 'README.md');
  const all = [];
  for (const f of files) all.push(...parseEntries(readText(f), f));
  return all;
}
// 加载暂存区候选
export function loadCandidates(root) {
  const files = walk(candidatesDir(root), ['.md']).filter(f => path.basename(f) !== 'README.md');
  const all = [];
  for (const f of files) all.push(...parseEntries(readText(f), f));
  return all;
}
export function findById(entries, id) { return entries.find(e => e.fm.id === id); }

// 把(同一文件内的)条目集合写回该文件
export function writeEntriesToFile(file, entries) {
  const text = entries.map(serializeEntry).join('\n');
  writeText(file, text);
}
// 修改单个条目并写回它所在的文件
export function saveEntry(entry) {
  const all = parseEntries(readText(entry.file), entry.file);
  const i = all.findIndex(e => e.fm.id === entry.fm.id);
  if (i === -1) throw new Error(`条目 ${entry.fm.id} 不在 ${entry.file} 中`);
  all[i] = entry;
  writeEntriesToFile(entry.file, all);
}
// 往某类别文件追加新条目(文件不存在则创建)
export function appendEntry(root, category, entry) {
  const file = path.join(mappingsDir(root), `${category || 'misc'}.md`);
  const cur = exists(file) ? parseEntries(readText(file), file) : [];
  if (cur.some(e => e.fm.id === entry.fm.id)) throw new Error(`条目 ${entry.fm.id} 已存在于 ${file}`);
  cur.push({ ...entry, file });
  writeEntriesToFile(file, cur);
  return file;
}
// 在条目 body 的「## 历史」段追加一行(无此段则补建)
export function appendHistory(entry, line) {
  const stamp = new Date().toISOString().slice(0, 10);
  if (/^## 历史/m.test(entry.body)) entry.body = entry.body.replace(/(## 历史[^\n]*\n)/, `$1- ${stamp} ${line}\n`);
  else entry.body += `\n## 历史\n- ${stamp} ${line}`;
  return entry;
}
export function deleteCandidateFile(entry) {
  const remaining = parseEntries(readText(entry.file), entry.file).filter(e => e.fm.id !== entry.fm.id);
  if (remaining.length) writeEntriesToFile(entry.file, remaining);
  else fs.unlinkSync(entry.file);
}
