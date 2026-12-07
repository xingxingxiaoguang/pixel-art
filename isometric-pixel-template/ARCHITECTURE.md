# 架构：两条阅读主线

这个模板不是按“文件类型”分的，是按**换题材时你动不动它**分的。先看这张表，再决定从哪条线读。

| 层 | 目录 | 换题材时 | 换画风时 | 读它是为了 |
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

## 路线 B：创作主线（想换题材 / 想换画风）

按这个顺序读，`core/` 只当黑盒：

1. `src/scene/README.md`：先填创作 brief（一句话、地标、色板、光、动态）。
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
`theme/README.md`。core 不认识“废土村”的任何坐标或光源；换题材时这个对象就是交接面。

唯一一条 core → theme 的编译期依赖是 `core/shaders.js` import `theme/palette.js` 的
`lutTexture / LUT_N / HAZE1 / HAZE2`：core 只认“LUT 五行 + 雾色”这个形状，不认具体颜色。
这是刻意的契约依赖，不是题材耦合；要彻底反转成 `setPalette()` 注入也可以，但会多一层启动顺序。

## 三档知识：直接参考 / 参考范式 / 自行实现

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

这些是“废土村这样解”，不是“所有像素场景必须这样解”：

- **剪影优先**：先看建筑外轮廓能不能认出来，再补窗、管道、招牌。参考 `buildings.js` 的水塔/瞭望塔/风车。
- **分组描边**：同一类物体共享描边色，别让每栋楼各自一个颜色。参考 `art.json` 的 `outline.groups`。
- **光池叙事**：路灯/窗光/篝火不是均匀照亮，是在地面和墙脚留下几块暖斑。参考 `theme/atmosphere.js` 的 `streetLightingAt/firelightAt`。
- **生活痕迹**：轮胎、木箱、晾衣绳、告示牌比“更多建筑”更能说明这里有人住。参考 `props.js`。
- **分层大气**：近景实、中景带尘、远景只剩剪影；不是全屏一层雾。参考 `world.js` 的 `splitByDepth` + `art.json` 的 `fog/haze`。
- **步进动画**：火/旗/风车是几套网格在切，不是连续插值。参考 `fx.js`。
- **地面细节成团**：碎石、草、垃圾至少 2 像素相邻，收尾 `denoise`。参考 `AGENTS.md` 和 `groundkit.mjs`。

### 3. 自行实现（创作意图，模板不替你决定）

这些必须由新题材的作者定，模板只给接口：

- **色板故事**：主色/辅色/自发光/阴影偏色，各占多少面积。
- **地标与天际线**：第一个被认出来的东西是什么，从哪个机位看。
- **布局**：路怎么走、广场在哪、什么挡住什么。
- **文字/招牌语言**：像素字模、招牌形状、发光方式。
- **表面规则**：湿、脏、反光、磨损分别怎么画；哪些材质允许高对比。
- **动态清单**：哪些东西动、什么节奏、哪些必须静止。
- **叙事道具**：这里发生过什么，谁来过，留下了什么。
- **验收镜头**：hero / 街角 / 巷口 / 远景，各自要证明什么。

## 实例：把废土村换成霓虹都市夜景

### 先判断：哪些直接搬，哪些重写

| 模块 | 霓虹都市怎么做 | 类别 |
| --- | --- | --- |
| `core/` | 原样保留；480×270、45°/30°、五趟渲染、LUT、描边、抖动全部复用 | 直接参考 |
| `config.js` | `G/V/VIEW/SCREEN/GROUND` 不动；相机 target/pan 改城市尺度 | 直接参考 |
| `theme/atmosphere.js` 的常量 | `MOON` 改冷蓝主光；删掉 `CAMPFIRE/CRYSTAL/CANYON_GUST`，换成霓虹灯位/雨 | 自行实现 |
| `art.json` | 雾更蓝、更近；描边组按“塔楼/店招/天桥/车流”分；机位改街角/天桥 | 参考范式 |
| `theme/palette.js` | 重写 53 个材质：湿沥青、混凝土、青/品红霓虹、钠灯橙、窗光暖黄、金属 | 自行实现 |
| `theme/atmosphere.js` | 重写：霓虹招牌光、湿地反光、雨丝、光污染、车灯扫过 | 自行实现 |
| `scene/terrain.js` | 湿沥青 + 人行道 + 路缘 + 水洼；用 `groundkit` 成团，不要单像素雨点 | 参考范式 |
| `scene/buildings.js` | 塔楼退台、窗格、店招、雨棚、天桥；`wallWithOpenings` 做窗，`ribbon` 做电缆 | 参考范式 |
| `scene/props.js` | 霓虹灯箱、自动售货机、空调外机、垃圾袋、路障、积水桶 | 自行实现 |
| `scene/fx.js` | 雨丝、蒸汽、招牌闪烁、车流灯带、纸片 | 自行实现 |
| `scene/world.js` | 城市布局、地标塔、街道走向、灯位列表、动态编排 | 自行实现 |

