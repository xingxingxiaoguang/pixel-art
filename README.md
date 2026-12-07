# pixel-art

用 three.js 做的「像素风 3 渲 2」等距场景合集。渲染分辨率固定 480×270，所有几何按像素单位建模，颜色取自手调调色板，最终打包成单文件 HTML——双击即可运行，不依赖网络。

| 场景 | 说明 |
| --- | --- |
| [`wasteland-village/`](wasteland-village) | 暖风废土 · 新手村：沙尘、锈铁、帐篷营地、复活水晶 |
| [`jiangnan-town/`](jiangnan-town) | 烟雨江南 · 水镇：白墙黛瓦、石拱桥、乌篷船、水面倒影 |
| [`mining-village/`](mining-village) | 矿村 · 赭石谷：分层岩壁台地与矿洞、斜坡栈桥、选矿楼、井架与卷扬机房、原木村落、料场矿车 |
| [`wasteland-factory/`](wasteland-factory) | 末日废土 · 工厂区：锯齿天窗厂房、砖烟囱、水泥筒仓与输送廊、冷却塔、仓库月台、储油罐区、废料场 |

四个场景共用同一套管线（`kit.js` / `shaders.js` / `palette.js` 各自独立演进）。

## 目录

```
wasteland-village/          暖风废土 · 新手村（见下）
├── index.html              构建产物（自包含，双击运行）
├── screenshot.png
├── build.mjs               esbuild 打包 + 内联
├── src/
│   ├── main.js             渲染管线（阴影 → 颜色 → 法线 → ID → 后处理）
│   ├── shaders.js          三阶色 LUT 着色器、后处理（描边/空气透视/尘）
│   ├── kit.js              像素单位建模工具（box/gable/cyl/rock/ribbon…）
│   ├── palette.js          57 个材质 × 5 行调色板（亮/中/暗/描边/冷调投影）
│   ├── world.js            场景编排、按深度分桶的整块空气透视、动画
│   ├── terrain.js          地面绘制、崖壁、台地
│   ├── buildings.js        主屋、工坊、水塔、瞭望塔、集市、帐篷
│   ├── props.js            路灯、围栏、井、篝火、载具残骸、前景大件
│   └── fx.js               火、烟、旗、尘卷风、近景沙粒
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

> 版本库只收文本源码与构建产物：`node_modules/`、`shots/`、`ref/` 以及图片等二进制文件都不入库（唯一的例外是 `wasteland-village/screenshot.png`，用作仓库预览图）。

## 场景工具链

`tools/` 下是场景共用的构建守门与出图工具。`wasteland-village`、`mining-village`、`wasteland-factory`
三个场景已经全部接上（`jiangnan-town` 本机没装依赖，暂未接线）：

```bash
node tools/check-ground.mjs                     # 地面噪点预算（build 时自动跑）
node tools/check-pixels.mjs wasteland-factory   # 相机/机位像素相位（build 时自动跑）
node tools/shot.mjs wasteland-factory           # 按 art.json 的 frames 出图
node tools/golden.mjs wasteland-factory         # 帧级金标比对（--update 更新）
node tools/export-glb.mjs wasteland-factory     # index.html + glb + manifest
```

每个接线的场景都有 `src/art.json`（相机/机位/大气，美术参数的唯一来源）、`test/golden.json`
（32×18 亮度指纹基线）和同一套 npm 脚本：`check / shot / golden / golden:update / export`。
`wasteland-village` 另外还有对象注册表与参数化建筑原语，见
[`wasteland-village/README.md`](wasteland-village/README.md)。

## 运行

- 直接双击 `wasteland-village/index.html`、`jiangnan-town/index.html`、`mining-village/index.html` 或 `wasteland-factory/index.html`。
- 改源码后重新构建：

```bash
cd wasteland-village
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
