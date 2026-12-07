# pixel-art

用 three.js 做的「像素风 3 渲 2」等距场景合集。渲染分辨率固定 480×270，所有几何按像素单位建模，颜色取自手调调色板，最终打包成单文件 HTML——双击即可运行，不依赖网络。

| 场景 | 说明 |
| --- | --- |
| [`isometric-pixel-template/`](isometric-pixel-template) | **等距像素场景模板** · 内含暖风废土新手村示例：沙尘、锈铁、帐篷营地、复活水晶 |
| [`jiangnan-town/`](jiangnan-town) | 烟雨江南 · 水镇：白墙黛瓦、石拱桥、乌篷船、水面倒影 |
| [`mining-village/`](mining-village) | 矿村 · 赭石谷：分层岩壁台地与矿洞、斜坡栈桥、选矿楼、井架与卷扬机房、原木村落、料场矿车 |
| [`wasteland-factory/`](wasteland-factory) | 末日废土 · 工厂区：锯齿天窗厂房、砖烟囱、水泥筒仓与输送廊、冷却塔、仓库月台、储油罐区、废料场 |

三个旧场景各有自己的一份管线；`isometric-pixel-template` 是最新重构过的模板，分三层：
`src/core/`（技术要点）、`src/theme/`（视觉语言：palette + atmosphere）、`src/scene/`（创作意图）。
换题材重写 scene，换画风改 theme，core 不动。两条阅读主线和霓虹都市迁移示例见
[`isometric-pixel-template/ARCHITECTURE.md`](isometric-pixel-template/ARCHITECTURE.md)。

## 用等距像素场景模板创作新项目

```bash
cd isometric-pixel-template
node build.mjs          # 地面 + 像素相位 + 行数预算，全过才出 index.html
npm run check           # 单独跑三项检查
npm run shot            # 按 art.json 的 frames 出 480×270 帧
```

- **读什么**：`src/core/`（820 行）是技术要点，`src/theme/`（342 行）是这一版的视觉语言，
  `src/scene/`（1237 行）是废土村的创作意图。新项目复制 `src/core` + `src/theme` + `config.js` +
  `main.js` + `export.js` + `art.json`，重写 `src/scene/` 即可。
- **换风格**：先填 `scene/README.md` 的 10 行 brief → `theme/palette.js`（气质）→
  `theme/atmosphere.js`（光）→ `scene/terrain.js` → `scene/buildings.js` / `scene/props.js` →
  `scene/world.js`；相机和后期描边不用碰。
- **预算**：`tools/check-lines.mjs` 卡 `src/core/` ≤1000 行，总行数对基线只许变少。
- 完整说明见 [`isometric-pixel-template/README.md`](isometric-pixel-template/README.md) 和
  [`ARCHITECTURE.md`](isometric-pixel-template/ARCHITECTURE.md)。

## 目录

```
isometric-pixel-template/   等距像素场景模板 · 内含暖风废土示例（见下）
├── index.html              构建产物（自包含，双击运行）
├── screenshot.png
├── build.mjs               esbuild 打包 + 内联（出包前跑三项检查）
├── ARCHITECTURE.md         两条阅读主线、三档知识、霓虹都市迁移示例
├── src/
│   ├── core/               技术要点（与题材无关）
│   │   ├── kit.js          像素单位建模（box/gable/cyl/ribbon/rock + 建筑原语）
│   │   ├── shaders.js      三阶 LUT 光照、阴影、ID/法线 pass、后期描边/雾
│   │   ├── pipeline.js     五趟渲染、RT、阴影拟合、整数缩放、机位、freeze
│   │   └── ground.js       地面索引图原语（hash / fbm / GroundPainter）
│   ├── theme/              视觉语言（换画风改这里）
│   │   ├── palette.js      53 个材质 × 5 行调色板（亮/中/暗/描边/冷调投影）
│   │   └── atmosphere.js   题材光：篝火、水晶、路灯、窗光、尘墙
│   ├── scene/              创作意图（换题材重写）
│   │   ├── README.md       10 行创作 brief 模板 + 废土/霓虹示例
│   │   ├── terrain.js      地面绘制、崖壁、台地
│   │   ├── buildings.js    主屋、工坊、水塔、瞭望塔、集市、帐篷
│   │   ├── props.js        路灯、围栏、井、篝火、载具残骸、前景大件
│   │   ├── fx.js           火、烟、旗、尘卷风、近景沙粒
│   │   └── world.js        场景编排、按深度分桶的整块空气透视、动画
│   ├── config.js           像素单位、相机、地面网格、大气
│   ├── main.js             浏览器入口（事件 + 15fps 循环）
│   ├── export.js           GLB 导出 + 顶点色烘焙
│   └── art.json            相机 / 大气 / 描边分组 / 机位
└── shots/                  过程截图（不纳入版本库）

jiangnan-town/              烟雨江南 · 水镇
├── index.html              构建产物（自包含，双击运行）
├── build.mjs  package.json  README.md
└── src/                    layout.js / world.js / buildings.js / props.js …

mining-village/             矿村 · 赭石谷
├── index.html              构建产物（自包含，双击运行）
├── build.mjs  package.json  README.md
└── src/                    config.js / layout.js / kit.js / shaders.js / palette.js / ground.js
                            terrain.js（分层岩壁台地）/ buildings.js（选矿楼、井架、卷扬机房…）
                            props.js（矿车、栈桥、轨道…）/ fx.js（烟、旗、运行矿车）/ world.js / main.js

wasteland-factory/          末日废土 · 工厂区
├── index.html              构建产物（自包含，双击运行）
├── build.mjs  package.json  README.md
└── src/                    config.js / layout.js / kit.js / shaders.js / palette.js / ground.js
                            terrain.js（沥青场院、油污、死水洼）/ buildings.js（厂房、烟囱、筒仓、
                            冷却塔、仓库、围墙…）/ props.js（废料场、残骸、电线）/ fx.js（烟、汽、火、乌鸦）
```

