# 修帆所附录 · 通用接口和实际调用对照

如果你还在选画法，先从[带图的能力地图](../CAPABILITIES.md)看效果。这里按创作问题列出接口和调用方。每一行先给你能直接调用的工具，再给一个已经画出来的例子。例子的尺寸、颜色和布局由修帆所的作者选择。轮到你做另一部作品时，第三列告诉你先换什么。

[造型与细线](#造型与细线) · [地面与高差](#地面与高差) · [模型与材质](#模型与材质) · [光色与边线](#光色与边线) · [运动与透明](#运动与透明) · [取景与交付](#取景与交付)

## 造型与细线

假设你要做一根路边电杆。先想清楚，在最后的图里，观众能看见木杆朝光、背光的两面，还是只能看见一根细线？前一种适合用圆柱搭杆身，后一种适合直接指定屏幕线宽。两种做法能出现在同一根杆上。可以用圆柱搭主体，再从横担上的瓷瓶接出一像素宽的线。[两种线宽的原图](./README.md#细线与细杆)

| 想画什么 | 可以复用什么 | 从哪个例子学，自己决定什么 |
| --- | --- | --- |
| 在最终像素网格上搭建筑 | [Kit](../src/core/kit.js) 的 `box / tbox / gable / shed` 搭墙身、收窄的体块和坡屋顶。`tri / quad` 可以画原语以外的剪影。 | [nativeBuilding](./foundations.js#L9) 把同一栋屋子分三个阶段搭出来。先按成品上的门高定比例，再决定建筑轮廓。 |
| 门窗、贴花、栏杆、梯子和台阶 | [Kit](../src/core/kit.js) 的 `wallWithOpenings` 在墙面上画门窗和窗框。`patch` 把一块色斑贴到指定四边形。`railing / ladder / stairs` 根据端点和步距搭结构。 | [buildLoft](../src/scene/buildings.js#L56) 示范怎样让门窗跟墙走，[tideStation](../src/scene/tide-station.js) 示范怎样向水边逐级降阶。这个门窗工具用叠面表现开口。需要从门洞看穿墙时，作者要在几何上留空。 |
| 木杆、罐体、船腹和不规则岩石 | [Kit](../src/core/kit.js) 的 `cyl / cylX / cylZ` 可沿三个轴造柱体。`rock / octa` 提供有棱面的体块。`mulberry32` 可让同一种变化在下次构建时重现。 | [水罐和支架](../src/scene/spar-shed.js)、[船身的横剖面](../src/scene/boatyard.js)和[礁石](../src/scene/tide-station.js)用了不同做法。船首要多尖、岩石在哪成团，由题材和观看距离决定。 |
| 一像素的天线、吊索和下垂电缆 | [ribbon](../src/core/kit.js#L210)、[cable](../src/core/kit.js#L233)、[cablePoint](../src/core/kit.js#L12) 分别画直线、画悬索、找索上某个挂点。宽度按原生像素给，端点仍在三维空间，能被前面的物体挡住。 | [powerLine 和 derrick](../src/scene/boatyard.js) 分别接架空线和垂直吊索。[sailLine](../src/scene/ropewalk.js#L6) 用同一条曲线挂夹子。你要给出固定点、松紧程度，以及线经过什么背景才读得清。 |
| 字形跟着牌面投影和遮挡 | [layoutGlyphs 与 glyphRuns](../src/core/glyphs.js) 排出整行与同色笔段。 | 帆布店的 [fascia](../src/scene/cloth-shop.js) 把笔段画到柜台上的招牌。用自己的文案确定字宽、板面和色值。[店面实景](../preview.html#frame=sail-loft) |
| 物件缩成十几个像素仍然认得出 | 可以用同一套 Kit 另画小尺寸的轮廓。把两个版本摆到相同投影尺寸，再比较它们。 | [sizes 对照](./studies.js#L32) 同时展示完整、直接缩小和重新归纳的灯塔、人物与船。小灯塔留下挑檐和色带，小人物留下帽沿和靴子。你的物件需要保住哪两三个特征，由你挑。[对照图](./README.md#造型) |

## 地面与高差

先把地面上的两个问题拆开。车辙弯向哪里，是一张平面上的图案问题。滑轨在坡肩处应该降多高，是几何问题。前者可以直接画格点，后者得先有一块可查询高度的地表。船厂在一处场景里同时用到了两者。

| 想解决什么 | 可以复用什么 | 去哪里看实际画法 |
| --- | --- | --- |
| 在平地上逐格画路、沟和补丁 | [GroundPainter](../src/core/ground.js) 用 `rect / set / get` 写读材质编号。[createWorld](../src/core/world.js) 接收 `paintGround`，把图放到平面上。`art.ground` 给出整数原点和方形索引图的边长，`groundArea` 可以裁出其中一块并抬高。 | [paintYard](../src/scene/yard.js#L9) 先铺面，再画双辙和排水沟，最后加积沙。[terrain.js](../src/scene/terrain.js) 把选中的画法传给总装。换成菜地时仍可用这些工具，垄距与土的配色重新定。 |
| 石子、灰尘有团块，地表安静 | 共用的 [groundkit](../../tools/groundkit.mjs) 提供 `speckle`、`dustPatch`、`denoise` 和 `measureNoise`。[ground.js](../src/core/ground.js) 提供确定性的 `hash2 / vnoise / fbm`。 | [paintFlat 小样](./foundations.js#L102) 比完整船厂短。先观察碎石相邻的几格，再看它与底土的明度差。按你的地面选接近底色的材质；仓库的[地面检查](../../tools/check-ground.mjs)会用这套颜色计算孤立亮点。 |
| 地板由多块模型拼成，接缝处花纹要接得上 | [planarUV](../src/core/texture.js#L35) 将摆好后的顶点投到同一组世界坐标。UV 就是模型表面用来取贴图的位置。 | [paving](../src/scene/quay.js#L7) 把两块石板放好、更新世界矩阵，再给它们同一重复间距。改成湿砖路时，你可以换图案和间距，保留这套对齐步骤。 |
| 画坡面，并让道具脚底贴住它 | [sectionSurface](../src/core/sections.js) 连接点数相同的一组断面。`paint` 画出三角形，`heightAt(x,z)` 在这些三角形上求高度，查询到范围外返回 `null`。 | [buildShore 与 plantBank](../src/scene/terrain.js) 先定草台、坡肩、浅水的位置，再种草摆石。[launchRails](../src/scene/ropewalk.js#L42) 让下水轨道沿同一表面折下去。桥面与桥下地面要各自选支撑物。 |

**怎么选。** 要单独指定每条轮印，就用索引地面。要复用现有石砖纹理并让它跨块连续，就用共享 UV。要改变岸的剪影，就调整断面。同一块船厂作业坪一次只铺一种表面，作业坪旁边始终可以有坡岸。[在同一个位置比较](../preview.html#frame=yard)

## 模型与材质

模板有两条接入几何的路。一条接收你用像素尺寸画的 Kit，另一条接收带原材质的 Three 模型。选好一件物体走哪条，两类物体就可以在同一机位互相遮挡、共同投影。修帆所的木座是 Kit，放在上面的绞盘来自 glTF。

| 需求 | 可以复用什么 | 应该参考或重画什么 |
| --- | --- | --- |
| 给 Kit 的每种材质指定亮、暗和边线 | [createPalette](../src/core/palette.js) 把命名颜色做成查色表，返回材质编号 `M`。一种材质可给单色，也可依次给亮、中、暗、描边、投影五种颜色。 | [修帆所的颜色](../src/theme/ramps.json)可用来研究同一材质的冷暖变化。新题材的颜色由你画。[主题文件导览](../src/theme/README.md) |
| 给模型画木纹、铁皮、布褶、砖缝 | [colorTile](../src/core/texture.js) 接收画笔函数，生成可平铺的彩色贴图。`tiledBox` 按面尺寸安排 UV，同一纹样在长梁上会多重复几次。 | [makeMaterials](../src/theme/materials.js#L55) 是四种材料的笔触配方，[pigments.json](../src/theme/pigments.json) 是所用颜料。看[同色材质板](./README.md#材质)分辨各自靠什么纹理被认出来，再画你的纤维、接头和磨损。 |
| 导入自己的 glTF 或 GLB，按已知尺寸放稳 | [loadRigidModel](../src/core/load-model.js) 异步读取刚性层级，[placeModel](../src/core/placement.js) 按源模型枢轴、单位换算和转角摆放。[addModel 所用的适配器](../src/core/models.js) 让各子网格保留材质和 UV。 | [addWinch](../src/scene/winch.js#L6) 演示完整调用。[混合实验](./README.md#混合建模) 给两个绞盘同样的基座。迁移时先量一个已知长度，再找脚底，最后定光和边线。整套布局的资产与实例可沿用相同的放置关系，不过缩放要从目标工程的数据重新确定。 |
| 一套剖面画出几种相关的形状 | [tri / quad](../src/core/kit.js) 可以接收你算出的点，生成参与同一渲染流程的面。 | [hull、slipway、workBoat](../src/scene/boatyard.js) 用同一组横剖面对齐船壳、肋骨和甲板。可以借这个做法组织隧道、棚架或车身；横截面的形状和开敞程度取决于你要画的对象。 |

**手上是一整个旧场景时**，把地图的实例记录与资产文件分开查。一份资产可以对应多处摆放，各处需要保留自己的变换与编号。修帆所[在两个工位注册同一源设备](../src/scene/world.js)就展示了这种关系。可以沿用加载、放置、注册的顺序；原输入的资产标识、实例坐标以及单位换算都应保存在自己的场景层。[装配决策](../course/construction/README.md)

导入路线的现成例子覆盖刚性物件。若素材依赖骨骼动作或外置纹理，需另行安排动作播放与资源打包。模板的现成离线示例使用可随页面打包的模型数据。[加载入口](../src/core/load-model.js) · [构建时处理的文件类型](../build.mjs)

## 光色与边线

先看基础色块，再单独看边线。屋顶的方向画错了，换线色也修不好。反过来，两个共面的箱子在基础色图里连成一片，可以借对象编号区分各自的边。

| 需求 | 管线提供什么 | 作者要做什么，参考哪里 |
| --- | --- | --- |
| 让 Kit 和 UV 模型的亮面与投影方向一致 | [createPipeline](../src/core/pipeline.js) 读取光向与场景范围 `bounds`，为投影确定范围。作品提供 `world.keyLight` 时，原生模型的方向光也使用这个范围。 | [lightHarbour](../src/theme/lighting.js) 给原生模型加天光和日光。[buildWorld](../src/scene/world.js) 给出范围。新作品选自己的光向、亮度、补光色以及需要接住阴影的区域。 |
| 让投影统一偏冷，或逐材质指定颜色 | [色阶表](../src/core/palette.js) 接受作者给的第五行投影色。 | [主题 palette.js](../src/theme/palette.js) 演示何时保留原色，何时用 [coolShadow](../src/theme/cool-shadow.js) 从暗阶推导。这是船厂 `shadow` 选项的两种取色方法。 |
| 分清外轮廓、同一物件的折角和相邻物件的接缝 | [像素着色器](../src/core/shaders.js) 比较深度、法线和对象编号。[Kit.group / tag](../src/core/kit.js) 分配组号和组名，导入模型可在 `addModel` 时给 `id` 与边线查色编号 `ramp`。 | [edgeTypes 和 edgeGroups](./foundations.js) 把三种边分开演示。[船厂总装](../src/scene/world.js) 将组名接到作品的线色。给需要区分的实例分配不同 ID，特别留意多个 Kit 各有自己的编号起点。 |
| 保护一像素线芯，或让灯泡保持亮色 | [F_NOLINE 与 F_EMIT](../src/core/kit.js) 分别控制免描边与跳过漫反射分阶，可单独用或组合用。 | [船的支索](../src/scene/props.js) 保留自己的线色，[工作灯](../src/scene/buildings.js) 的灯泡保持亮色。要让附近地面也受灯照，再画局部光。 |
| 给一类表面加水痕，把远树成组淡化，或在墙面上画灯光 | [createWorld](../src/core/world.js) 可接收 `surface` 定义 Kit 如何着色；`addMesh` 可给某组几何不同的参数。画面合成时可接入 `world.atmosphere`。 | [coastalSurface 和 lampSpill](../src/theme/coastal-light.js) 分别示范表面处理和根据真实灯位合成光池。[world.js](../src/scene/world.js) 选定远树与灯位。海雾颜色、强度和木柱水痕都是船厂的画法。 |

## 运动与透明

同一面旗上可以同时出现两种决定。旗的姿态每隔几帧换一次，布尾则只画出一部分像素，让背景从空隙里露出来。到了烟雾，连续透明度通常比打孔更合适。先分清自己在决定动作节奏，还是决定每个像素遮住多少背景。

| 需求 | 可以复用什么 | 去哪里学，哪些由作品决定 |
| --- | --- | --- |
| 让烟与底色柔和混合 | [模型适配](../src/core/models.js) 和[最终合成](../src/core/shaders.js) 保留透明度。实验用透明材质并关闭深度写入，让后面的颜色透出来。 | [transparency](./studies.js#L93) 在透明底上只画一片半透明色块。[harbourWeather](../src/scene/weather.js#L8) 再把烟团放到烟囱上。烟的大小、速度、消散曲线由作者决定。 |
| 用整颗像素表现布边、薄尘或稀疏覆盖 | [Kit.vq / ribbon](../src/core/kit.js) 可为面片或端点设置覆盖率。着色器用有序图案决定留下哪些像素。`coverageSpace` 可把图案固定在物体、世界或屏幕上。 | [stipple](./studies.js#L106) 展示半覆盖，[移动对照](./README.md#透明与移动)解释为何物体移动时常选默认的 `object`。地表固定纹样可选 `world`，始终贴屏的网点可选 `screen`。 |
| 旗帜换姿态、烟连续移动，还能回到同一帧 | [sampleTime / freeze](../src/core/pipeline.js) 将离散时间和连续秒数交给 `world.updaters`。作者用绝对时间算姿态；回拨或重复烘焙都能取得同一状态。 | [harbourWeather](../src/scene/weather.js#L8) 用第一项选旗帧，用第二项计算烟的位置和透明度。`animation.stepFps` 控制动作采样，`renderFps` 限制实时刷新，`bake.fps` 决定导出动画多久取一帧。 |

## 取景与交付

要把一张 png 放进游戏，只需取一帧。要把带动画的街角交给二维播放器，就按时间多取几帧。要交给另一个三维项目继续搭景，则导出网格。可以从同一个工程得到这三种结果。

| 想得到什么 | 在哪里运行，结果在哪里 | 实现与使用条件 |
| --- | --- | --- |
| 一个自己的项目 | 在仓库根运行 `npm run scene:new -- my-scene`。默认复制空场景。明确要改编修帆所时加 `--example harbour`。 | [命令入口](../../tools/new-scene.mjs) · [复制哪些文件](../../tools/lib/scaffold.mjs)。想带走某组画法时看[选择说明](../preview/README.md)。 |
| 像素稳定的取景 | 在项目的 `art.json` 选画幅、相机目标、取景宽度和命名机位。各机位的目标 x/z 取同奇偶整数。平移按整数像素计算。 | [坐标与视野](../src/config.js) · [相机、平移与定帧](../src/core/pipeline.js)。较窄的视野裁取较小范围，原生模型的像素密度相同。想改变识别度，回到造型本身。 |
| 一张干净截图，或者看图排错 | 在已构建的作品目录运行 `npm run shot`，看 `shots/` 中的原图和两倍最近邻预览。在修帆所可执行 `npm run shot -- --frame rigging --pass id --time 0`。 | [shot.mjs](../../tools/shot.mjs) 可选 `base / normal / id / final`。基础色看材质，法线看面朝向，ID 看物件分组，最终图看合成。[四种图怎么读](../ARCHITECTURE.md#从哪张图查问题) |
| 单张二维图或无损循环动画 | 在项目的 `art.json` 中设置 `"bake": {}` 取静帧。选好 `time / count / fps` 后运行 `npm run build`。每个机位会有 PNG，多帧另有 WebP，文件在 `baked/`，顶层 `index.html` 为自包含的二维播放器。 | [烘焙命令](../../tools/bake-scene.mjs) · [二维播放器](../../tools/lib/baked.html)。省略 `bake` 时顶层入口为实时三维页；需要同时保留这个入口并另出图片，可运行 `npm run bake`。 |
| 可以交给三维工具的模型 | 在已构建的作品目录运行 `npm run export`。取 `export/model.glb`、配置清单及配套三维页。 | [导出命令](../../tools/export-glb.mjs) · [网格与颜色转换](../src/export.js)。GLB 保存取样时可见的姿态和材质；最终屏幕描边、局部光合成和动画循环请取二维成品。 |
| 确认地面、机位，或重跑教学对照 | 作品里 `npm run check` 检查选用的索引地面和像素相位。模板目录的 `npm run studies` 重画单项对照，`npm run preview` 重做同景组合。 | [地面检查](../../tools/check-ground.mjs) · [机位检查](../../tools/check-pixels.mjs) · [单项实验](./render.mjs) · [组合预览](../preview/build.mjs)。行数和金标脚本是仓库里部分旧作品的维护工具。 |

想看完整链路，读[从场景到成品](../ARCHITECTURE.md)。只需要某个结果时，可以直接从上表对应的例子动手。
