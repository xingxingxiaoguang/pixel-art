# 视觉语言

`core/palette.js` 的 `createPalette(materials)` 将项目材质编成 LUT。每个材质可以给一个 `#RRGGBB`，也可以给亮、中、暗、描边、投影五个颜色。投影的色相由作品决定。生成项目的色板为空；核心只用一个备用纹素维持 GPU 纹理有效。

`createWorld(paintGround, surface)` 的第二个参数可提供 `uniforms`、`uniformsGLSL`、`functions`、`shade` 和 `finish`。省略时使用基础材质。废土村在 `surface.js` 里定义立面流痕、压暗和整块褪色，并在几何分桶时传入每组的雾量。

后期效果通过 `world.atmosphere` 接入。`defines`、`uniforms`、`uniformsGLSL` 和 `functions` 定义后期参数与函数；`call` 是返回 RGB 的 GLSL 表达式，可使用 `col`、`c0`、`wp`、`n0`、`i0`、`z0`、`uv`、`silhouette`、`uTime`。废土村在 `atmosphere.js` 中合成远雾、尘墙和局部光池；灯位和颜色从这个示例的配置与几何取得。
