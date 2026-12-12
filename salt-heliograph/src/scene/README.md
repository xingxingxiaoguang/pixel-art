# 盐镜站的装配

[world.js](world.js) 把旧海床、检修桥、主信号塔和西侧修造区接成一条工作路线。[terrain.js](terrain.js) 用三角网格画盐沟、裸露层理与盐壳地块，[station.js](station.js) 实现失顶建筑、储能罐、起吊替片和巡镜员。[optics.js](optics.js) 组装断镜背架、裸露驱动、东阵故障镜、观测台与临时旁路。

布局用沿地平线的 u 和沿视深的 v 记录，函数 [ground](geometry.js) 将它们转换成 Kit 的 x/z。机位与光向集中在 [art.json](../art.json)，玩家可在作品入口切换六个取景点。每个图鉴资产可以通过页面参数 `?asset=A01` 一类的编号独立预览。