### 霓虹都市的最小可行顺序

1. 复制 `core/` + `config.js` + `art.json` + `theme/` + `scene/README.md`，清空 `scene/` 内容。
2. 先只改 `theme/palette.js`：湿沥青、混凝土、青、品红、钠橙、暖窗，各 5 行。先跑一张空地面，确认夜色不脏。
3. 用 `groundkit` 画一条街：沥青底、成团水洼、路缘、井盖；跑 `check-ground`。
4. 做一栋可辨认的塔（退台 + 窗格 + 顶部招牌），再复制成 3 栋不同高度，形成天际线。
5. 加一块霓虹招牌：`wallZ` 发光面 + 外围 `vq` 光晕；先不做 bloom，看 LUT 亮色够不够。
6. 把招牌光写进 `theme/atmosphere.js`：沿墙面和地面做光池；雨丝用 `ribbon`/`vq` 的 8fps 帧。
7. 加生活痕迹：空调、电缆、垃圾、售货机、路障；先剪影，后细节。
8. 用 `art.json` 定 3 个验收机位：街角（地标）、天桥（纵深）、巷口（生活痕迹）。
9. 跑 `build.mjs`、`golden`、`shot`；金标只记录你自己的基线，不要拿废土村的金标比。
10. 最后再调 `theme/atmosphere.js` 的光比；先保证剪影和色块，再谈“赛博”。

### 霓虹都市里，模板没有、需要你补的东西

- **Bloom/泛光**：当前管线没有 bloom。霓虹的“发光”只能靠 LUT 亮阶 + 外围 `vq` 光晕 + 后期光池伪造；要真 bloom 得加一趟后期，属于改 `core/`。
- **真实反射**：没有平面反射/SSR。湿地反光要用地面材质 + 竖向光带贴片伪造；别承诺“水能照出整栋楼”。
- **文字系统**：没有字体/文本渲染。招牌要么用 3×5/4×6 像素字模拼，要么用几何色块；先定 8～12 个常用字。
- **多光源阴影**：只有一盏方向光投影。霓虹灯、车灯、店招都用光池/自发光伪造，不要给每盏灯加 shadow map。
- **人群/车辆动画**：没有骨骼/蒙皮。用 2～4 帧剪影卡片 + 8fps 位移；车流用光带和色块，不建真车。
- **雨**：没有粒子系统。用 `ribbon/vq` 的短竖线 + 屏幕系位移 + dither，注意别做成满屏单像素噪点。

### 不要从废土村抄的东西

- 沙地/龟裂/夯土的地面配方（`scene/terrain.js` 本身就是地面反例，见 `AGENTS.md`）。
- 篝火/水晶/谷口尘墙的题材光（`theme/atmosphere.js` 整段是废土专用）。
- 锈红/沙黄/青绿的色板关系。
- 帐篷、摊位、水塔、巴士屋的形体语言。
- 风滚草、枯叶、塑料袋的动态节奏。

## 验收：换题材后至少跑这些

```bash
cd isometric-pixel-template
node build.mjs          # 地面 + 像素相位 + 行数
npm run golden          # 你自己的金标，不是废土村的
npm run shot            # 480×270 + @2x
node ../tools/export-glb.mjs .
```

- `check-pixels` 会拦下不在整像素相位的机位。
- `check-ground` 会拦下“单像素芝麻点”。
- 金标只对同一个场景有意义；换题材要重新 `golden:update`，并在提交说明里写清画面变了什么。
