# 能力地图 · 从所需结果到通用接口和实例

先用左侧的问题确定要解决什么，再读相关接口和实例。下文的“可复用”指输入条件和坐标约定成立时，可以直接采用该调用或实验方法。“本作品决定”说明换题材后由创作意图或已有资产重新确定的部分。综合示例均来自同一座修帆所，各能力可以独立选用。

## 画面与装配之间往返

| 需求 | 接口、适用条件与复查 |
|---|---|
| 从图上选落点、看投影占幅 | [framing](src/core/framing.js) 提供 `groundXZ / groundPoint / localBasis`，取景时用 `__pixelScene.framing.at / project / align / bounds`。二维坐标给定后仍需指定实际承载高度。[单位与示例](ARCHITECTURE.md#把取景和画面检查接回装配) |
| 复查层次、遮挡和运动 | [源码取景](course/fieldwork/inspect.md) 用 `--brief` 查目的、遮挡与源码，`--object` 跨机位找物件，`--region` 统计和放大局部。标注不会改变描边。[按画面问题找试验](experience/INDEX.md) |
| 拿屏幕位置回查实体 | `--pick` 按像素中心读可见分件，`--project` 投影 Kit 点，`--surface` 列出 x、z 上方的几何面，`--nearby` 查邻近投影框。程序中也可用 `__pixelScene.raycast({xz:[x,z]})`。 |
| 为远景或标牌混入原生 PNG | [pixelPlane](src/core/pixel-plane.js) 在指定 Kit 安装点放置硬边图层，模型注册后参与深度遮挡。复杂穿插需要分层。 |
| 从同一份模型发布透明件 | [独立取景与裁切](starter/README.md#在整景和单件之间复用同一份造型) 用当前资产的安装点计算锚点。修帆所的 `npm run sprites` 可直接试用。 |
| 静态场景多次换机位 | 投影体、光向与有效范围固定时可选 `art.staticShadows`。[缓存更新](ARCHITECTURE.md#诊断与投影的开销) |

## 造型与细线

| 想得到的结果 | 可复用的机制与条件 | 在示例里看什么，本作品决定什么 |
| --- | --- | --- |
| 物体在目标尺寸下保留可辨认的轮廓 | Kit 提供体块、柱体、坡面和自定义面，尺寸以原生像素约定表示。参照相同投影大小比较两个几何版本，才能判断简化是否有效。[Kit](src/core/kit.js) | [造型对照](references/README.md#造型)把缩小原型与重画的小型轮廓并列。可照用比较条件；保留哪些特征、轮廓是否夸张，取决于当前形体和观看目的。 |
| 门窗、连续栏杆或可重复台阶跟随结构 | `wallWithOpenings / railing / ladder / stairs` 接收位置与间隔。叠面开口适用于看见门窗表面的情况。[构造原语](src/core/kit.js) | [主棚](src/scene/buildings.js#L56)用墙的局部尺寸安放构件。可抄构件与墙一起定位的方式；数量、尺度、通透程度与材料需要重新定。 |
| 细线连续且能被其他物体遮住 | `ribbon` 给直线指定投影宽度；`cable` 与 `cablePoint` 共用抛物线，分别用于画弧和取挂点。端点在三维空间，屏幕宽按当前 2:1 机位计算。[线带](src/core/kit.js#L210) · [悬索](src/core/kit.js#L233) | [晾帆索](src/scene/ropewalk.js#L6)让夹点跟随弧线。可直接抄取点关系；固定在哪里、拉紧还是下垂、需要多宽以及是否免描边由本作品决定。[细杆实验](references/README.md#细线与细杆) |

## 像素文字与标牌

`layoutGlyphs` 用作品自己的点阵排出文字，`glyphRuns` 给出连续同色的笔段。修帆所的帆布店用它把“布行”写在柜台上方，试排命令 `npm run glyphs` 读取的也是店里这份字稿。可以照用的是先排整行、再回真实机位辨字的方法。店名、笔形、配色和承载面由作品决定。[店铺实景](index.html#sail-loft) · [字稿与试排方法](course/visual-language/lettering/README.md)

## 地面与高差

需要在固定位置画图案时，可以把材质编号写入 `GroundPainter` 的格点。修帆所的 `paintYard` 先铺大块地面再添痕迹。[索引画笔](src/core/ground.js)与[成团细节、积尘和去孤岛](../tools/groundkit.mjs)可以直接使用；索引范围、图案的走向、底色和细节颜色要按当前布局确定。在索引地面里，碎石或浮土至少用两个相邻格成团，细节与底色的中阶明度差小于 18，最后用 `denoise(gp, 2)` 清孤岛。新场景的孤立高对比像素预算为 0.12%；已登记的旧作品按各自基线检查。这是选择索引地面时的构建约束，不能据此推导整幅作品需要低对比。[地面检查](../tools/check-ground.mjs)[作业坪源码](src/scene/yard.js#L9)

需要连续贴图时，先摆好网格，再用同一世界坐标求 UV，参考[分块铺纹](src/scene/quay.js#L7)。需要几何起伏时，`sectionSurface(profiles)` 根据有序断面生成三角面，`heightAt(x,z)` 用同一表面求高度，超出范围返回 `null`。可直接用[断面与高度查询](src/core/sections.js)；轮廓、分带和承载层由当前场地决定。两种铺装在同一机位的区别可看[作业坪对照](index.html#yard)。

## 模型与材质

已有刚性模型可以按“加载 → 对齐单位与枢轴 → 注册到场景”的顺序保留层级和 UV。该顺序可照用，源文件、单位比例、目标落点和编号取自自己的输入。[通用接线和参数](starter/README.md) · [绞盘实装](src/scene/winch.js)

生成材质时，`createPalette` 将本项目的命名颜色映射到编号，`colorTile` 可把绘制的颜色变成重复贴图，`tiledBox` 根据部件尺寸安排 UV。可直接复用查色和铺纹机制。修帆所的[同色材质板](references/README.md#材质)展示了怎样确认识别度来自笔触排列；其中的颜料、纹理周期和磨损原因是作品内的决定。[色板](src/core/palette.js) · [贴图工具](src/core/texture.js)

## 光色与边线

光向与有效范围影响明暗和投影，编号与法线影响边线。若几类模型需要处在同一光照中，可以照[示例布光](src/theme/lighting.js)把主光交给管线，并为当前几何确定 `world.bounds`。需要表面处理时使用 `createWorld({surface})`；需要根据整个画面的深度和法线做局部效果时接入 `world.atmosphere`。直接可复用的是接入位置和坐标换算。光源形状与色调、分阶程度、哪些轮廓需要边线、是否有雾，应能追溯到当前作品的表达意图。[门灯的实际接法](src/theme/coastal-light.js) · [基础色与线色实验](references/README.md#色阶与描边)

## 运动与透明

用绝对时间驱动姿态，`freeze(t)` 才能重复得到同一状态。[旗与烟](src/scene/weather.js)示范离散姿态与连续变化共用更新器；可复用参数与定帧逻辑，动作内容和频率另定。连续透明度和有序抖动会产生不同边缘；若用抖动，要明确网点应固定在物体、世界还是屏幕上。按照[透明与移动实验](references/README.md#透明与移动)平移一像素并对齐比较，可查出图案是否漂移。所需边缘形态和透明背景来自交付条件。

## 取景与交付

复用相机相位检查、命名机位、定帧和原尺寸截图。这些工具能服务不同题材。看[示例机位](src/art.json)时，可以拿走字段结构；镜头数、范围、目标坐标、输出大小和播放时长都由当前任务决定。文件用途、依赖、命令和产物位置见[验证与交付](course/delivery/README.md)。已经看到意外结果时查[问题诊断](course/questions.md)，需要进一步查函数及真实调用可翻[示例实现索引](references/implementation.md)。
