# 在修帆所比较三种画法

在 `isometric-pixel-template` 中运行 `npm run preview`，再打开本地生成的 `preview.html`。查看默认方案可直接打开[修帆所](../index.html)。

每行在同一处选一种，三行之间可以自由组合。默认的修帆所选了 `indexed / material / painted`。空白项目的 `art.json` 是 `{}`，作者可以直接调用下层工具。以下三个键是修帆所给自己的作品设计的菜单。

| 选择 | 各种值会怎样改变画面 | 取值在哪生效 |
| --- | --- | --- |
| 作业坪 `paving` | `indexed` 适合逐格指定车辙弯向何处、哪里积沙。`uv` 适合让重复石纹跨过两块独立模型。两种做法占用同一块铺面，外围的坡岸始终可以用断面。 | [总装中的 buildWorld](../src/scene/world.js) · [paintYard](../src/scene/yard.js) · [paving](../src/scene/quay.js) |
| 边线 `outline` | `material` 让木头和帆布各用自己的线色。`group` 让同一艘船的多个部件共用组色，方便从背景中认出整艘船。`off` 让形状只靠色块和明暗分开。细杆还可以单独免描边。 | [组名与模型 ID](../src/scene/world.js) · [组色和混合比例](../src/art.json) · [查线色的代码](../src/core/shaders.js) |
| Kit 的投影色 `shadow` | `painted` 逐材质画出想要的投影色。`cool` 从每种暗阶推导较冷的投影，适合想统一阴影色调的作品。这个选择改变色板第五行，太阳的方向和物体的投影位置另设。 | [选择色阶的地方](../src/theme/palette.js) · [冷投影配方](../src/theme/cool-shadow.js) |

**互斥发生在什么范围？** 这三项都是同一行的值互斥。例如作业坪选用了 UV，依然可以给船体按组描边、给 Kit 选冷投影。还有一些选择只针对一件事物：一根圆柱杆可以同时挂一根定宽悬索，同一镜头里可以有半透明烟团和抖动布边，Kit 建筑也可以搭配 glTF 设备。交付时既可从同一项目取二维动画，又可导出三维网格。

可用值及说明来自 [choices.json](../src/scene/choices.json)，当前作品的取值在 [art.json](../src/art.json)。要比较画法，在本地预览页选择作业坪机位切换第一行。想保留某组选择，可以直接使用页面下方给出的生成命令。

从仓库根运行预览页给出的命令，可以生成一份带有当前选择的船厂工程。例如，运行 `npm run scene:new -- my-dock --example harbour --choose paving=uv --choose outline=group` 会给新船厂铺上跨块连续的石纹，并按物件组描边。进入生成的目录，用 `npm install` 安装依赖，再用 `npm run dev` 启动监听。打开自己的 `render.html`，保存源码并刷新，就能检验一次修改。要还原成二维成品，再运行 `npm run build`。[怎样选择交付物](../course/delivery/README.md)

想观察某件东西时，在预览页选择机位。图下方的“看这处的画法”会随镜头改变。如果想查整座船厂的物件各归哪个文件，可翻[场景导览](../src/scene/README.md)。
