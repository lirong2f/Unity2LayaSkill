# L3 集成测试:消除主链跨模块协同

真实 Laya 引擎里程序化搭最小 gameplay 场景,跑消除主链,断言跨模块聚合状态符合 ColorBlocks 规则。
**重跑:** `node reports/l3-test/run-l3.cjs`(退出码 0=全断言通过)
**覆盖协作:** NearbyTilesWithSameColor-core(主链)· Vars · TileColor-core · Score-core · ArrangeColumns · AvailableMoves-core · AddNewTiles-core · CreateTiles-core(工具)
**场景:** 5×5 棋盘,(0,2)(1,2)(2,2) 同色孤立块。点击(1,2)预期:combo=3 / numberOfTiles 25→22 / score=9 / combo清零 / 解锁。
**方法论:** 引擎真实主循环模式(组件经引擎激活,destroy 才触发 onDestroy)—— 见知识候选 cand-l3-engine-loop-recipe。
