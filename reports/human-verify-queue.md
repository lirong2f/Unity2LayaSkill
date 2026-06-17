# 人工验证清单(gen-human-checklist 生成;签收槽人工填写,重新生成时按模块名保留)

> 共 13 条。规则(§10):每条带复现步骤+验收判据+签收槽;全绿才算「人工层通过」(质量门之一)。
> 能半自动的给辅助证据(像素比对),但最终拍板是人。

## [ ] HV-001 · AddNewTiles-interaction
- 代码类型: F   lane: semi-auto   进人工原因: 半自动:有辅助比对,最终靠肉眼
- 复现步骤: 1) 启动 Laya demo,经菜单进入时间模式(或调试入口设 Vars.mode=1 后 CreateTiles.Init(20,10));2) 点击一对相邻同色块触发消除(NearbyTilesWithSameColor.OnMouseDown 链路调用 AddNewTiles.NewTiles);3) 观察约 0.25s 后顶部补入新块,日志核对各列子块数与坐标;4) 设 Vars.level=1 重复,确认每列目标数变为 21;5) 切回标准模式重复步骤 2,确认不补块。
- 期望:   时间模式下每次消除后约 250ms(±1 帧),所有列子块数恢复为 numberOfRows+level;新块出现在列顶部、网格对齐、无重叠无空洞、坐标与 -core 公式一致;延迟窗口内不提前生成;标准模式(mode=0)点击消除不触发补块;剩余块指示器数值不因补块回升。
- 判据:   ☐ Laya demo(Playwright 驱动)进时间模式消除一对同色块后,调试日志打印的各列 numChildren 全部 == numberOfRows+level,且抽查 3 列日志坐标与 computeRefillPlacements 输出逐项相等(子块数+坐标双核对)  ☐ 补块发生帧与点击帧间隔 ≈ 250ms(±1 帧容差)  ☐ mode=0 重复同操作,列子块数不回升  ☐ 人工目测:新块从顶部出现、颜色随机正常、无视觉错位/闪烁,清单签收全绿
- 半自动辅助: 截图与参考图像素比对(仅供参考,不替代肉眼)
- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______

## [ ] HV-002 · AvailableMoves-interaction
- 代码类型: F   lane: human   进人工原因: 像素/手感/音频,无界面采不到
- 复现步骤: 1) 标准模式开局,刻意只消到剩若干互不同色、互不相邻同色的 tile(或用调试入口铺一块无可消步的小板);2) 等待最后一次列整理结束触发 Moves();3) 观察约 0.5s 后是否播放 GameOver 音效、约 1s 后 GameOverMenu 是否弹出,核对两行文案与数值;4) 过关分支调试兜底(20x10 随机板手工消空不可达):调试面板设 Vars.color=1(全部 tile 同色)后 invoke CreateTiles.Init(4,2) 铺小板,点击 2-3 次清空全板触发过关分支,确认播放 LevelClear 音效且新棋盘以 (20+level)x(10+level) 重建(level 为自增后的值);或使用『清空全板』调试命令。
- 期望:   游戏结束:先闻 GameOverSound(约0.5s),后见面板(约1s),Score 行="YOUR SCORE: "+当前 Vars.score,BestScore 行="BEST SCORE: "+本地存储 bestScoreStandard,场景 tile 被清除;过关:LevelClearSound 可闻,新关棋盘出现,尺寸=(20+level)x(10+level)(level 为自增后的值)。
- 判据:   ☐ 音效在约 0.5s 时间点可闻、顺序先于面板出现  ☐ 面板 1s 出现且两行文案前缀与数值与 observeFields 中 Vars.score / LocalStorage(bestScoreStandard) 完全一致  ☐ 面板出现时旧 tile 已清场(ClearTheScene 生效)  ☐ 清空全板(经调试兜底)后 LevelClearSound 可闻且新板尺寸=(20+level)x(10+level)(level 已自增)
- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______

