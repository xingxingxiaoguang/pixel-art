# 从场景数据到交付像素

Kit 几何经 `world.addMesh` 注册，带原材质的模型层级经 `world.addModel` 注册。二者可以共用同一机位、深度关系和离屏通道。下面以修帆所的电缆和绞盘追踪这一过程。可以直接复用的是坐标换算、注册入口和绘制顺序；尺寸、落点、材质与光色来自当前作品。新题材可以从[空白工程接线](starter/README.md)调用同样的机制。

## 第一步　由作品组装场景

应用从 [main.js](src/main.js) 启动，等 [scene/world.js](src/scene/world.js) 的 `buildWorld()` 返回完整的场景，才开始第一帧。修帆所在这里选了哪块地用索引图、哪几棵树需要淡化、绞盘放在哪里。生成一个空白项目的时候，这个位置换成很短的 [starter/scene/world.js](starter/scene/world.js)。把自己的东西加在这里即可。

`createWorld({ palette, paintGround, groundArea, surface, coverageSpace })` 是两种项目共用的入口。这些参数都可选。只做基于色板的几何时，给它一份作品色板就能开始。需要平地时再给绘制函数和范围，需要自己的 Kit 明暗处理时再给 `surface`。每个场景各自持有地面和光照参数。[core/world.js](src/core/world.js)

## 第二步　把物件放到同一把尺上

**电缆的尺是成品像素。** 在固定的 2:1 等距投影中，沿地面 x 或 z 轴走一格，画面横移一像素、纵移半像素；高度加一格，画面上移一像素。Kit 内部把地面一格换算成 √2 个世界单位，把高度一格换算成 2/√3 个世界单位。船厂用这一约定定位两根电杆，再用 `cable` 指定一像素宽的导线。收紧或放松电缆时，夹点也通过 `cablePoint` 从同一条弧上取。[坐标换算](src/config.js) · [线宽的实现](src/core/kit.js) · [挂帆夹点](src/scene/ropewalk.js)

**绞盘的尺来自源模型。** 先量底座有多长，决定一米等于场景里多少世界单位，再选支脚中心作为枢轴。`placeModel` 先抵消源枢轴的偏移，等比缩放和旋转，再把这个点放到以 Kit 格子表示的目标位置。`yaw` 使用弧度。最后交给 `addModel` 时提供独立对象编号和边线所用的材质编号。原来的贴图继续决定绞盘表面的颜色。[绞盘实际调用](src/scene/winch.js) · [落点换算](src/core/placement.js) · [子网格如何保留原材质](src/core/models.js)

**坡面的尺来自实际画出来的三角形。** 搭一条从岸上降到水面的轨道时，可以沿轨道多取几个点，用同一个断面的 `heightAt(x,z)` 查询脚下高度。遇到桥面和桥下两层支撑时，由场景决定道具应查询哪一层。[断面与插值](src/core/sections.js) · [下水滑轨](src/scene/ropewalk.js)

## 第三步　先画表面，再合成一张图

离屏绘制的意思是先把中间结果画到几张临时图里。颜色图回答“这里原本是什么颜色”，深度记录“最先看到多远的表面”，法线表示“这片面朝哪个方向”，对象编号表示“这个像素属于哪个物件”。合成时才有条件区分船身的外缘、一块船板的折角和相邻两艘船的接缝。[绘制顺序](src/core/pipeline.js) · [像素合成](src/core/shaders.js)

