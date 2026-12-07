# wasteland-village · 暖风废土 · 新手村

480×270 像素风 3 渲 2 场景，three.js 手写管线，`node build.mjs` 打成单文件 `index.html`。

## 运行

```bash
node build.mjs            # 构建（先过地面检查 + 像素相位检查，再出包）
node build.mjs --watch    # 开发
open index.html           # 或直接双击
```

页面内：拖拽 / WASD 平移，`Z` 缩放（480→240→160），`R` 复位，`P` 导出 PNG，`H` 收 HUD。

## 美术配置：`src/art.json`

不碰代码就能改的东西都在这里：

| 字段 | 作用 |
| --- | --- |
| `camera.target / dist / dir` | 主相机注视点（地面像素）、距离、方向；`target` 必须落在整像素上 |
| `camera.panLimit / zooms` | 平移上限、三档画幅 |
| `atmosphere.fog / haze / skyColor` | 后期雾带、world.js 的整块雾量曲线、清屏色 |
| `outline.groups` | 每个对象组的描边色（kit 用 `tag()` 分组，post 按 id 查色） |
| `frames[]` | 机位：名字 + target + zoom，`tools/shot.mjs` 与页面 `setFrame()` 共用 |

改完跑 `npm run check`：`check-ground`（地面噪点预算）+ `check-pixels`（机位是否落在整像素相位）。

## 帧工具链（`../tools/`）

```bash
npm run check          # 地面 + 像素相位
npm run shot           # 按 frames 出 shots/<name>.png（480×270）+ @2x 预览
npm run golden         # 帧级金标：32×18 亮度指纹比对 test/golden.json
npm run golden:update  # 画面确实要变时才更新基线
npm run export         # export/{index.html, model.glb, manifest.json}
```

- `shot` / `golden` 会先 `__wasteland.freeze(0.75)` 冻结动画，保证同一帧每次渲染一致。
- 金标存的是可读的 32×18 数字网格（不是 PNG），diff 能看出是哪一块画面变了。
- `model.glb` 把材质索引烘成顶点色，下游引擎可重新着色；`manifest.json` 随附机位/调色/描边配置。

## 参数化原语（`src/kit.js`）

```js
k.wallWithOpenings('z', z, from, to, y0, h, m, [
  { at: 116, w: 8, y: 0, h: 13, kind: 'door', fill: M.dark, frame: M.woodDark, knobMat: M.yellow },
  { at: 102, w: 7, y: 7, h: 6, kind: 'window', glass: M.windowLit, lit: true },
], { seams: { step: 4, mat: M.sheetDark }, skirt: { h: 3, mat: M.rustDark } });

k.railing([[x0, z0], [x1, z1], ...], { h: 10, step: 6, rails: [0.35, 0.68, 1] });
k.ladder(x, z, y0, y1, w, m);
k.stairs(x, z, w, steps, rise, run, m);
```

主屋南立面、工坊侧墙、瞭望塔栏杆、门廊台阶都用它们重写过；新建筑优先用原语，不要再手写一摞 `wallZ`。

## 结构

```
src/  art.json 美术配置 · config.js 坐标/相机 · kit.js 建模原语（含对象注册表）
      shaders.js LUT 着色 + 后处理（描边分组色、空气透视、尘、像素材质层）
      world.js 编排/分桶雾 · buildings.js · props.js · terrain.js · fx.js · main.js
tools/ （仓库根）check-ground · check-pixels · shot · golden · export-glb · groundkit
```