## [ ] HV-003 · CreateTiles-ui
- 代码类型: F   lane: human   进人工原因: 像素/手感/音频,无界面采不到
- 复现步骤: 0) 前置(参考基准制作):Unity 编辑器内用调试调用 Init(21,11) 与 Init(30,10) 各截取一张参考截图(游戏内无『选棋盘尺寸』菜单,升级路径手工不可达,只能调试触达);1) 启动 Laya demo,从主菜单进入标准模式(走 Menus 路径触发 Init(20,10));2) 目视棋盘:应出现 20 行 x 10 列方块,整体在视口水平居中、上下留边一致;3) 查看『剩余方块』Slider:开局应显示空(value=0),悬停/调试面板确认 max=200;4) 消除一组方块(交给 NearbyTilesWithSameColor 卡联动),确认 Slider 前进且比例正确;5) Laya 侧调试入口直接 invoke CreateTiles.Init(21,11)(及 Init(30,10) 验相机 rows/2>cols 分支),确认相机缩放后棋盘仍完整可见、无方块被裁切,并与步骤 0 的 Unity 参考截图对照;6) 确认四周看不到 border 贴图穿帮(border 应在可视区外或不可见),底部无 bottomCollider 视觉残留。
- 期望:   Init 后棋盘网格与 Unity 原版截图布局一致(居中、奇偶行列时偏移正确);Slider max 等于本局方块总数、初值 0,随消除单调增长;放大关卡时整盘可见无裁切;border/bottomCollider 无视觉穿帮。
- 判据:   ☐ 20x10 开局 Slider max==200 且初值 0(数值可由 -core 卡 auto 交叉佐证)  ☐ 棋盘居中:偶数列时整体左移半格与 Unity 截图一致  ☐ Init(21,11)/Init(30,10)(调试调用)布局与步骤 0 的 Unity 参考截图逐项对齐  ☐ border 四面均不产生可见贴图穿帮
- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______

## [ ] HV-004 · Menus-core
- 代码类型: B   lane: semi-auto   进人工原因: 半自动:有辅助比对,最终靠肉眼
- 复现步骤: Laya 端:加载 demo 场景,前置节点清单(缺一即链路中断,Menus.cs:52/55/99/117 实际触达):GameManager(挂 Menus+CreateTiles)、ScoreText(带文本组件,Replay/BackToMainMenu 写 "SCORE: 0")、timer 节点(挂 TimeModeTimer)、levelIndicatorSlider、tilesLeftIndicatiorSlider 引用就绪(StartTheGame→Init 链路)、pauseMenu/GameOverMenu/transitionAnimation/mainMenuUI/gameplayUI/scoreMenu 占位节点、ButtonClickSound 音效节点。按序 invoke 并在每步后采 2 帧:1) onAwake/Start → restart=0;2) StandardMode() → mode=0,score=0,currentMenu=1;3) TimeMode() → mode=1,score=0,currentMenu=1;4) StartTheGame()(mode=1)→ numberOfRows=20,numberOfColumns=10,且 TimeModeTimer.timer=61、CreateTiles.Init(20,10) 被调;5) ShowPauseMenu() → pause=1,timeScale=0;HidePauseMenu() → pause=0,timeScale=1;6) ReplayTransition() → currentMenu=2;Replay() → RestartVariables 生效(score=0,combo=0,level=0,color=3),restart=1,pause=0,timeScale=1;7) BackToMainMenuTransition() → currentMenu=0,BackToMainMenu() 同 Replay 的状态复位。Unity 真值侧:batchmode 动态挂载下仅能 invoke 采到 Start 的 restart=0 及 StandardMode/TimeMode 的 mode/score(这两处 Vars 写在 SetActive 之前);其余路径(pause/replay 系)首行即触碰 null 注入对象,无法采集 —— 以源码常量为对照真值,最后由人在 Unity 编辑器内点按钮复核一遍状态面板。
- 期望:   每个入口方法调用后,上述 8 个观测字段精确等于源码中写入的整数常量(无容差);StartTheGame 在 mode=1 时额外令 TimeModeTimer.timer=61;Replay/BackToMainMenu 调用后 Vars 处于 RestartVariables 复位态且 restart=1。
- 判据:   ☐ 入口路由:StandardMode→mode=0、score=0;TimeMode→mode=1、score=0(两者 currentMenu=1);ReplayTransition→currentMenu=2;BackToMainMenuTransition→currentMenu=0  ☐ StartTheGame: numberOfRows=20、numberOfColumns=10,并以 (20,10) 调用 CreateTiles.Init;mode=1 时 timer 被置 61  ☐ 暂停对偶与复位:ShowPauseMenu/HidePauseMenu 的 pause/timeScale 成对翻转 (1,0)↔(0,1);Replay/BackToMainMenu 后 RestartVariables 生效(score=0)且 restart=1、pause=0、timeScale=1  ☐ 人工复核:Unity 编辑器内逐按钮触发一次,状态与 Laya 自动断言值一致即签收
- 半自动辅助: 截图与参考图像素比对(仅供参考,不替代肉眼)
- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______