| 作品想改变什么 | 应在哪一层接入 |
| --- | --- |
| 改木柱的亮暗或雨痕 | 给 `createWorld` 传 `surface`。`shade` 负责 Kit 的光照分阶，`finish` 可对表面颜色作最后处理。场景可在 `addMesh` 时给一组几何单独的参数。[coastalSurface](src/theme/coastal-light.js) |
| 让导入模型和 Kit 的投影方向一致 | 作品提供光向和 `world.bounds`，管线按范围安排阴影相机。将作品的 Three 方向光设为 `world.keyLight`，再为要投影或接收阴影的模型设置相应属性。[lightHarbour](src/theme/lighting.js) · [船厂的范围](src/scene/world.js) |
| 让同一艘船用一组线色 | 在场景里标出对象 ID 对应的组，在作品里给组取色。管线使用 `world.outline` 或配置中的 `outline`，没有登记组色的对象可以沿用材质线色。[对象分组](src/scene/world.js) · [线色查询](src/core/pipeline.js) |
| 去掉物件接地处的线 | 在 `outline.groundContact.height` 设定接触距离，用 `F_GROUND_CONTACT` 标记物件，用 `F_GROUND_SURFACE` 标记承载面。索引地面自带承载面标志。Kit 用 `f(flags)`，导入模型用 `addModel(model, { flags })`。距离以渲染场景的世界单位计，沿承载面的法线量取。[标志](src/core/kit.js) · [接触判断](src/core/shaders.js) · [单件烘焙](../tools/replay/README.md#接地免描边) |
| 让灯泡旁边的墙也变暖 | 灯泡本身可标 `F_EMIT`。墙上的光池交给 `world.atmosphere`。它在合成时根据深度还原墙面位置，再按距离和朝向决定亮度。灯的位置和光色都由作品提供。[lampSpill](src/theme/coastal-light.js) |

写自定义着色时再关心通道如何存。颜色图的 alpha 留给真实透明度。法线图的 RGB 保存世界法线，A 保存 Kit 已经算好的明暗阶，原生模型在这一项给出朝向光源的近似值。后期表达式可以分别读取 `alpha` 和 `surfaceTone`。旧式后期表达式在 `fx.call` 内仍可从 `c0.a` 读明暗阶。[着色器接口](src/core/shaders.js)

## 从哪张图查问题

在构建好的修帆所目录运行下面的命令，每次保持同一机位与同一时刻。如果基础色里的杆还在，而最终图里看不清，先检查线色和免描边标志。若基础色中已经断了，先检查杆的投影宽度。

```sh
npm run shot -- --frame rigging --time 0 --pass base
npm run shot -- --frame rigging --time 0 --pass final
```

- **base** 能看见已经着色、受光的表面。适合查材质、贴图和过细的几何。
- **normal** 用颜色表示朝向。亮暗面颠倒或屋脊折角怪异时，先看相邻面的朝向是否如预期。
- **id** 给不同编号显示不同颜色。两件物体意外共享了编号，在这里容易发现。它也适合查透明裁切与物件遮挡。
- **final** 是带选用边线和画面级效果的结果，用来判断成品尺寸下仍然能否认出主体。

调试页上 `window.__pixelScene` 提供 `frameNames()`、`setFrame(name)`、`setPass(name)`、`panBy(dx,dy)`、`freeze(seconds)` 与 `unfreeze()`。升级已有项目时还能看到兼容名 `__wasteland`。截图工具从三维取景页采样。[截图命令](../tools/shot.mjs) · [成对输出原图及放大图](../tools/lib/capture.mjs)

## 第四步　选择交给下一位的文件

| 要交付的东西 | 构建后取什么 |
| --- | --- |
| 可以继续实时取景的三维场景 | 省略 `art.bake` 时是 `index.html`。启用二维烘焙后，三维取景页改叫 `render.html`。[build.mjs](build.mjs) |
| 完全用图片播放的场景 | 配置 `art.bake` 后取顶层 `index.html`。每个机位的静帧 PNG 和可选的循环 WebP 也保存在 `baked/`。动画采样时刻是 `time + i / fps`，时长为 `count / fps`。用页面片段如 `#shore` 切换已烘好的机位。[烘焙脚本](../tools/bake-scene.mjs) |
| 供美术继续编辑的模型 | `npm run export` 生成 `export/model.glb`、`manifest.json` 和配套三维页。GLB 只收当前可见网格。Kit 面色按 `exportRamp` 选行导成线性顶点色，默认选中间色；索引地面展开为最近邻彩色贴图；原生网格保留 UV 和基础贴图。作品也可用 `exportMaterial` 指定 Kit 的标准材质参数。[导出转换](src/export.js) |

开发时可以用 `npm run dev` 监听修改并重写取景页。想刷新二维成品时运行正式构建。学习用的 `preview.html` 还有独立用途，它从修帆所的选项声明枚举组合，按同一时刻取景，最后把 PNG 嵌入页面。生成自己的项目时，项目里只留作品本身。[预览构建](preview/build.mjs) · [项目生成器](../tools/lib/scaffold.mjs)

## 搬到其他仓库时带哪些东西

复制可继续创作的工程时，保留项目的 `src/`、构建脚本、依赖清单和锁文件。把仓库的 `tools/` 放在项目旁边，或同步修改所有相关引用。构建、截图、GLB 导出和烘焙命令会查找 `../tools/`，选用船厂画地法的源码也会引用其中的 `groundkit.mjs`。单独交付已经烘好的二维作品，只需复制自包含的顶层 `index.html`。图库和教学预览可以在原模板里保留。[共享工具](../tools) · [画地工具的实际调用](src/scene/yard.js)

## 把取景和画面检查接回装配

[framing.js](src/core/framing.js) 使用原生像素边缘坐标。地面上的 `u` 向右，`v` 向下，向上抬高 `h` 会把投影移动到 `v-h`。地面坐标与屏幕坐标的区别在于高度、机位目标和画幅中心。镜头的 zoom 档位改变截图范围。小物件需要更多原生像素时仍要改变造型或比例。

```js
import { groundXZ, groundPoint, localBasis, framing } from '../core/framing.js';
import { ART, viewSizes } from '../config.js';

const shot = ART.frames[0]; // 示例假设已有固定画幅和命名机位
const view = framing(viewSizes(ART.resolution)[shot.zoom ?? 0], shot.target);
const foot = view.at([120, 90], 8);              // 站在高 8 的甲板上
const tip = view.project([foot[0], 24, foot[2]]); // [120, 74]
const origin = view.align([120, 74], [0, 16, 0], 8);
const extent = view.bounds([foot, [foot[0], 24, foot[2]]]);
const [x,z] = groundXZ(12, 4);                   // [10, -2]
const mount = groundPoint(12, 4, 3);             // [10, 3, -2]
const P = localBasis(12, 4, 3, Math.PI / 4);    // 安装点、转角，可另传沿轴升高率
const end = P(20, 0, 0);
```

`view.align` 接收已经换算过方向和尺度的局部锚点偏移。用 `bounds` 时传所有需要检查的角点，得到连续投影范围，含画外部分。对比实际像素时再看取景台。调试页的 `__pixelScene.framing` 会读取当前机位与整数平移，换镜头后重新读取即可。参见[月面局部安装轴](../lunar-loom/src/scene/district.js)。

### 将二维图层放进三维环境

```js
import image from './art/ridge.png';
import { pixelPlane } from '../core/pixel-plane.js';

const plane = await pixelPlane(image, mount, { anchor: [32, 40], name: '山口' });
world.addModel(plane, { id: 510, ramp: M.rock, flags: 2 });
```

`pixelPlane` 适合直立硬边的远景或精灵，安装点用 Kit 单位。锚点相对显示矩形左上边缘，默认 `size` 沿用原图宽高。改显示尺寸时要同比例修改锚点。离线构建把本地 PNG 编入 HTML，保留源文件才能重新构建。最近邻、无光照，默认按 0.5 的 alpha 阈值裁切，深度与法线通道沿用模型流程。连续半透明烟雾仍用透明材质。近处需要穿插或走到背后的部分，拆开前后层或用立体模型。

### 创作诊断如何与交付隔开

模板及六个项目共用 [scene-build.mjs](../tools/lib/scene-build.mjs)。正式构建在检查后写交付页，开发监听重写取景页。诊断使用相同打包选项，额外取得外置 source map，在临时目录加载相同 JS。取景浏览器的 [采样入口](../tools/lib/inspect-source.mjs) 才会启用调用位置记录，结束时删除临时目录，正式页面不带映射文件。显示的源位置指向场景装配调用链，编译器内联或无可追踪的入口时可能缺失。

[分件取样](../tools/lib/inspect-capture.mjs) 以现场 ID 和单独绘制的同帧几何为准，用顶点与实际世界矩阵算完整投影框。光栅像素中心的拾取与沿 y 轴的几何查询共用 `pipeline.raycast`。合成、坐标约定、何时报告画外与重名见[取景手册](course/fieldwork/inspect.md)。[报告整理](../tools/lib/inspect-report.mjs)只消费这批数据。浏览器与命令行都沿用同一选中物件和画框。

### 诊断与投影的开销

- `npm run inspect` 在独立取景页中读取成片、基础色和法线，临时复制 Kit 几何、重映射局部编号，导入模型沿用原材质的透明裁切。合成图与逐件独绘使用独立缓冲。测完恢复材质、几何和图层并复画核对。实际成片使用的 ID 仍由作品安排。每件都要额外绘制一次，日常先挑问题机位，或使用 `--images-only`。[实现](../tools/lib/inspect-capture.mjs)
- 固定投影的作品可在 `art.json` 写 `"staticShadows": true`。相机移动、换机位和不投影的烟、旗可以复用阴影。光向、投影范围、投影物、显隐或透明裁切变化后，在绘制前调用 `__pixelScene.invalidateShadows()`。持续改变投影时省略该配置，例如[换流庭吊装](../ember-switchyard/src/scene/world.js)。Three 生成方向光阴影时会写入深度材质的面朝向，混合场景将它与 Kit 投影材质隔离，避免首帧和后续帧不同。
- 美术提示与技术测试分开。仓库根 `npm run test:art` 在临时目录生成空白工程和综合作品，检查投影往返、遮挡归属、重画、静态缓存与强制刷新的逐帧一致性、离线播放和透明裁切。
