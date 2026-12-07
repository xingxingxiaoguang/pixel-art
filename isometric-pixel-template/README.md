# 等距像素场景模板 · isometric-pixel-template

480×270 的「3 渲 2」等距像素场景。three.js 手写管线，`node build.mjs` 打成单文件
`index.html`，双击就能跑。**这个目录是后续等距像素项目的正式模板，暖风废土新手村是随附示例**，分三层：

- `src/core/`：与题材无关的技术要点（像素单位、五趟渲染、描边、抖动）。
- `src/theme/`：这一版的视觉语言（调色板 + 题材光）；换画风主要改这里。
- `src/scene/`：这一版废土村的创作意图（有什么、在哪、怎么动）；换题材重写这里。

先读 [`ARCHITECTURE.md`](ARCHITECTURE.md) 的“两条阅读主线”，再决定从哪条线进代码。

## 60 秒跑起来

```bash
node build.mjs            # 构建（地面检查 + 像素相位 + 行数预算，全过才出包）
node build.mjs --watch    # 开发
open index.html           # 或直接双击
```

页面里：拖拽 / WASD 平移，`Z` 缩放（480→240→160），`R` 复位，`P` 导出 PNG，`H` 收 HUD。

## 先记住这 6 条（像素感的来源）

1. **固定低分辨率**：永远渲染 480×270，CSS 只做整数倍放大 + `image-rendering: pixelated`。
   不存在“先高清再滤镜”的环节。
2. **按像素建模**：`kit.js` 的坐标单位就是屏幕像素。地面 1 格 = 屏幕上 **2×1** 的菱形亮点，
   垂直 1 格 = 1 个屏幕像素；相机正交 45°/30°，所以斜边永远落在 √2 的整数倍上。
3. **调色板是 LUT**：`palette.js` 里每个材质 5 个色阶（亮 / 中 / 暗 / 描边 / 冷调投影）。
   光照只在色阶里选，不乘自由颜色，所以永远不会出现“调色板外的脏色”。
4. **1px 描边在后期做**：颜色、法线、ID 三张 RT，后期用深度平面预测找剪影、用法线折角找
   结构线、用 ID 找物体接缝；描边色按 `kit.tag()` 的对象组从 `art.json` 查。
5. **空气透视是整块换色**：物体按平均深度分桶，一桶一个雾量（量化到 0.08），整块向尘色靠，
   边界仍是硬像素边，不会出现逐像素渐变。
6. **动画是步进的**：渲染 15fps，动画时间量化到 8 步/秒，同一帧的布局和动画时间固定
   （截图 / 金标都靠这个；GPU 边缘仍可能有 1–6/255 的抖动）。动态元素是几套网格在切，不是蒙皮。

## 两条阅读主线

完整说明在 [`ARCHITECTURE.md`](ARCHITECTURE.md)；这里只给最短路径。

**技术主线**（想改引擎 / 想确认像素为什么成立）：`config.js` → `core/ground.js` →
`core/kit.js` → `core/shaders.js` → `core/pipeline.js` → `main.js` → `export.js`。不要先读 `scene/`。

**创作主线**（想换题材 / 想换画风）：`src/scene/README.md`（先填 10 行 brief）→
`theme/palette.js` → `art.json` → `theme/atmosphere.js` → `scene/terrain.js` →
`scene/buildings.js` → `scene/props.js` → `scene/fx.js` → `scene/world.js`。`core/` 当黑盒。

判断新代码放哪：影响像素网格/RT/pass/描边算法 → `core/`；只影响颜色/光/雾 → `theme/`；
决定世界上有什么、在哪、怎么动 → `scene/`。

## 代码地图（按这个顺序读）