## [ ] HV-005 · Menus-ui
- 代码类型: F   lane: human   进人工原因: 像素/手感/音频,无界面采不到
- 复现步骤: Laya demo 运行:1) 主菜单点 STANDARD/TIME → 过场动画播放,主菜单隐藏、游戏 UI 显示;STANDARD 下关卡进度条(levelIndicatorSlider)可见、计时器隐藏,TIME 下相反;2) 点最高分按钮 → 弹窗显示两行文本「STANDARD MODE: <n>」「TIME MODE: <n>」(n 来自本地存储 bestScoreStandard/bestScoreTime),关闭按钮隐藏弹窗,两次操作均有按钮音;3) 游戏中点暂停 → 暂停面板出现且场上方块/计时静止,点继续恢复;4) 点重开 → 过场动画后场上旧 tile/列/边框/飘分全部清除并重新生成 20x10 棋盘,ScoreText 显示「SCORE: 0」(零残留由 L3 Playwright 脚本断言);5) 点返回主菜单 → 场景清空、回到主菜单;6) 点退出 → 桌面端退出,Web/小游戏端无动作(预期)。
- 期望:   面板显隐矩阵与 Unity 原版一致;最高分文本格式与键名一致;暂停时画面冻结;ClearTheScene 后场上无残留方块节点(L3 脚本断言);每个按钮触发一次点击音。
- 判据:   ☐ STANDARD/TIME 入口的 levelIndicatorSlider/timer 显隐互斥正确,且每次按钮点击伴随一次 ButtonClickSound(逐个可闻)  ☐ 最高分弹窗文本为 "STANDARD MODE: "+bestScoreStandard、"TIME MODE: "+bestScoreTime,数据持久化跨刷新有效  ☐ 暂停面板出现时玩法完全静止,恢复后无跳帧异常  ☐ L3 脚本断言:Replay/BackToMainMenu 后 tile/column/border/score/bottomCollider 对应容器 numChildren==0 零残留;Web 端 ExitTheGame 静默不报错
- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______

## [ ] HV-006 · MenuTransitionAnimation-ui
- 代码类型: F   lane: human   进人工原因: 像素/手感/音频,无界面采不到
- 复现步骤: 1) Laya demo 启动至主菜单,点击开始游戏(Menus 置 Vars.currentMenu=1 并激活过渡节点);2) 观察全屏黑幕约 1/3 秒淡入,全黑瞬间界面已切换为游戏局内;3) 观察黑幕约 1/3 秒淡出后完全消失(节点隐藏,不再拦截点击);4) 局内触发重开(currentMenu=2)重复观察,确认全黑时棋盘已重置;5) 局内返回主菜单(currentMenu=0)重复观察,确认全黑时回到主菜单;6) 暂停游戏后触发任一过渡,确认过渡开始即恢复运行(timeScale=1,动画不冻结)。
- 期望:   黑幕始终覆盖全屏且层级在所有菜单 UI 之上;淡入淡出平滑无闪烁/突变;菜单切换发生在恰好全黑那一刻(玩家看不到切换瞬间);淡出结束黑幕彻底消失且不影响后续交互;从暂停态进入过渡时动画正常播放、游戏恢复。
- 判据:   ☐ 三种 currentMenu(0/1/2)各自切到正确目标菜单,且切换时机在全黑帧  ☐ 黑幕覆盖与退场完整性:全屏覆盖、zOrder 在所有菜单之上无露边/闪烁;淡出完成后节点隐藏且不拦截点击  ☐ 淡入+淡出全程平滑,总时长与 Unity 原版目测一致(60fps 下各约 0.33s)  ☐ 暂停状态下触发过渡,timeScale 恢复 1,过渡动画不冻结
- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______

