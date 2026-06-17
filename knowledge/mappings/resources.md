---
id: map-playerprefs
kind: api
unity: UnityEngine.PlayerPrefs.GetInt(key)(缺省 0)
laya: parseInt(Laya.LocalStorage.getItem(key), 10) || 0
category: resources
status: guessed
source: laya-types
---
## 对应
PlayerPrefs.GetInt 返回 int 且键缺失缺省 0;Laya.LocalStorage.getItem 返回 string|null(LayaAir.d.ts:48939)。parseInt(...,10)||0 等价:null→NaN→0、空串→NaN→0,与 Unity 缺省 0 一致。
## 坑
- 拼接文案时写入侧统一存整数字符串,否则带小数两端格式漂移。
- 键名(bestScoreStandard/bestScoreTime)是跨卡契约,两端逐字符一致。
- 当前为类型声明推断,待 L3 真值挂证据。
## 示例
PlayerPrefs.GetInt('bestScoreStandard') → parseInt(Laya.LocalStorage.getItem('bestScoreStandard'),10) || 0
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-playerprefs-localstorage-int)

---
id: map-audiosource-playsound
kind: api
unity: UnityEngine.AudioSource.Play / GameObject.Find(name).GetComponent<AudioSource>().Play()
laya: Laya.SoundManager.playSound(音频资产 url, loops?, complete?, startTime?)
category: resources
status: guessed
source: inferred
---
## 对应
Unity 经 GameObject.Find('XSound').GetComponent<AudioSource>().Play() 播一次性音效 → Laya 无 AudioSource 组件,改 Laya.SoundManager.playSound(url)(LayaAir.d.ts:44767 static playSound(url, loops?, complete?, startTime?))。kb-query --unity AudioSource.Play exit 2(库无)。
## 坑
- 跨卡契约(Sound.ts 文件头):音效根 Sound 下挂 ButtonClickSound/ExplosionSound/GameOverSound/LevelClearSound 等同名子节点,移植侧把名字映射到对应音频资产 url。
- core 卡不得依赖音效对象非空(buttonClick=GameObject.Find 运行时查找,batchmode 为 null)→ 用导出注入的 url + 判空 no-op,真实发声仅 -ui/L4 签收。
## 示例
buttonClick.Play() → Laya.SoundManager.playSound(buttonClickUrl)(url 为空则 no-op)
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-audiosource-play-soundmanager)

---
id: feat-resources-load-factory
kind: feature
unity_feature: Instantiate(Resources.Load('x')) 同步预制体实例化
laya_impl: [core 类暴露可注入静态工厂 static xFactory:()=>Laya.Sprite|Node(默认裸 new), -ui/-interaction 卡替换为真实预制 prefab.create(), 工厂先定位、后由调用方 addChild 保 childCount-before 语义]
category: resources
status: guessed
source: inferred
---
## 怎么实现
Instantiate(Resources.Load('x')) → core 类暴露可注入静态工厂(static xFactory: ()=>Laya.Sprite,默认裸 new Laya.Sprite()),-ui/-interaction 卡再替换为真实预制体实例化(Laya.loader 预加载后 prefab.create())。
## 坑
- 好处:core 卡无资产即可 headless 测(满足可测路径不依赖场景注入硬约束),资产链路单独验收。
- 工厂须先定位、后由调用方 addChild 以保 childCount-before 语义(源码先算 position 再 setParent)。
- 未接线时副作用路径安全 no-op(core 纯函数路径不受影响);Resources.Load → Laya 预制加载的正式映射待 CreateTiles/-interaction 卡验证后入库。
## 示例
Instantiate(Resources.Load('tile')) → (AddNewTiles.tileFactory ?? defaultTileFactory)(),再由调用方 addChild
## 历史
- 2026-06-17 阶段8收割入库(合并自 cand-resources-load-factory, cand-resources-load-factory-stub)