| 文件 | 行数 | 读什么 |
| --- | ---: | --- |
| `src/config.js` | 28 | 像素单位、屏幕基向量、地面网格、机位、大气 |
| `src/core/ground.js` | 54 | 地面索引图的原语：hash / value-noise / fbm / `GroundPainter` |
| `src/core/kit.js` | 353 | 像素单位建模：box / gable / cyl / ribbon / rock + 参数化建筑原语 |
| `src/theme/palette.js` | 141 | 53 个材质 × 5 行 LUT，以及由基色推导整套色阶的 HSL 规则 |
| `src/core/shaders.js` | 241 | 三阶 LUT 光照、阴影、ID/法线 pass、后期描边 + 远雾；题材光从 `theme/atmosphere.js` 注入 |
| `src/core/pipeline.js` | 172 | 五趟渲染、RT、阴影拟合、整数缩放、机位、`freeze()` |
| `src/main.js` | 74 | 只做浏览器事件和 15fps 循环，逻辑都在 pipeline |
| `src/theme/atmosphere.js` | 201 | 题材光：篝火 / 水晶 / 路灯 / 窗光 / 谷口尘墙 / 两层风沙；也导出主光/光源坐标 |
| `src/scene/world.js` | 162 | 场景怎么拼起来：地面、建筑、摆件、动态元素、分桶雾 |
| `src/scene/terrain.js` | 316 | 地表材质索引图、崖壁、台地（这一版是地面反例，见下） |
| `src/scene/buildings.js` | 272 | 主屋 / 工坊 / 水塔 / 瞭望塔 / 巴士屋 / 风车 / 帐篷 / 摊位 / 拱门 |
| `src/scene/props.js` | 370 | 路灯、电线、围栏、井、篝火、残骸、前景大件 |
| `src/scene/fx.js` | 117 | 火、烟、旗、风车叶轮、尘卷风、近景沙粒 |

**模板本体（core + theme + config + 入口）= 1301 行**；这一版示例场景 = 1237 行；合计 2538 行。
`core/` 单独是 **820 行**，由 `tools/check-lines.mjs` 卡在 1000 以内；`theme/` 342 行，
`src/scene/` 1237 行。行数只用于守预算，不代表阅读顺序。

`scene/world.js` 的 `buildWorld()` 是引擎和题材之间唯一的接口，返回：

```js
{ scene, updaters, bounds, lightDir, ground, streetLamps, windowLights, campfireLight, atmosphere, skyColor, groups }
```

- `updaters(t, seconds)`：每帧更新，`t` 是 8 步/秒的量化时间，截图时会用 `freeze(t)` 固定。
- `bounds`：世界包围盒，给 4096 阴影相机拟合用。
- `lightDir`：主光方向（归一化前也可）；不传时 core 用中性默认方向。
- `streetLamps / windowLights / campfireLight`：给后期光和自发光用；没有就传空数组 / `null`。
- `atmosphere`：`makeAtmosphere()` 返回的题材后期层 `{ defines, uniforms, uniformsGLSL, functions, call }`。
- `groups`：`kit.tag()` 收集到的对象组名，必须和 `art.json` 的 `outline.groups` 对得上。

## 换一个风格：改这 8 处

| 想变什么 | 改哪里 | 不要动 |
| --- | --- | --- |
| 画幅、机位、缩放档 | `src/config.js` 的 `VIEW_W/H`、`src/art.json` 的 `camera` | 相机的 45°/30° 和整像素相位 |
| 整体色调 | `src/theme/palette.js` 的 `PALETTE` 五列；换基色后整套色阶会自动推 | LUT 行数（5）和 `LINES` 的语义 |
| 地面/地貌 | `src/scene/terrain.js`；碎石用仓库根 `tools/groundkit.mjs` | 1 格 = 2×1 屏幕像素的对应关系 |
| 建筑语言 | `src/scene/buildings.js`，优先用 `kit.wallWithOpenings / railing / ladder / stairs` | `aInfo` 的四个通道含义 |
| 摆件与构图 | `src/scene/props.js`、`src/scene/world.js` | `splitByDepth` 的整块雾逻辑 |
| 视觉语言/题材光 | `src/theme/palette.js` + `src/theme/atmosphere.js` + `src/art.json` 的 `atmosphere` | core 只做描边/远雾，不写题材光 |
| 描边分组色 | `src/art.json` 的 `outline.groups` + `kit.tag('组名')` | 深度/法线/ID 三张 RT 的判定 |
| 动画节奏 | `src/scene/world.js` 的 `anim(kits, fps)`；`main.js` 的 15fps | `freeze(t)` 的确定性 |

换风格的最短路径：先改 `theme/palette.js` 看整体气质 → 再换 `theme/atmosphere.js` 的光 →
再换 `terrain.js` 的地表 → 最后改 `buildings/props` 的形体。相机和后期描边不用碰。
新题材的填写顺序见 [`src/scene/README.md`](src/scene/README.md)。

## 像素规则（构建会拦）

- 地面不是贴图，是一张 576×576 的**材质索引图**；每个格点就是一个地面像素。
- **细节必须成团**：碎石、草、垃圾至少 2 个像素相邻；单像素高对比点放大就是“芝麻点”。
- **细节用中性色**：明度贴近底色（`rampHex(name, 1)` 亮度差 < 18）。
- **收尾 `denoise(gp, 2)`**：把 8 邻域没有同类的孤立点换成邻居主色。
- 机位的 `target` 必须是整数，且 x/z 同奇偶，否则 `check-pixels` 拒绝构建。

