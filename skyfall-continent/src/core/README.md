# core · 新项目可以直接调用什么

这里的代码随生成器复制到每个项目，是两种建模路径共用的接口。从 `src/scene/world.js` 用本作品的参数调用它们。想同时看到通用做法、适用条件和示例里的创作决定，可以查[能力地图](../../../isometric-pixel-template/CAPABILITIES.md)。

[framing.js](framing.js) 管画面落点、局部轴和投影范围。[pixel-plane.js](pixel-plane.js) 安放带深度的原生 PNG。用 `Kit.part` 或网格名称给[实景取景台](../../../isometric-pixel-template/course/fieldwork/README.md)提供分件标签。普通建模可完全省略这些标注。

## 搭模型时最常用的入口

| 文件 | 能交给它什么，它会给你什么 |
| --- | --- |
| [glyphs.js](glyphs.js) | `layoutGlyphs(face, text, gap)` 由作品的字稿排出整行点阵，`glyphRuns(layout)` 提供适合画矩形或墙面贴花的横向笔段。[字稿格式与调用](../../../isometric-pixel-template/course/visual-language/lettering/README.md) |
| [world.js](world.js) | `createWorld({ palette })` 建立场景。`world.addMesh(kit)` 接收按像素搭好的几何；`world.addModel(root, { id, ramp, flags })` 接收 Three 的模型层级。同一个场景可以用两种入口。 |
| [kit.js](kit.js) | 传入网格位置和材质编号，得到墙、斜顶、门窗、梯子、栏杆或自定义面。细线用 `ribbon`，悬索用 `cable`，索上的夹点用 `cablePoint`。画下一件需要独立边线的物体时用 `group` 分组。 |
| [palette.js](palette.js) | `createPalette` 接受材质名和颜色，返回名字到编号的映射 `M` 及 GPU 查色表。输入可为单个十六进制色值或五个色值。顺序是亮、中、暗、描边、投影，表可容纳 256 种材质。 |
| [ground.js](ground.js) | 选择索引地面后，作品得到一个 `GroundPainter`。用 `rect` 铺一块、`set` 改一格、`get` 查一格。你写的是材质编号，换整套颜色时仍可使用原来的画法。 |
| [sections.js](sections.js) | `sectionSurface(profiles)` 按断面连接地表；同一个结果既能 `paint`，又能查询 `heightAt`。先决定哪几个点表示坡肩、坡脚、水线，再为每个断面按相同次序给点。 |
| [texture.js](texture.js) | `colorTile` 把画笔留下的色块变成可重复贴图。`tiledBox` 用部件的尺寸安排纹样密度，`planarUV` 让不同地板从同一个坐标系取纹样。 |
| [load-model.js](load-model.js) | `await loadRigidModel(data)` 得到可注册的刚性模型层级。场景要在 `buildWorld` 返回前等它加载好，首帧才会包含这个物件。 |
| [placement.js](placement.js) | `placeModel(model, at, { pivot, unitsPerUnit, yaw })` 让源模型指定的点落到场景位置。把支脚当枢轴时，旋转设备也会绕着脚底转。 |

## 需要改变渲染行为时再读的文件

[models.js](models.js) 是 `addModel` 背后的适配器。它为同一网格准备几种材质，分别用于正式颜色、投影、法线和对象编号。带透明裁切的叶片可以沿用贴图的形状；半透明烟片可以通过关闭深度写入让后面的物体继续可见。

[pipeline.js](pipeline.js) 负责取景和时间。它把场景画到原生尺寸的临时图上，再合成最终画面。拍指定时刻用 `freeze`，看指定机位用 `setFrame`，观察边界识别用 `setPass('id')`。画幅、机位与动作节拍由作品提供。

[shaders.js](shaders.js) 决定已经落在某个像素上的表面怎样取色、投影、遮挡和出边线。改一部作品的局部光可以通过 `world.atmosphere` 接入，改 Kit 的表面处理可以给 `createWorld` 传 `surface`。两个接口的使用时机见[渲染流程](../../../isometric-pixel-template/ARCHITECTURE.md)。

高级用法还包括 `Kit.patch` 沿四边形表面放置贴花、`setScale` 变更建模时的单位、`splitByDepth` 依作者给出的分桶函数把几何分开。只有在想对几组几何分别着色时才需要分桶。修帆所远树的做法更简单，直接单独建一组网格，添加时给这组树一个雾量。
