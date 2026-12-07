# 架构：两条阅读主线

这个场景的代码不是按“文件类型”分的，是按**改动时你动不动它**分的。先看这张表，再决定从哪条线读。

| 层 | 目录 | 改场景内容时 | 改画风时 | 读它是为了 |
| --- | --- | --- | --- | --- |
| 技术要点 | `src/core/`（820 行） | 不动 | 不动 | 像素为什么成立、五趟渲染、描边/雾/抖动 |
| 视觉语言 | `src/theme/`（342 行） | 换 | **主要改这里** | 调色板、题材光、雾的颜色和脾气 |
| 创作意图 | `src/scene/`（1237 行） | **重写** | 部分改 | 这里有什么、怎么摆、什么在动 |
| 镜头/美术参数 | `src/config.js`、`src/art.json` | 改 | 改 | 相机、机位、雾带、描边分组 |
| 入口/导出 | `src/main.js`、`src/export.js` | 不动 | 不动 | 浏览器循环、GLB |

一句话判断新代码放哪：

- 影响**像素网格、RT、pass、描边算法** → `core/`。
- 只影响**颜色、光、雾、材质气质** → `theme/`。
- 决定**世界上有什么、在哪、怎么动** → `scene/`。

## 路线 A：技术主线（想改引擎 / 想确认像素为什么成立）

按这个顺序读，不要先读 `scene/`：

1. `src/config.js:1`：像素单位、45°/30° 正交、`G/V`、屏幕基向量。
2. `src/core/ground.js`：地面索引图的噪声原语。
3. `src/core/kit.js`：像素单位建模、`aInfo` 四通道、屏幕系 `ribbon/vq`。
4. `src/core/shaders.js`：LUT 三阶、阴影、法线/ID、后期描边/远雾。
5. `src/core/pipeline.js`：五趟 RT、4096 阴影拟合、整数缩放、`freeze()`。
6. `src/main.js`：15fps 循环和 8 步/秒量化。
7. `src/export.js`：LUT 烘顶点色、GLB。

读完这条线，你应该能回答：

- 为什么地面 1 格是屏幕 2×1，而不是 1×1？
- 为什么描边必须在后期做，不能在建模时画线？
- 为什么空气透视要按深度分桶、每桶量化到 0.08？
- 为什么 `aInfo` 要有 `dither` 通道，Bayer 4×4 解决什么问题？
- 为什么动画要量化到 8 步/秒，截图才能固定同一帧？

## 路线 B：创作主线（想改场景内容 / 想改画风）

按这个顺序读，`core/` 只当黑盒：

1. `src/scene/README.md`：先读场景 brief（一句话、地标、色板、光、动态）。
2. `src/theme/palette.js`：53 个材质 × 5 行 LUT；先改这里看整体气质。
3. `src/art.json`：相机、雾、描边分组、验收机位。
4. `src/theme/atmosphere.js`：篝火/水晶/路灯/窗光/尘墙怎么写成后期 GLSL。
5. `src/scene/terrain.js`：地面是材质索引图，不是贴图。
6. `src/scene/buildings.js`：形体语言、`wallWithOpenings`、屋顶。
7. `src/scene/props.js`：生活痕迹和构图。
8. `src/scene/fx.js`：火/烟/旗/风车/沙粒的逐帧网格。
9. `src/scene/world.js`：把上面全部拼起来，返回引擎要的契约。

读完这条线，你应该能回答：

- 这个场景的一句话创作意图是什么？
- 哪三样东西构成天际线/地标？
- 主光、补光、自发光分别是什么颜色，从哪来？
- 地面哪些地方该干净、哪些地方该有细节？
- 哪些动态是 8fps 能演的，哪些必须换实现？

## 引擎与题材的唯一接口

`scene/world.js` 的 `buildWorld()` 返回下面这个对象，`core/pipeline.js` 只读它：

```js
{
  scene, updaters, bounds,          // 必需：场景图、逐帧更新、阴影包围盒
  lightDir,                        // 主光方向；缺省时 core 用中性方向
  streetLamps, windowLights,        // 可选：给 theme/atmosphere 的光池
  fireLight,                       // 可选：篝火这类点光
  atmosphere,                      // 可选：theme 的 fx 对象
  skyColor, ground, groups         // 清屏色、地面画家、kit 分组
}
```

`groups` 的组名必须出现在 `art.json` 的 `outline.groups` 里；`atmosphere` 的契约见
`theme/README.md`。core 不认识“废土村”的任何坐标或光源；这个对象就是场景与引擎的交接面。

