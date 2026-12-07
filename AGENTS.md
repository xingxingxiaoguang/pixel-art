# AGENTS.md

给下一位在这个仓库里加场景、改材质的人（或 agent）。下面几条不是建议，是构建会拦的规则。

## 仓库

仓库里是三个旧场景和一个模板：旧场景各有自己的一份管线，渲染分辨率固定 480×270，
`node build.mjs` 用 esbuild 打包成自包含的 `index.html`。`isometric-pixel-template` 是模板，
分三层：技术要点在 `src/core/`（≤1000 行），视觉语言在 `src/theme/`（palette + atmosphere），
创作意图在 `src/scene/`。阅读顺序见 `isometric-pixel-template/ARCHITECTURE.md`。

```
cd mining-village && npm i && node build.mjs     # 场景内构建
node tools/check-ground.mjs                      # 全仓库地面检查
node tools/check-ground.mjs wasteland-factory    # 只查一个
```

## 地面：唯一推荐的画法

地面不是贴图，是一张 **材质索引图**（旧场景 `src/terrain.js`、模板 `src/scene/terrain.js`
里的 `paintGround(gp)`）。每个格点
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

反例（不要照抄）：`mining-village/src/terrain.js` 与 `isometric-pixel-template/src/scene/terrain.js` 里
按 hash/概率逐像素撒 `rockPale`、`sandDark`、`crackLine` 的写法——它们就是这套检查要防的东西。
`isometric-pixel-template` 的这份地面是为了“画面与重构前保持一致”才保留下来的，新场景别复制。

## 构建时的守门

`build.mjs` 在出包前调用 `tools/check-ground.mjs`，**不通过就不写 `index.html`**。

- 新场景（基线文件里没有的目录）：硬预算 `0.12%` 孤立高对比像素。
- 老场景：对 `tools/ground-baseline.json` 里的基线做**棘轮**——只能持平或变好（8% 容差）。
- `--update` 记录改进后的基线；它**拒绝**把基线改差、也**拒绝**给超预算的新场景登记基线。
  真要放宽得 `--force`，让这条让步留在 git diff 里。

复制一个旧场景搭新场景时，地面检查会立刻把你拦下来——这是故意的，先把地面按上面三条改干净。

## 新增场景清单

1. **结构**复制 `isometric-pixel-template`：`src/core/` 与 `src/theme/` 原样带走，`src/scene/`
   清空重写；只改 `name`、标题、`README` 和 `theme/palette.js`。引擎不许复制进 `scene/`，
   视觉语言不要塞进 `core/`。
2. **地面**复制 `wasteland-factory` 的合规画法（`isometric-pixel-template/src/scene/terrain.js` 是反例，
   不要抄）；碎石/浮土只走 `tools/groundkit.mjs`。
3. 复用别的场景的 `node_modules` 或 `npm i`（缺 `three` / `esbuild` 就没法构建）。
4. 改 `theme/palette.js` / `theme/atmosphere.js` / `config.js` / `art.json` / `src/scene/`；
   地面画完先跑 `node tools/check-ground.mjs <场景>`。
5. `node build.mjs`：地面、像素相位、行数三项全过才出 `index.html`。
6. 更新根 `README.md` 的场景表。
7. 不要通过 `--force`、改 `HARD_CAP`、删掉 `build.mjs` 里的检查来过门。

## 代码预算

`isometric-pixel-template` 的模板契约：**`src/core/` ≤1000 行**，总行数对 `tools/line-baseline.json`
只许变少。`build.mjs` 会自动跑 `tools/check-lines.mjs`。

- 技术要点放 `src/core/`；视觉语言放 `src/theme/`（palette + atmosphere）；创作意图放
  `src/scene/`；像素契约与镜头参数放 `config.js` / `art.json`。
- 确有改进才 `node tools/check-lines.mjs isometric-pixel-template --update`；它拒绝把基线改差。
- 新场景如果没有登记基线，第一次 `--update` 登记当前值，之后同样只能变少。
- 已知一次性例外：把题材光从 core 拆到 `theme/atmosphere.js` 后，core 965→820，
  总量 2491→2538（+47）；基线已同步到 2538，之后仍然只降。

## 场景工具链（`tools/`）

`isometric-pixel-template`、`mining-village`、`wasteland-factory` 三个场景都已接线（`jiangnan-town` 待装依赖后补）；
新场景照抄 `isometric-pixel-template` 的 `src/art.json`、`package.json` 脚本和三层结构：

| 工具 | 作用 | 什么时候跑 |
| --- | --- | --- |
| `check-ground.mjs` | 地面孤立高对比像素预算 | `build.mjs` 自动跑 |
| `check-pixels.mjs` | `art.json` 的相机/机位是否落在整像素相位 | `build.mjs` 自动跑 |
| `check-lines.mjs` | `src/core/` ≤1000 行 + 总行数棘轮 | `build.mjs` 自动跑 |
| `shot.mjs` | 按 `frames[]` 出 480×270 帧 + @2x 预览 | `npm run shot` |
| `golden.mjs` | 32×18 亮度指纹金标（JSON，不是 PNG） | `npm run golden` |
| `export-glb.mjs` | `export/{index.html, model.glb, manifest.json}` | `npm run export` |

约定：

- 美术参数（相机、机位、大气）只改 `src/art.json`，不要在代码里再写一份。
- 机位的 `target` 必须整数且 x/z 同奇偶，否则 `check-pixels` 会拦下构建。
- 截图前调 `__wasteland.freeze(0.75)`，动画时间不冻结就没法做帧级比对。
- 画面确实要变才 `npm run golden:update`，并在提交说明里写清变了什么。
- 新建筑用 `kit.wallWithOpenings / railing / ladder / stairs`，别再手写一摞 `wallX/wallZ`（目前只有 `isometric-pixel-template` 有这组原语）。

## 现状（欠账记录）

| 场景 | 孤立高对比像素 | 状态 |
| --- | --- | --- |
| `wasteland-factory` | 0.000% | 已按新规则重画 |
| `mining-village` | 0.568% | 老场景，基线锁住不再恶化，待清理 |
| `isometric-pixel-template` | 0.780% | 模板场景；地面是反例，core 820 行锁在 1000 内 |
| `jiangnan-town` | — | 本机未装依赖，检查跳过 |
