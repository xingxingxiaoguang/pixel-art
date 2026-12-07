# 矿村 · 赭石谷

用同一套「3渲2」管线（Three.js 正交投影 + 像素单位建模 + 调色板 LUT 分阶着色 + 后期描边 / 雾）做的第三个场景：午后山谷里的采矿小镇。
打开 `index.html` 即可（单文件，无外部依赖），`node build.mjs` 重新打包。

```bash
pnpm install
node build.mjs          # 输出 index.html
node build.mjs --watch  # 监听改动
```

操作：拖拽 / WASD 平移 · 滚轮 / Z 缩放 · R 复位 · P 导出 PNG · H 显示隐藏 HUD

## 美术配置：`src/art.json`

相机与机位不写在代码里，改这里就行：

| 字段 | 作用 |
| --- | --- |
| `camera.target / dist / dir` | 主相机注视点（地面像素）、距离、方向；`target` 必须落在整像素上（x/z 同奇偶） |
| `camera.panLimit / zooms` | 平移上限、三档画幅 |
| `atmosphere.fog / skyColor` | 后期雾带与清屏色 |
| `frames[]` | 机位：名字 + target + zoom，`tools/shot.mjs` 与页面 `setFrame()` 共用 |

`node build.mjs` 会先跑两道守门：`check-ground`（地面噪点预算）+ `check-pixels`（机位是否落在整像素相位），任一不通过就**不写 index.html**。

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
- `model.glb` 把材质索引烘成顶点色，下游引擎可重新着色；`manifest.json` 随附机位/调色配置。
- 页面调试对象：`window.__wasteland`（`setFrame / frameNames / freeze / exportGLB / postMat`）。

## 画面里有什么

- **矿区**（右上，雾里）：分层岩壁的台地，台地顶上有洞口小棚、火药库、松树；洞口前的矿车沿**斜坡栈桥**滑下来，穿过选矿楼的矿仓。
- **选矿楼**（中）：石基 + 木框架，下层卸矿门与溜槽，上层开放露出破碎齿轮与飞轮，铁皮双坡顶，砖烟囱冒烟。
- **竖井**（右）：四腿收分的井架 + 天轮 + 罐笼 + 井口石圈与围栏；旁边的卷扬机房开着 +x 面，能看到卷筒和大手轮，钢索一直拉到天轮。
- **村子**（左中，门都朝路）：原木宿舍（带门廊）、杂货铺（门廊 + 招牌）、两间木屋、远处雾里的另一间；水塔、水井、菜地、木料堆、锯木架、牧场围栏。
- **料场**（右下）：侧线上停着的矿车、矿石堆、煤堆、油桶、木箱，锻铁房（炉火自发光 + 地面橙光），敞棚。
- **地面与远景**：干草 / 泥土大块混合的底色，车辙土路两条，料场碎石与油污，轨道道床；左侧两级台地远山、村后远岭、台地后的后山都按视深整块淡入暖尘雾。
- **动效**：烟囱与烟管的烟（随风向往右上飘）、井架红旗、三段路线循环运行的矿车、推车 / 走路 / 挥镐的矿工、飞过的鸟群、灯柱的地面光晕。

## 布局

所有坐标都在 `src/layout.js` 的 `L` 里（像素单位，屏幕映射 `sx ≈ 236 + x − z`，`sy ≈ 37 + (x + z)/2 − y`）：

```
 z=-112 ─────────── 台地 (y=18) ────────────  x 20..232
          洞口(119,-31)  斜坡 x=125 z -10→25  y18→10
 z=-10   ──────── 岩壁 ──────────────
             栈桥 z 25→58 (y=10)      后山 (雾)
 z=14..34   卷扬机房 152..174   竖井井架 (186,8)
 z=55..82   选矿楼 110..140          侧线 z=82 x 142..290
 z=90   宿舍 30..74 │ 杂货铺 34..60  │ 锻铁房 176..194 │ 敞棚 244..272
 z=124  木屋 68..88  │ 菜地 94..112   │ 料场 130..300 × 95..172
 z=172  木屋 40..62  水塔(-6,150)    │
 z=150..160  土路 B ─────────────  x 20..142
 x=12..22    土路 A（沿 z）             z=214 牧场围栏
 z=250
```

## 文件

- `build.mjs` esbuild 打包 + 内联成 `index.html` · `package.json` · `src/template.html` 页面壳（标题 / HUD / 页面配色）
- `src/config.js` 视口 / 相机 / 太阳 / 雾（`FOG { near: 1030, far: 1330 }`）· `palette.js` 76 个材质 × 6 行调色板（亮/中/暗/描边/冷调投影/倒影；暖赭石、锈铁、松绿，雾色 `HAZE1 #c9bfa9`）
- `shaders.js` toon / normal / id / post（本场景把画面上沿的雾化阈值从 0.30 收到 0.24，让台地洞口更清楚）· `kit.js` 建模工具（新增 `strut(a, b, w, m)` 任意方向方棱柱，用于井架腿 / 斜撑 / 栈桥纵梁）· `ground.js` 地面材质图与噪声
- `src/layout.js` 全部坐标 · `terrain.js` 地面图 + 分层岩壁台地 / 岩包 / 远山 · `buildings.js` 宿舍 / 杂货铺 / 木屋 / 选矿楼 / 卷扬机房 / 井架 / 水塔 / 锻铁房 / 敞棚 / 火药库 / 洞口 · `props.js` 轨道 / 栈桥 / 矿车 / 围栏 / 灯柱 / 矿石堆 / 木箱桶 / 松树 / 矿工 / 马车 / 菜地 … · `fx.js` 烟 / 旗 / 鸟 / 运行矿车
- `world.js` 组装（地面 → 地形 → 建筑 → 摆件 → 动效，按视深分 12 桶做整块空气透视）· `main.js` 渲染循环与交互
- 调试：`__mine.postMat.uniforms.uDebug.value = 1..6` 看深度 / 法线 / id / 阴影 uv / 阴影图 / 阴影偏差

## 经验

- 动态网格（烟的每一帧、运行的矿车）必须在 `buildWorld` 里一次建完，`main.js` 只在启动时收集一次 `userData.mats`。
- `kit.rock()` 第 7 个参数是材质，传 `0` 会被当成 grass，要省略时传 `undefined`。
- 想在无 Chrome 的情况下抓运行时错误：`node --input-type=module -e "const w = (await import('./src/world.js')).buildWorld(); for (const u of w.updaters) u(1.25, 0)"`。
- 远处的东西会被 `shaders.js` 后处理里"画面上沿雾化"再压一次，远岭要用偏暗的岩层才读得出轮廓。

*（截图不纳入版本库，放在 `shots/`。）*