> ⚠️ 这一版的 `scene/terrain.js` 是 AGENTS.md 里点名的地面反例（0.780% 孤立高对比像素）。
> 它被保留是为了让画面和重构前保持一致（金标全过；GPU 边缘个别像素会抖动，最大约 6/255）。**新场景不要照抄它的撒点方式**，用
> `wasteland-factory` 的地面 + `tools/groundkit.mjs`。

## 行数预算

| | 重构前 | 现在 |
| --- | ---: | ---: |
| `src/` 总计 | 3289 | 2538 |
| `src/core/` | —（逻辑混在 9 个文件里） | 820 |
| `src/theme/` | — | 342 |
| `src/scene/` | — | 1237 |
| 模板本体（core + theme + config + 入口） | 3289 | 1301 |

`node build.mjs` 会跑 `tools/check-lines.mjs`：

- `src/core/` 超过 **1000 行** → 拒绝出包。
- 总行数对 `tools/line-baseline.json` 做棘轮，只能持平或变少；`--update` 只接受改进。

> 这次自检把题材光从 core 拆到 `theme/atmosphere.js`：core 965→820，总行数 2491→2538（+47）。
> 这 47 行是一次性结构成本，基线已同步到 2538，之后仍然只能降。

为什么总行数没到 -50%：示例场景本身 1237 行，是“画面保持一致”的代价。模板本体
1301 行，比原来的 3289 行少 60%；把 `src/scene/` 换成自己的场景，总量自然就下来了。
行数不再作为主要目标；架构的可迁移性看 [`ARCHITECTURE.md`](ARCHITECTURE.md)。

## 美术配置：`src/art.json`

不碰代码就能改的东西都在这里：

| 字段 | 作用 |
| --- | --- |
| `camera.target / dist / dir` | 主相机注视点（地面像素）、距离、方向 |
| `camera.panLimit / zooms` | 平移上限、三档画幅 |
| `atmosphere.fog / haze / skyColor` | 后期雾带、整块雾量曲线、清屏色 |
| `outline.groups` | 每个对象组的描边色 |
| `frames[]` | 机位：名字 + target + zoom，`shot.mjs` 与页面 `setFrame()` 共用 |

## 工具链（仓库根 `tools/`）

```bash
npm run check          # 地面 + 像素相位 + 行数
npm run shot           # 按 frames 出 shots/<name>.png（480×270）+ @2x
npm run golden         # 32×18 亮度指纹比对 test/golden.json
npm run golden:update  # 画面确实要变时才更新基线
npm run export         # export/{index.html, model.glb, manifest.json}
```

- `shot` / `golden` 会先 `__wasteland.freeze(0.75)`，固定动画时间；GPU 边缘仍可能有
  1–6/255 抖动，金标按容差比较。
- 金标是 32×18 的数字网格，不是 PNG，diff 能直接看出哪一块变了。
- `model.glb` 把材质索引烘成顶点色，下游引擎可重新着色。

## 参数化原语

```js
k.wallWithOpenings('z', z, from, to, y0, h, m, [
  { at: 116, w: 8, y: 0, h: 13, kind: 'door', fill: M.dark, frame: M.woodDark, knobMat: M.yellow },
  { at: 102, w: 7, y: 7, h: 6, kind: 'window', glass: M.windowLit, lit: true },
], { seams: { step: 4, mat: M.sheetDark }, skirt: { h: 3, mat: M.rustDark } });

k.railing([[x0, z0], [x1, z1], ...], { h: 10, step: 6, rails: [0.35, 0.68, 1] });
k.ladder(x, z, y0, y1, w, m);
k.stairs(x, z, w, steps, rise, run, m);
```

## 目录

```
src/
├── core/          技术要点：kit / shaders / pipeline / ground（换题材不改）
├── theme/         视觉语言：palette（53 材质 × 5 行 LUT）+ atmosphere（题材光）
├── scene/         创作意图：terrain / buildings / props / fx / world
│   └── README.md  10 行创作 brief 模板 + 废土/霓虹两个示例
├── config.js      像素单位、相机、地面网格、大气
├── main.js        浏览器入口（事件 + 15fps 循环）
├── export.js      GLB 导出 + 顶点色烘焙
├── art.json       相机 / 大气 / 描边分组 / 机位
└── template.html  单文件 HTML 模板

ARCHITECTURE.md    两条阅读主线、三档知识、霓虹都市迁移实例
tools/             仓库根：check-ground · check-pixels · check-lines · shot · golden · export-glb · groundkit
```
