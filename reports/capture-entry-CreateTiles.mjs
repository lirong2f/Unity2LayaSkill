// capture-entry-CreateTiles.mjs — 阶段1 打样用的 Laya 侧采集入口(node 降级模式,结果标 degraded)
// 算法移植自 E:/unityProject/projectColorBlock/Assets/Color Blocks/Scripts/CreateTiles.cs Init()
// 先行实践参照 D:/work/LayaAirGameProject/ColorBlock/PortCapture/captureBoard.mts
// 关键坑(候选 cand-int-division):C# int 除法向零截断 → Math.trunc(行列恒正,floor 亦等价)
// 字段名与 reports/probe-CreateTiles.json 逐字对齐(扁平 key,含 static: 前缀)

export function createCaptureTarget(cfg) {
  const host = {};
  let inited = false;

  function init(numberOfRows, numberOfColumns) {
    // ported from CreateTiles.cs:19 Init() @upstream (无 git,指纹见 oracle meta)
    let oddNumber = 0, oddNumberColumn = 0, startPosRows, startPosColumn;
    let cameraSize, camX, camY;

    if (Math.trunc(numberOfRows / 2) > numberOfColumns) cameraSize = Math.trunc(numberOfRows / 2) + 1;   // CreateTiles.cs:25
    else cameraSize = numberOfColumns + 1;

    if (numberOfRows % 2 === 0) { oddNumber = 0; startPosRows = Math.trunc(numberOfRows / 2); }          // CreateTiles.cs:31
    else { oddNumber = 1; startPosRows = Math.trunc((numberOfRows - 1) / 2); }

    if (numberOfColumns % 2 === 0) { oddNumberColumn = 0; startPosColumn = Math.trunc(numberOfColumns / 2); camX = -0.5; camY = 0; } // CreateTiles.cs:40
    else { oddNumberColumn = 1; startPosColumn = Math.trunc((numberOfColumns - 1) / 2); camX = 0; camY = 0; }

    let numberOfTiles = 0;                                                                               // CreateTiles.cs:54
    for (let x = -startPosColumn; x < startPosColumn + oddNumberColumn; x++)
      for (let y = -startPosRows; y < startPosRows + oddNumber; y++) numberOfTiles++;

    host['startPosRows'] = startPosRows;
    host['startPosColumn'] = startPosColumn;
    host['oddNumber'] = oddNumber;
    host['oddNumberColumn'] = oddNumberColumn;
    host['static:Vars.numberOfTiles'] = numberOfTiles;
    host['static:UnityEngine.Camera.main.orthographicSize'] = cameraSize;
    host['static:UnityEngine.Camera.main.transform.position'] = [camX, camY, -10];
  }

  return {
    host,
    step(_dt) {
      if (!inited) { inited = true; init(20, 10); } // 对应探针 invoke: Init(20,10)
    },
  };
}
