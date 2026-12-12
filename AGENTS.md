# AGENTS.md

给下一位在这个仓库里加场景、改材质的人（或 agent）。这里记录场景的创作入口、技术边界和适用的构建规则。

## 仓库

仓库含四个旧场景、等距像素模板、尘港等独立作品和六个带透明资产图鉴的项目。旧场景各有自己的一份管线，渲染分辨率固定 480×270，
`node build.mjs` 用 esbuild 打包成自包含的 `index.html`。`isometric-pixel-template` 是模板，
分三层：技术要点在 `src/core/`，视觉语言在 `src/theme/`（项目色板与可选材质、后期效果），
创作意图在 `src/scene/`。第一次接手从[AI 创作指南](isometric-pixel-template/README.md)开始，查文件再看[目录导览](isometric-pixel-template/src/README.md)，按需求找实现用[能力地图](isometric-pixel-template/CAPABILITIES.md)。底层改动前读[渲染流程](isometric-pixel-template/ARCHITECTURE.md)。

```
cd mining-village && npm i && node build.mjs     # 场景内构建
node tools/check-ground.mjs                      # 全仓库地面检查
node tools/check-ground.mjs wasteland-factory    # 只查一个
```

## AI 创作与接续

当前模板及六个图鉴作品先读本工程 README 的创作意图和 `src/art.json` 的机位目的。用 `npm run inspect -- --brief` 即时试画，或在仓库根执行 `node tools/inspect.mjs rime-archive --object loading.worker`。先看原生整图，再看摘要指向的局部、剪影和源码。遇到构图与造型问题查[经验索引](isometric-pixel-template/experience/INDEX.md)，命令与证据范围见[取景手册](isometric-pixel-template/course/fieldwork/inspect.md)。改后复查相关机位。取景不会更新交付文件。

## 使用索引地面时的画法

模板的平地可以用 **材质索引图** 绘制（旧场景 `src/terrain.js`、模板 `src/scene/yard.js`
里的 `paintYard(gp)`）。每个格点
= 1 个地面像素 = 屏幕上 **2×1** 的亮点。所以：

> 任何高对比的**单像素**细节，放大后就是一颗“芝麻点”；整片撒开就是满屏噪点。

三条硬规则：

1. **细节成团**：碎石、浮土、草、垃圾不许 `gp.set(x, z, 亮色)` 撒单点，至少 2 个像素相邻。
2. **用中性色**：细节材质的明度要贴近底色（`rampHex(name, 1)` 的亮度差 < 18）。深色沥青上
   别直接压最亮的卵石色，用 `dust` / `chips` 这类中间调。
3. **收尾去孤岛**：`denoise(gp, 2)` 一遍，把 8 邻域没有同类的高对比单点换成邻居主色。

**不要手写随机撒点循环。** 现成的原语在 `tools/groundkit.mjs`：

| 函数 | 用途 |
| --- | --- |
| `speckle(gp, {count, x0, z0, x1, z1, rnd, pick})` | 一撮一撮的碎石/垃圾，自带成团 |
| `dustPatch(gp, {x, z, rx, fbm, rnd, seed, pick})` | 用连续噪声切边缘的浮土/积尘 |
| `denoise(gp, passes)` | 清单像素孤岛（≥2 像素的成团细节会保留） |
| `measureNoise(gp, lumOf)` | 量化检查：孤立高对比像素占比 |

矿村与废土村仍有逐像素撒点的旧地面。新索引地面可参考 wasteland-factory；有高差的岸线可参考模板中的断面网格。

## 构建时的守门

`build.mjs` 在出包前调用 `tools/check-ground.mjs`，**不通过就不写 `index.html`**。

- 新场景（基线文件里没有的目录）：硬预算 `0.12%` 孤立高对比像素。
- 老场景：对 `tools/ground-baseline.json` 里的基线做**棘轮**——只能持平或变好（8% 容差）。
- `--update` 记录改进后的基线；它**拒绝**把基线改差、也**拒绝**给超预算的新场景登记基线。
  真要放宽得 `--force`，让这条让步留在 git diff 里。

复制一个旧场景搭新场景时，地面检查会立刻把你拦下来——这是故意的，先把地面按上面三条改干净。

## 新增场景清单

