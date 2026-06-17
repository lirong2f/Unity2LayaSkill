---
id: map-onmousedown
kind: api
unity: UnityEngine MonoBehaviour.OnMouseDown()(碰撞体点击回调)
laya: Laya.Script.onMouseDown?(evt: Laya.Event): void
category: events
status: guessed
source: laya-types
---
## 对应
Unity OnMouseDown(碰撞体被点)→ Laya.Script 生命周期 onMouseDown?(evt:Event):void(LayaAir.d.ts:5562 Script 内,另有 onMouseUp/onMouseClick)。一举两得:节点 mouseEnabled 时引擎自动触发(交互绑定),又可被采集探针显式无参调用(core auto 链路不依赖真实鼠标)。
## 坑
- 方法名必须恰为 onMouseDown 才被引擎识别为生命周期。
- 签名:Unity 无参 → Laya 带可选 evt,声明 onMouseDown(evt?:Laya.Event):void 兼容 ()=>void 契约。
- Input.mousePosition 在 Laya 取 Laya.stage.mouseX/mouseY,不影响核心数值。
## 示例
NearbyTilesWithSameColor.cs:17 OnMouseDown() → onMouseDown(evt?)
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-onmousedown-script-lifecycle)