## [ ] HV-007 · NearbyTilesWithSameColor-interaction
- 代码类型: F   lane: human   进人工原因: 像素/手感/音频,无界面采不到
- 复现步骤: 1) 启动游戏进入标准模式(mode=0),等棋盘生成完毕。2) 点击一个有同色相邻块的方块。3) 观察粒子、声音、SCORE 文本与关卡滑条。4) 暂停(pause=1)后再点击任意方块。5) 点击一个四邻无同色的孤立方块。6) 切到时间模式(mode=1)重复步骤 2。
- 期望:   步骤2-3:被消除的每个方块处播放与该方块颜色一致的粒子爆炸,爆炸音效播放且连锁消除时不叠音(单实例),SCORE 文本在落定后更新为新分值,滑条按剩余方块数前进,点击位置出现得分飘字(Score 卡覆盖具体样式);步骤4:暂停中点击完全无反应(无声音/无粒子/无消除);步骤5:孤立方块不被消除、无音效粒子;步骤6:时间模式下消除后顶部补入新行(AddNewTiles 卡覆盖),其余视听表现同标准模式。
- 判据:   ☐ 点击热区与方块视觉边界一致,无错位命中  ☐ 消除视听反馈:粒子颜色与被消方块一致、脱离父节点后完整播完;爆炸音效可闻且连锁时不叠播  ☐ UI 数值视觉同步:SCORE 文本与探针读到的 Vars.score 一致(数值正确性由 -core 卡保证,此处只验视觉同步);滑条推进量 = 本次消除的方块数  ☐ pause==1 时点击零响应
- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______

## [ ] HV-008 · PlayButtonOptions-core
- 代码类型: C   lane: semi-auto   进人工原因: 半自动:有辅助比对,最终靠肉眼
- 复现步骤: Laya demo 加载主菜单场景,单次连续 capture 120 帧(fixedDelta=0.0166667)覆盖全序列:帧0 invoke onPlayClick()(展开,≈15 帧到顶 1.05)→ 静置至帧40 → invoke onPlayClick()(收起,≈15 帧落底,验证 start 纯切换回 false)→ 静置至帧80 → invoke playClose() → 静置至帧120。自动脚本将 Laya 采集曲线与按源码语义生成的解析真值曲线(float32 累加 ±0.07,Math.fround 镜像)逐帧比对(epsilon=1e-4),人复核展开/收起首尾帧及按钮显隐时机。
- 期望:   首次 onPlayClick 后 start=true,scale 序列为 0.07,0.14,…,0.98,1.05(第15帧后停增,保留 1.05 不钳位);再次 onPlayClick 后 start=false,scale 每帧 -0.07 回落,降至 ≤0 后两按钮隐藏;playClose() 当帧 start=false、scale=0、按钮隐藏。
- 判据:   ☐ 展开段(首次 onPlayClick,start 置 true)scale 逐帧 +0.07,终值 ≈1.05(±1e-4)后不再变化——禁止在 Laya 侧'好心'钳位到 1.0  ☐ 收起段(再次 onPlayClick,验证 start 纯切换回 false)scale 逐帧 -0.07,scale≤0 后 standard/time 两按钮 active=false  ☐ playClose() 立即(不经过渐变)置 scale=0、start=false 并隐藏两按钮  ☐ L2 逐帧比对 verdict=pass(单次连续 120 帧,fixedDelta=0.0166667,真值=float32 解析曲线)
- 半自动辅助: 截图与参考图像素比对(仅供参考,不替代肉眼)
- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______

