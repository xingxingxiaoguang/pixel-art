# 修帆所附录 · 场景装配与物件索引

这里保存的是一部作品。要找整套布局，打开 [world.js](world.js) 的 `buildWorld`。要学一项做法，可以直接从下面一个小函数开始。例如把晾帆换成巷口挂灯，只需要借用取线上挂点的办法，杆、布、夹子及它们在船厂里的坐标都可以换掉。

| 看到的东西 | 从哪个文件、哪个函数读 | 换成自己的场景时怎么用 |
| --- | --- | --- |
| 两个瓷瓶之间的悬线、吊臂下面的竖线 | [boatyard.js](boatyard.js) 的 `powerLine` 和 `derrick` | 先找真实的固定点，再区分拉紧的索和松弛的线。受力状态决定用直线还是弧线。瓷瓶间距、吊臂角度和悬挂物属于这座船厂。 |
| 挂在弧线上并且恰好接触索具的夹子 | [ropewalk.js](ropewalk.js) 的 `sailLine` | 让夹子和索具调用同一个 `cablePoint`。改成彩旗、串灯和垂下的标牌时，仍可从这条曲线上取位。裁片长度、疏密和颜色另选。 |
| 空船壳、工作船、张开的红帆 | [boatyard.js](boatyard.js) 的 `hull / slipway / workBoat / gaffCutter` | 沿长度取几组横剖面，可以同时控制外壳、内部结构和轮廓。红帆的形状由共边的布条拼出。船首的尺度、油漆和这套帆装都由本作品选择。 |
| 索引平地上的轮印和排水沟 | [yard.js](yard.js) 的 `paintYard` | 先铺大片底土，再画有来处和去处的痕迹，最后画成团的积沙。新题材需要自己决定人从哪里走、车向哪里转、什么地方长期积水。 |
| 两片石板跨过接缝还对得上纹 | [quay.js](quay.js) 的 `paving` | 先把各块摆好，再按同一世界坐标生成 UV。晾帆架 `dryingRack` 和岸边浮标 `shoreFurniture` 则是这个工位的道具。 |
| 坡岸、栽植、跨坡滑道与潮尺 | [terrain.js](terrain.js) 的 `buildShore / plantBank`；[ropewalk.js](ropewalk.js) 的 `launchRails`；[tide-station.js](tide-station.js) 的 `tideStation / reef` | 地表和物件共用同一组断面数据。移到山道时，可以保留查询高度的做法，重定坡肩和石阶。验潮站的刻度、礁脊走向只针对海岸。 |
| 有门窗的墙、带贴图的屋顶、可远看的灯塔 | [buildings.js](buildings.js) 的 `buildLoft / pitchedRoof / beacon` | 墙体用 Kit，屋顶也可以用真实 UV 模型。灯塔有详细和简化的两种画法，可对照小图里仍然能认出的特征。 |
| 开敞棚、铺开的裁片和高架水罐 | [spar-shed.js](spar-shed.js) 的 `sparShed / cuttingFloor / waterTank` | 开敞建筑靠前柱、后梁和货物相互遮挡来表现空间。参考它如何留出通透的轮廓，再决定自己棚子里有什么。 |
| 栈桥、人物与小船 | [props.js](props.js) 的 `pier / dockhand / cutter` | 桥面先保持连续，再用端桩和跳板改变剪影。人物缩小时留下帽沿和脚。可以借用这种取舍，重新设计人物身份和动作。 |
| 与 Kit 木座摆在一起的导入设备 | [winch.js](winch.js) 的 `addWinch`，源资产在 [models/winch.gltf](models/winch.gltf) | 可以照用加载、定单位、校准底脚、注册模型的顺序。绞盘底座的偏移与换算倍率只适用于这个模型和这两个工位。 |
| 门灯、炊烟、按姿态换帧的旗 | [buildings.js](buildings.js) 定灯和烟囱的位置，[weather.js](weather.js) 的 `harbourWeather` 创建烟和旗 | 光源或烟的起点应和实际几何共用落点。用绝对时间求姿态，能在烘焙时回到同一帧。烟量、旗形与周期由作者决定。 |
| 同一幅画切换铺地或边线 | [choices.json](choices.json) 列出名字，[choices.js](choices.js) 检查取值，[world.js](world.js) 选择地面和边线，[主题色板](../theme/palette.js) 选择投影色 | 新题材只有在同一职责确实有不同画法时才需要设计选择。不同物件可以各用合适的方法，沿用同一套管线。 |

## 布行与修帆棚

在[这一机位](../../../isometric-pixel-template/preview.html#frame=sail-loft)，左边是临街的帆布店，右边是修帆棚。要改牌上的字，编辑[店名和点阵](../theme/shop-sign.json)。要移动柜台、布卷或牌面，看 [clothShop 与 fascia](cloth-shop.js)。同一份字稿如何试排、怎样把识别笔画换成自己的风格，见[像素字形](../../../isometric-pixel-template/course/visual-language/lettering/README.md)。要改右边的门灯，查[灯光、表面痕迹和整幅画的效果](../theme/README.md#灯光表面痕迹和整幅画的效果)。

要编辑本作品使用的机位，改 [art.json](../art.json) 中的 `frames`。想看只保留一项变量的实验，可直接比较[裸岸与种植后的坡岸](../../../isometric-pixel-template/references/README.md#地形)，或从[能力地图](../../../isometric-pixel-template/CAPABILITIES.md)比较画法，确定做法后查[函数和实际调用](../../../isometric-pixel-template/references/implementation.md)。
