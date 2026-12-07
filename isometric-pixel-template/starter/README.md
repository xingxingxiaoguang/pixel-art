# 从空白项目画一根电杆

这个目录保存创建空白项目时的原稿。生成器把这里的 `scene/`、`theme/` 和 `art.json` 放进新项目的 `src/`。第一次构建会得到一块跟随视口大小的透明画布。下面只加两根木杆和一根下垂的电线，就能走通“定颜色、造形、构建、看图”的完整过程。

## 创建自己的目录

在仓库根目录运行下面的命令。后面的编辑都在新生成的 `my-street/` 里进行。

```sh
npm run scene:new -- my-street
cd my-street
npm install
```

## 给杆身和电线命名

把项目的 `src/theme/palette.js` 替换为以下内容。一种材质可以从一个颜色开始，后面需要区分亮面、暗面与边线时再给五阶色。[空白色板原稿](theme/palette.js)

```js
import { createPalette } from '../core/palette.js';

export const palette = createPalette({
  wood: '#b38761',
  wire: '#394858',
});
export const { M, MAT_NAMES, LUT_N, lutTexture, rampHex } = palette;
```

## 把物件放进世界

把项目的 `src/scene/world.js` 替换为以下内容。木杆有圆柱体积，电线按一像素宽绘制。固定在两根杆顶的是电线的两个端点，`sag: 5` 表示跨中比两端的连线低五个建模高度单位。[空白场景原稿](scene/world.js)

```js
import { Kit, F_NOLINE } from '../core/kit.js';
import { createWorld } from '../core/world.js';
import { palette, M } from '../theme/palette.js';

export function buildWorld() {
  const world = createWorld({ palette });
  const poles = new Kit();
  for (const x of [-16, 16]) {
    poles.group(() => poles.cyl(x, 0, 1.4, 0, 18, 6, M.wood));
  }
  poles.f(F_NOLINE).cable([-16, 18, 0], [16, 18, 0], {
    sag: 5, width: 1, material: M.wire,
  });
  world.addMesh(poles);
  return world;
}
```

## 看到第一张图

为了让这个练习在不同屏幕上得到同样大小的原图，把项目的 `src/art.json` 写成下面这样。这些数值只用于观察电杆。换成你的作品时，画幅取决于用途，机位取决于主体。[原始空配置](art.json)

```json
{
  "resolution": [96, 64],
  "camera": { "target": [-8, -8] },
  "background": "#efe8da"
}
```

在 `my-street/` 运行 `npm run build`，打开该目录的 `index.html`。你应该能在浅色底上看见两根等高的棕色木杆，深色电线接在两端杆顶。两根杆脚在图上前后错开，是等距取景的结果。试着只把 `sag` 改成 1 并重建，两端留在原位，中段会上抬。若要拿走 PNG，运行 `npm run shot`，原图在 `shots/view.png`。

![电杆练习实际出图的两倍预览，两根棕杆之间挂着一根深色下垂电线](../references/images/first-scene.png)

上图是这三个文件实际生成的 `view@2x.png`。在新项目里打开自己的 `shots/view.png`，还可以看它在 96×64 原生尺寸上的样子。

接下来按想画的东西选路。要给电杆加墙边的小路，可看[平地画法](../CAPABILITIES.md#地面与高差)。要把自己的机器模型装到杆旁，看[模型的加载与落点](../CAPABILITIES.md#模型与材质)。需要把场景交给二维播放器，再在作品配置中加 `"bake": {}` 并重建。没有这些额外需求时，电杆练习的三个文件就够了。