## [ ] HV-009 · PlayButtonOptions-ui
- 代码类型: F   lane: human   进人工原因: 像素/手感/音频,无界面采不到
- 复现步骤: 并排打开 Unity 原版与 Laya 版主菜单 → 1) 点击 Play 按钮:听到一次按钮音效,Standard/Time 按钮与左右装饰线在约 0.25s(60fps×15帧)内同步淡入放大;2) 再次点击 Play:再响一次音效,整组在约 15 帧内淡出缩小至消失;3) 展开状态下触发 playClose:经实查 Game.unity,playClose 未绑定到任何按钮 onClick(死接口;场景中仅 Play 按钮绑定 onPlayClick,Standard/Time 按钮绑定 StandardMode/TimeMode+onPlayClick),故本步改用调试入口 invoke playClose():整组无渐变立即消失;4) 对照终态:按钮停留尺寸略大于设计原始尺寸(1.05 倍)且线条全亮。
- 期望:   音效每次点击都触发(展开与收起均响);淡入淡出节奏、按钮缩放与线条 alpha 三者完全同步,终态按钮为 1.05 倍尺寸;playClose 是瞬时隐藏而非反向动画;两端观感一致。
- 判据:   ☐ 每次点击 Play 均播放一次 ButtonClickSound(收起时也响)  ☐ Standard/Time 按钮缩放动画与左右线 alpha 渐变逐帧同步,节奏与 Unity 端肉眼无差  ☐ 终态怪癖保真:按钮停留 1.05 倍尺寸(不被'修正'回 1.0);alpha 瞬时值可 >1(scale=1.05),Laya 显示端钳位到 1 即可,观感为全不透明  ☐ playClose(调试入口)立即隐藏整组、无残留帧/闪烁,且收起完成后两按钮 active=false 不可再被点中
- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______

## [ ] HV-010 · Score-ui
- 代码类型: E2   lane: human   进人工原因: 像素/手感/音频,无界面采不到
- 复现步骤: 1) 分别启动 Unity 原版与 Laya 移植版,进入对局;2) 点击可消除的同色块组形成连锁,数清本次点击连锁销毁的方块数 N(Vars.combo 即等于 N;也可从调试面板读 Vars.combo),记下最后一次点击位置,期望文本为 +N²;3) 观察点击后约 0.1 秒在点击位置出现的浮动加分文本;4) 再做一次无连击场景(combo 为 0 时,例如点击孤立无匹配的块后等待),确认不出现加分文本;5) 点返回菜单/重开,确认浮动文本被清理无残留(依赖 tag "score" 等效机制)。
- 期望:   点击消除后约 0.1s,在点击屏幕位置对应的游戏世界落点出现 "+N²" 文本(N=本次连锁销毁方块数,如 N=3 → "+9");combo==0 时不出现任何文本;重开局后无残留加分文本;字体大小/位置观感与 Unity 原版一致。
- 判据:   ☐ 文本内容为 "+" 拼接 combo²(与 score-core 的 scoreText 纯函数一致,N 可由数块数或调试面板取得),且出现时机约 0.1s 延迟、肉眼节奏与原版一致  ☐ 落点与点击屏幕位置对应,两端视觉位置偏差不超过一个方块尺寸  ☐ combo==0 守卫生效:无文本生成  ☐ 返回菜单/重开后浮动文本全部清除(Laya 侧 tag "score" 的等效清理契约成立)
- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______

