# Vars L1 真值表重生成说明

材料:
- `Program.cs` — dotnet 真值生成器。`Vars` 类自 `E:/unityProject/projectColorBlock/Assets/Color Blocks/Scripts/Vars.cs` 原样抄入(唯一改动:去 `: MonoBehaviour` 基类与 UnityEngine using,该类全员 static、不参与生命周期,基类无被测语义)。
- `laya-driver.mts` — Laya 端同序列采样,直接 import 移植产物 `D:/work/LayaAirGameProject/ColorBlock/src/ColorBlocks/Vars.ts`。
- `inputs.json` — 帧序列与输入组合清单(两端共用,改这里必须同步改两个驱动)。

## 重采 oracle.json(Unity 真值)

```powershell
$d = "$env:TEMP\vars-l1-gen"
dotnet new console -o $d --force
Copy-Item <本目录>\Program.cs $d\Program.cs -Force
dotnet run --project $d -- <oracles>\Vars\l1-table\oracle.json
```

## 重采 laya.json(移植端)

```powershell
node --experimental-strip-types <本目录>\laya-driver.mts <oracles>\Vars\l1-table\laya.json
```

## 裁决

```powershell
node tools/compare/compare.mjs --unity oracles/Vars/l1-table/oracle.json --laya oracles/Vars/l1-table/laya.json --config oracles/Vars/l1-table/compare-config.json
```

全字段整型/bool,epsilon=1e-9,maxShift=0。
