// AddNewTiles-core L1 输入清单生成器(确定性,无随机)。
// 覆盖卡 criteria:rows∈{19,20,21} × level∈{0,1,3} × childCount∈{0,部分,满,超满,差1,小值}
// + 卡 expected 原例(20x10/level=0/childCount=18)+ 奇列数 + 全满列空集 + 全空整盘补满。
// 重采:node gen-inputs.mjs > ../gen 内 inputs.json(本脚本 import 后直接写同目录 inputs.json)。
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const cases = [];
let id = 0;
// case 0:卡 expected 原例 —— 20x10、level=0、第7列 childCount=18 → 补2块 y=8,9
cases.push({ caseId: id++, rows: 20, level: 0, cols: 10, counts: [20, 20, 20, 20, 20, 20, 20, 18, 20, 20] });
// cases 1-9:rows×level 全交叉,每组列覆盖 空/部分/满/超满/差1/小值
for (const rows of [19, 20, 21]) {
    for (const level of [0, 1, 3]) {
        const t = rows + level;
        cases.push({
            caseId: id++, rows, level, cols: 10,
            counts: [0, Math.trunc(t / 2), t, t + 2, t - 1, 3, t, 0, t - 3, 7],
        });
    }
}
// case 10:奇数列数(cols=11,x 公式 trunc(11/2)=5)
cases.push({ caseId: id++, rows: 21, level: 1, cols: 11, counts: [5, 21, 22, 0, 10, 22, 23, 1, 21, 2, 22] });
// case 11:全满(含超满)→ 全部空集
cases.push({ caseId: id++, rows: 19, level: 3, cols: 5, counts: [22, 22, 22, 22, 22] });
// case 12:全空整盘补满(20x10 → 200 块)
cases.push({ caseId: id++, rows: 20, level: 0, cols: 10, counts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] });

const out = join(dirname(fileURLToPath(import.meta.url)), "inputs.json");
writeFileSync(out, JSON.stringify({ cases }, null, 2));
console.log(`wrote ${out}: ${cases.length} cases`);