## [ ] HV-011 · Sound
- 代码类型: F   lane: semi-auto   进人工原因: 半自动:有辅助比对,最终靠肉眼
- 复现步骤: 1) 启动 Laya demo 入口(菜单)场景(与 Unity 原版同为单场景结构:菜单↔对局是同场景 UI 面板显隐切换),确认场景树中存在挂载 Sound 脚本的音效根节点,其子节点名为 ButtonClickSound/ExplosionSound/GameOverSound/LevelClearSound;2) 去重路径合成触发:在调试控制台/L3 脚本中手动再实例化一个挂 Sound 脚本的根节点(Laya 侧 stage.addChild 第二个同脚本节点),断言次帧新节点被销毁、首实例存活且实例计数==1;3) 菜单↔对局 UI 面板往返切换 2 次(含 Replay/BackToMainMenu 触发 ClearTheScene),每次切换后点击任一按钮触发按钮音效、消除一组同色方块触发爆炸音效,确认首实例仍存活、子节点仍按名可查;4) 在调试面板/控制台打印 stage 下 Sound 实例计数,全程==1。若 Laya demo 实际采用 Scene.open 多场景结构,额外补一步真实场景切换用例并在 notes 注明与 Unity 原版单场景结构的差异。
- 期望:   全程任意时刻 Sound 实例数恒为 1(合成注入的重复实例被立即销毁,首个实例存活);UI 面板切换与清场后音效子节点仍可按原名字查找到并正常播放;无叠音/双重播放,无查找失败报错。
- 判据:   ☐ 任意帧 Sound 实例计数 == 1;合成注入第二实例后次帧新节点已销毁、首实例存活(L3 场景脚本断言)  ☐ 首实例经菜单↔对局 UI 往返切换 2 次(含 ClearTheScene)后仍存活且 activeInHierarchy == true  ☐ 切换后 ButtonClickSound/ExplosionSound 等子节点按名字可查找且播放无报错  ☐ 人耳确认无叠音(同一音效不重复双声)
- 半自动辅助: 截图与参考图像素比对(仅供参考,不替代肉眼)
- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______

## [ ] HV-012 · TileColor-ui
- 代码类型: E2   lane: human   进人工原因: 像素/手感/音频,无界面采不到
- 复现步骤: 1) 运行 Laya demo 场景,默认 Vars.color=3,生成 20x10 瓦片网格;2) 目视检查所有瓦片均已着色;3) 通过调试入口将 Vars.color 设为 5 并重新生成网格(或推进关卡触发 AvailableMoves 升档),确认出现 5 种颜色;4) 与 Unity 原版同屏/截图对照各色观感;5) 点击同色相邻块,确认消除分组与肉眼颜色分组一致。
- 期望:   瓦片呈现 5 档调色板:索引0≈青蓝(51,178,229)、1≈黄绿(153,204,0)、2≈红(255,66,66)、3≈橙黄(255,186,51)、4≈紫(153,102,204)(0..1 色值×255 换算);无未着色(纯白)瓦片;着色在瓦片出现当帧完成,无闪白;颜色观感与 Unity 原版一致。
- 判据:   ☐ 默认 Vars.color=3 时仅出现前 3 种颜色,无白块/错色块  ☐ Vars.color=5 时 5 种颜色齐全且与 Unity 参考观感一致(色相不混淆)  ☐ 瓦片生成当帧即着色,无先白后染的闪烁  ☐ 肉眼颜色分组与同色消除行为一致(不存在看着同色却不消的块)
- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______

## [ ] HV-013 · TimeModeTimer-ui
- 代码类型: F   lane: human   进人工原因: 像素/手感/音频,无界面采不到
- 复现步骤: 1) 启动 Laya demo,进入 Time Mode;2) 消除若干方块攒一点分数(让 Vars.score>0);3) 调试面板把 timer 改为 2(或等满 61 秒);4) 观察倒计时归零瞬间及之后的画面。另跑一次首次启动(无 bestScoreTime 存档)的场景。5) 重新进入 Time Mode,确认倒计时从 61 重新开始。
- 期望:   归零当帧:棋盘方块/列/边框/小分数飘字全部消失(两次 ClearTheScene 幂等执行无报错);Game Over 菜单弹出,Score 文本显示 "YOUR SCORE: <当前分>"、BestScore 文本显示 "BEST SCORE: <LocalStorage 存档值,无存档为 0>";倒计时文本节点隐藏且数字不再变化、不出现负数。
- 判据:   ☐ 归零当帧场景被清空(tile/column/border/score 四类对象全部移除),两次 ClearTheScene 调用幂等无报错,且 gameOverMenu 由隐藏变为显示  ☐ Score 子节点文本 == "YOUR SCORE: " + Vars.score(与实际得分一致),BestScore 子节点文本 == "BEST SCORE: " + LocalStorage 的 bestScoreTime(首次无存档时显示 0)  ☐ 倒计时节点自身 active=false,文本停在最后值,全程未闪现 "-1"  ☐ 重新进入 Time Mode(节点 re-enable)时倒计时从 61 重新开始
- 验收人: ______  日期: ______  结论: ☐通过 ☐不通过  备注: ______