> 版本库只收文本源码与构建产物：`node_modules/`、`shots/`、`ref/` 以及图片等二进制文件都不入库（唯一的例外是 `isometric-pixel-template/screenshot.png`，用作仓库预览图）。

## 场景工具链

`tools/` 下是场景共用的构建守门与出图工具。`isometric-pixel-template`、`mining-village`、`wasteland-factory`
三个场景已经全部接上（`jiangnan-town` 本机没装依赖，暂未接线）：

```bash
node tools/check-ground.mjs                     # 地面噪点预算（build 时自动跑）
node tools/check-pixels.mjs wasteland-factory   # 相机/机位像素相位（build 时自动跑）
node tools/check-lines.mjs isometric-pixel-template    # core ≤1000 行 + 总行数棘轮（build 时自动跑）
node tools/shot.mjs wasteland-factory           # 按 art.json 的 frames 出图
node tools/golden.mjs wasteland-factory         # 帧级金标比对（--update 更新）
node tools/export-glb.mjs wasteland-factory     # index.html + glb + manifest
```

每个接线的场景都有 `src/art.json`（相机/机位/大气，美术参数的唯一来源）、`test/golden.json`
（32×18 亮度指纹基线）和同一套 npm 脚本：`check / shot / golden / golden:update / export`。
`isometric-pixel-template` 另外还有对象注册表与参数化建筑原语，见
[`isometric-pixel-template/README.md`](isometric-pixel-template/README.md)。

## 运行

- 直接双击 `isometric-pixel-template/index.html`、`jiangnan-town/index.html`、`mining-village/index.html` 或 `wasteland-factory/index.html`。
- 改源码后重新构建：

```bash
cd isometric-pixel-template
pnpm install
node build.mjs          # 输出 index.html
node build.mjs --watch  # 监听改动
```

## 操作

| 操作 | 说明 |
| --- | --- |
| 拖拽 / 方向键 / WASD | 整数像素平移镜头 |
| Z / 滚轮 | 整数倍缩放（480×270 → 240×135 → 160×90） |
| P | 导出 PNG |
| H | 隐藏 HUD |
| R | 复位 |

## 地面质感：约定与自动检查

地面是 512² 的材质索引图，1 个格点 = 屏幕上 2×1 的亮点。**单像素的高对比细节**放大后就是一颗“芝麻点”，
整片撒开就是满屏噪点——这类画法很容易被下一个场景照抄。因此仓库把规则做进了工具链：

- `tools/groundkit.mjs`：成团碎石 `speckle()`、浮土 `dustPatch()`、去孤岛 `denoise()`、量化 `measureNoise()`；
- `tools/check-ground.mjs`：在 node 里把每个场景的地面画一遍，统计孤立高对比像素占比。
  新场景硬预算 0.12%；老场景对基线做棘轮（只能变好），`--update` 拒绝放宽基线；
- 每个场景的 `build.mjs` 都会先跑这道检查，**不通过就不产出 `index.html`**。

```bash
npm run check                       # 全仓库
node tools/check-ground.mjs mining-village
```

细节规则与新增场景清单见 [AGENTS.md](AGENTS.md)。

## 技术要点

1. **像素网格**：正交相机 45° 方位 / 30° 俯角，1 地面像素 = √2 世界单位、1 垂直像素 = 2/√3，几何坐标取整到像素，棱边落在像素边界。
2. **颜色**：每个材质只有 3 阶明暗 + 描边 + 冷调投影，存进 5 行 LUT；明暗靠门限切档，不做平滑光照，也没有抗锯齿。
3. **阴影**：自建正交阴影图 + 4 tap 多数表决（边缘是像素阶梯而非灰边）；背光面跳过阴影查询，避免掠射面自阴影。
4. **描边**：后处理用「平面感知的深度偏差 + 绝对深度差」判定真轮廓，再叠凸棱高光和 ID 边；掠射面（斜屋顶、地面）不会被误判成一整片黑边。
5. **空气透视**：按物体深度分桶，一个物体一个雾量整块淡出（不是逐像素），配合去饱和、贴地尘、顶部尘光、近景压暗。