1. 在仓库根运行 `npm run scene:new -- <name>`。默认复制共享 core 和空白 starter。原创作品使用空白入口。只有明确改编综合示例时加 `--example harbour`，用可重复的 `--choose 键=值` 指定其创作选项。
2. 在 `src/scene/` 和 `src/theme/` 实现用户选择的内容和视觉语言。画幅、机位、动画和灯光按项目配置。
3. 复用场景依赖或安装 three / esbuild。
4. 采用索引地面时在 `art.json.ground` 指定范围，碎石/浮土走 groundkit，画完运行 `node tools/check-ground.mjs <场景> --strict`。
5. `node build.mjs`：所选索引地面与像素相位检查通过后生成 `index.html`。
6. 更新根 `README.md` 的场景表。刚性 glTF 与 Kit 混用见 `isometric-pixel-template/src/scene/winch.js`，完整 UV 场景见 `dusthaven/src/scene/world.js`。作品选用 `art.bake` 时，构建会直接发布二维入口，取景页在 `render.html`。
7. 不要通过 `--force`、改 `HARD_CAP`、删掉 `build.mjs` 里的检查来过门。

## 模板与参考

技术实现放在 `src/core/`，视觉处理放在 `src/theme/`，布局、模型选择与摆放放在 `src/scene/`。画幅和时序由 `art.json` 提供。模板的 `references/` 可单独运行像素原生建模、细杆可见性、色阶与描边、索引平地、材质板、远近造型、混合建模与坡岸实验。修帆所在 `preview.html` 展示可组合的铺地、边线和投影画法，具体值由作品的 `art.json.choices` 决定。

模板的日常流程是构建、查看原生像素、按创作问题重跑对照。行数预算和金标属于选择这些检查的旧作品。

## 场景工具链（`tools/`）

`isometric-pixel-template`、`mining-village`、`wasteland-factory`、`wasteland-village` 都已接线，`jiangnan-town` 使用旧版地面检查；
新场景沿用三层结构与工具脚本，美术配置由项目提供：

| 工具 | 作用 | 什么时候跑 |
| --- | --- | --- |
| `check-ground.mjs` | 地面孤立高对比像素预算 | `build.mjs` 自动跑 |
| `check-pixels.mjs` | `art.json` 的相机/机位是否落在整像素相位 | `build.mjs` 自动跑 |
| `check-lines.mjs` | `src/core/` 与总行数预算 | 已选用的旧作品（含 `wasteland-village`） |
| `inspect.mjs` | 原生取景台与遮挡、明度、跨帧报告，提示由创作者判断 | `npm run inspect` |
| `sprites.mjs` | 按 world.assets 导出独立透明件与安装锚点 | 作品登记独立取景时 |
| `check-art.mjs` | 核对六个图鉴工程的机位、封面和资产清单 | 根目录 `npm run check:art` |
| `shot.mjs` | 按项目画幅出原图和 @2x 预览；机位可选 | `npm run shot` |
| `golden.mjs` | 已选用金标的作品按自身格式比对 | `npm run golden` |
| `export-glb.mjs` | `export/{index.html, model.glb, manifest.json}` | `npm run export` |

约定：

- 美术参数（相机、机位、大气）只改 `src/art.json`，不要在代码里再写一份。
- 机位的 `target` 必须整数且 x/z 同奇偶，否则 `check-pixels` 会拦下构建。
- 截图前调 `__wasteland.freeze(0.75)`，动画时间不冻结就没法做帧级比对。
- 对使用金标的旧作品，画面确实要变才 `npm run golden:update`，并在提交说明里写清变了什么。
- 新建筑用 `kit.wallWithOpenings / railing / ladder / stairs`，别再手写一摞 `wallX/wallZ`（模板和由其生成的项目有这组原语）。

## 现状（欠账记录）

| 场景 | 孤立高对比像素 | 状态 |
| --- | --- | --- |
| `wasteland-factory` | 0.000% | 已按新规则重画 |
| `wasteland-village` | 0.780% | 三层结构的旧场景，基线锁住不再恶化，待清理 |
| `mining-village` | 0.568% | 老场景，基线锁住不再恶化，待清理 |
| `isometric-pixel-template` | 0.000% | 修帆所岸线用断面，作业坪可用索引地面 |
| `jiangnan-town` | 0.000% | 桥头错缝铺石，落英沿树冠分布 |
