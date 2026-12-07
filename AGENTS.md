# AGENTS.md

给下一位在这个仓库里加场景、改材质的人（或 agent）。下面几条不是建议，是构建会拦的规则。

## 仓库

四个等距像素场景，共用同一套管线（`kit.js` / `shaders.js` / `palette.js` 各自一份），
渲染分辨率固定 480×270，`node build.mjs` 用 esbuild 打包成自包含的 `index.html`。

```
cd mining-village && npm i && node build.mjs     # 场景内构建
node tools/check-ground.mjs                      # 全仓库地面检查
node tools/check-ground.mjs wasteland-factory    # 只查一个
```

## 地面：唯一推荐的画法

地面不是贴图，是一张 **材质索引图**（`src/terrain.js` 里的 `paintGround(gp)`）。每个格点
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

反例（不要照抄）：`mining-village/src/terrain.js` 与 `wasteland-village/src/terrain.js` 里
按 hash/概率逐像素撒 `rockPale`、`sandDark`、`crackLine` 的写法——它们就是这套检查要防的东西。

## 构建时的守门

`build.mjs` 在出包前调用 `tools/check-ground.mjs`，**不通过就不写 `index.html`**。

- 新场景（基线文件里没有的目录）：硬预算 `0.12%` 孤立高对比像素。
- 老场景：对 `tools/ground-baseline.json` 里的基线做**棘轮**——只能持平或变好（8% 容差）。
- `--update` 记录改进后的基线；它**拒绝**把基线改差、也**拒绝**给超预算的新场景登记基线。
  真要放宽得 `--force`，让这条让步留在 git diff 里。

复制一个旧场景搭新场景时，地面检查会立刻把你拦下来——这是故意的，先把地面按上面三条改干净。

## 新增场景清单

1. 复制 **`wasteland-factory`**（地面已按规则重画，是当前唯一合规的模板；`mining-village` / `wasteland-village` 的 `terrain.js` 不要复制），改 `name`、标题、README。
2. 复用别的场景的 `node_modules` 或 `npm i`（缺 `three` / `esbuild` 就没法构建）。
3. 改 `layout.js` / `palette.js` / `buildings.js` / `props.js`；地面只走 `tools/groundkit.mjs`。
4. `node build.mjs`：先过地面检查，再出 `index.html`。
5. 更新根 `README.md` 的场景表。
6. 不要通过 `--force`、改 `HARD_CAP`、删掉 `build.mjs` 里的检查来过门。

## 场景工具链（`tools/`）

`wasteland-village`、`mining-village`、`wasteland-factory` 三个场景都已接线（`jiangnan-town` 待装依赖后补）；
新场景照抄 `wasteland-factory` 的 `src/art.json` 与 `package.json` 脚本即可：

| 工具 | 作用 | 什么时候跑 |
| --- | --- | --- |
| `check-ground.mjs` | 地面孤立高对比像素预算 | `build.mjs` 自动跑 |
| `check-pixels.mjs` | `art.json` 的相机/机位是否落在整像素相位 | `build.mjs` 自动跑 |
| `shot.mjs` | 按 `frames[]` 出 480×270 帧 + @2x 预览 | `npm run shot` |
| `golden.mjs` | 32×18 亮度指纹金标（JSON，不是 PNG） | `npm run golden` |
| `export-glb.mjs` | `export/{index.html, model.glb, manifest.json}` | `npm run export` |

约定：

- 美术参数（相机、机位、大气）只改 `src/art.json`，不要在代码里再写一份。
- 机位的 `target` 必须整数且 x/z 同奇偶，否则 `check-pixels` 会拦下构建。
- 截图前调 `__wasteland.freeze(0.75)`，动画时间不冻结就没法做帧级比对。
- 画面确实要变才 `npm run golden:update`，并在提交说明里写清变了什么。
- 新建筑用 `kit.wallWithOpenings / railing / ladder / stairs`，别再手写一摞 `wallX/wallZ`（目前只有 `wasteland-village` 有这组原语）。

## 现状（欠账记录）

| 场景 | 孤立高对比像素 | 状态 |
| --- | --- | --- |
| `wasteland-factory` | 0.000% | 已按新规则重画 |
| `mining-village` | 0.568% | 老场景，基线锁住不再恶化，待清理 |
| `wasteland-village` | 0.780% | 同上 |
| `jiangnan-town` | — | 本机未装依赖，检查跳过 |
