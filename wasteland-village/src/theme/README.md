# theme/：视觉语言层

这一层决定“看起来是什么气质”，不决定“世界上有什么”。改画风主要改这里；改场景内容时
`palette.js` 会跟着重写，`atmosphere.js` 通常整段换掉。

## 文件

| 文件 | 作用 | 改画风时 |
| --- | --- | --- |
| `palette.js` | 53 个材质 × 5 行 LUT + 从基色推导色阶的 HSL 规则 | 改 `PALETTE` 的基色；材质名要跟 `scene/` 对齐 |
| `atmosphere.js` | 题材光/天气的后期 GLSL：篝火、水晶、路灯、窗光、尘墙、风沙 | 改题材通常整段重写 |

`art.json` 里的 `atmosphere.fog/haze/skyColor` 和 `outline.groups` 也属于视觉语言，但它们是
参数，不是代码，优先改 JSON。

## palette 契约

```js
// 每个材质一行，5 个色阶：亮 / 中 / 暗 / 描边 / 冷调投影
sand   #d9c39a ...
```

- 行数必须是 **5**；`LINES` 的语义不要改，`core/shaders.js` 按行号取色。
- `core/shaders.js` 直接 import 本文件的 `lutTexture / LUT_N / HAZE1 / HAZE2`。这是 core
  唯一知道的 theme 契约：换调色板但保留 LUT 形状时，core 不用动；要彻底反转依赖，可改成
  `setPalette()` 注入，代价是 core 多一层启动顺序。
- `scene/` 通过 `M.材质名` 引用；改名时全局搜 `M.`。
- 光照不会乘自由颜色，只在这 5 行里选；所以“夜色脏”“霓虹不亮”先查 LUT 的亮阶/冷投影，
  不是去加光源。
- 地面材质也在同一张 LUT 里；`check-ground` 用 `rampHex(name, 1)` 判断细节明度差。

## atmosphere 契约

这个文件同时导出这一版的视觉语言常量：`ATMOSPHERE`（雾/天空）、`MOON`（主光方向）、
`CAMPFIRE / CRYSTAL`（光源地面坐标）、`CANYON_GUST`（风）。`scene/world.js` 把 `MOON`
作为 `lightDir` 交给 core；core 不认识这些坐标。

`makeAtmosphere()` 返回一个 fx 对象，`core/shaders.js` 把它拼进后期着色器：

```js
{
  defines,        // 例如 '#define STREET_LAMP_COUNT 8'
  uniforms,       // three.js uniform 对象
  uniformsGLSL,   // uniform 声明
  functions,      // GLSL 函数
  call,           // 在后期颜色上的调用表达式
}
```

`call` 可以读 `col`（当前颜色）、`c0`（颜色+深度）、`wp`（世界位置）、`n0`（法线）、
`i0`（ID/信息）、`z0`（深度）、`windPos`、`farHaze`、`haze`。完整签名见
`core/shaders.js` 的 `makePostMat` 注释。

没有题材光时可以直接返回 `NO_FX`（`core/shaders.js` 默认值），这样 core 仍能渲染一个
只有描边/远雾的场景。

## 改视觉语言的顺序

1. 改 `palette.js` 的基色，先看空地面/体块的气质。
2. 改 `art.json` 的雾色、雾带、天空色。
3. 再写 `atmosphere.js` 的光；每加一种光，先做光池，再做自发光体。
4. 最后调 `outline.groups` 的分组色。

## 不要做

- 不要把题材光写进 `core/shaders.js`；core 只认 fx 对象。
- 不要给每个材质单独写一套着色器；先看 LUT 五行够不够。
- 不要假设当前管线有 bloom/SSR/多光源阴影；需要就自己加 pass，并在 `ARCHITECTURE.md` 标注。
