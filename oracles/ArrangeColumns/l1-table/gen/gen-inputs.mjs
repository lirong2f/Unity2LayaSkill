// ArrangeColumns L1 输入清单生成器(确定性,无随机)。
// 覆盖卡 criteria 的 6 组列压缩组合(canonical 场景:5 列 column0..4,创建序 x=0..4,
// 非空列各挂 2 子 tile,空列 childCount=0);compactColumns 只读 {x, childCount}:
//   case0 无空列   childCounts=[2,2,2,2,2]
//   case1 首列空   childCounts=[0,2,2,2,2]
//   case2 中间空   childCounts=[2,2,0,2,2]  (卡 expected 的 canonical:column2 空)
//   case3 末列空   childCounts=[2,2,2,2,0]
//   case4 连续两空 childCounts=[2,0,0,2,2]  (column1/2 空,位移叠加)
//   case5 间隔两空 childCounts=[2,0,2,0,2]  (column1/3 空,叠加但中间存活列被夹)
// 真值语义(ArrangeColumns.cs:14-21):空列也参与 j∈[i,len) 的 x-1 递减(Unity Destroy 帧末
// 延迟、空列仍留数组),最终从存活(childCount!=0)列输出 x。inputs 不预先算 survivor,
// 交由 dotnet(Program.cs)与移植端(compactColumns)各自跑出来对比。
// 重采:node gen-inputs.mjs(写同目录 inputs.json)。
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// 工厂:5 列,创建序 x=0..4,按 childCounts 设子块数
function board(childCounts) {
    return childCounts.map((cc, i) => ({ x: i, childCount: cc }));
}

const cases = [
    { caseId: 0, label: "no-empty",            cols: board([2, 2, 2, 2, 2]) },
    { caseId: 1, label: "first-empty",         cols: board([0, 2, 2, 2, 2]) },
    { caseId: 2, label: "middle-empty",        cols: board([2, 2, 0, 2, 2]) },
    { caseId: 3, label: "last-empty",          cols: board([2, 2, 2, 2, 0]) },
    { caseId: 4, label: "two-consecutive",     cols: board([2, 0, 0, 2, 2]) },
    { caseId: 5, label: "two-spaced",          cols: board([2, 0, 2, 0, 2]) },
];

const out = join(dirname(fileURLToPath(import.meta.url)), "inputs.json");
writeFileSync(out, JSON.stringify({ cases }, null, 1));
console.log(`wrote ${out}: ${cases.length} cases`);