唯一一条 core → theme 的编译期依赖是 `core/shaders.js` import `theme/palette.js` 的
`lutTexture / LUT_N / HAZE1 / HAZE2`：core 只认“LUT 五行 + 雾色”这个形状，不认具体颜色。
这是刻意的契约依赖，不是题材耦合；要彻底反转成 `setPalette()` 注入也可以，但会多一层启动顺序。

## 三档知识：直接复用 / 本场景范式 / 本场景实现

### 1. 直接参考（技术要点，复用，不要重新发明）

| 要点 | 位置 | 为什么不能省 |
| --- | --- | --- |
| 480×270 + 整数倍放大 + `pixelated` | `core/pipeline.js`、`template.html` | 非整数倍会糊掉像素边 |
| 45°/30° 正交、像素单位建模 | `config.js`、`core/kit.js` | 斜边落在 √2 整数倍上，描边才稳定 |
| 5 行 LUT（亮/中/暗/描边/冷投影） | `theme/palette.js`、`core/shaders.js` | 光照只在色阶里选，不会出界色 |
| 颜色/法线/ID 三张 RT + 1px 后期描边 | `core/pipeline.js`、`core/shaders.js` | 建模时画线会在斜面和遮挡处穿帮 |
| Bayer 4×4 + `aInfo.dither` | `core/kit.js`、`core/shaders.js` | 半透明边缘保持硬像素，不出现羽化 |
| 深度分桶 + 0.08 量化的空气透视 | `scene/world.js`、`core/shaders.js` | 整块换色，避免逐像素渐变 |
| 8 步/秒动画 + `freeze(t)` | `main.js`、`pipeline.js` | 截图/金标可复现 |
| 地面 = 材质索引图，1 格 = 2×1 | `core/ground.js`、`scene/terrain.js` | 地面细节的“芝麻点”问题从这里来 |
| `check-ground / check-pixels` | `build.mjs`、`tools/` | 构建期拦截，不靠自觉 |

### 2. 参考范式（创作方法，参考，但别照抄形状）

这些是本场景的处理方式，不是唯一解：

- **剪影优先**：先看建筑外轮廓能不能认出来，再补窗、管道、招牌。参考 `buildings.js` 的水塔/瞭望塔/风车。
- **分组描边**：同一类物体共享描边色，别让每栋楼各自一个颜色。参考 `art.json` 的 `outline.groups`。
- **光池叙事**：路灯/窗光/篝火不是均匀照亮，是在地面和墙脚留下几块暖斑。参考 `theme/atmosphere.js` 的 `streetLightingAt/firelightAt`。
- **生活痕迹**：轮胎、木箱、晾衣绳、告示牌比“更多建筑”更能说明这里有人住。参考 `props.js`。
- **分层大气**：近景实、中景带尘、远景只剩剪影；不是全屏一层雾。参考 `world.js` 的 `splitByDepth` + `art.json` 的 `fog/haze`。
- **步进动画**：火/旗/风车是几套网格在切，不是连续插值。参考 `fx.js`。
- **地面细节成团**：碎石、草、垃圾至少 2 像素相邻，收尾 `denoise`。参考 `AGENTS.md` 和 `groundkit.mjs`。

### 3. 本场景实现（创作意图）

这些由场景作者定，core 只给接口：

- **色板故事**：主色/辅色/自发光/阴影偏色，各占多少面积。
- **地标与天际线**：第一个被认出来的东西是什么，从哪个机位看。
- **布局**：路怎么走、广场在哪、什么挡住什么。
- **文字/招牌语言**：像素字模、招牌形状、发光方式。
- **表面规则**：湿、脏、反光、磨损分别怎么画；哪些材质允许高对比。
- **动态清单**：哪些东西动、什么节奏、哪些必须静止。
- **叙事道具**：这里发生过什么，谁来过，留下了什么。
- **验收镜头**：hero / 街角 / 巷口 / 远景，各自要证明什么。

## 验收：改动后至少跑这些

```bash
cd wasteland-village
node build.mjs          # 地面 + 像素相位 + 行数
npm run golden          # 32×18 亮度指纹
npm run shot            # 480×270 + @2x
node ../tools/export-glb.mjs .
```

- `check-pixels` 会拦下不在整像素相位的机位。
- `check-ground` 会拦下“单像素芝麻点”。
- 金标只对当前场景有意义；画面确实要变时才重新 `golden:update`，并在提交说明里写清变了什么。
