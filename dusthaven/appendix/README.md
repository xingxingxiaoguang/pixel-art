# 尘港附录 · 场景导出与重放

[打开 PixiJS 重放](index.html) · [下载完整 Tiled 场景包](dusthaven-tiled.zip) · [查看 TMJ](scene/map.tmj) · [返回原作](../index.html)

双击附录的 `index.html` 即可离线查看。选择全景、水站广场、入口或修理铺，用晨光、午后和月夜比较阴影，或打开法线、深度和投影可见度通道。拖动场景，或者聚焦画布后使用方向键，可以检查机位以外的模型摆放。在线打开时，PixiJS 直接请求 `scene/map.tmj` 与配套文件。离线页面读取同一批产物的本地副本。

## 用 Tiled 编辑

解压完整场景包，用 Tiled 打开其中的 `map.tmj`。在 `Terrain` 改地表材质，在 `Objects` 移动物件锚点，用 `Fences and openings` 编辑栅栏路径和门洞。物件用稳定的 `asset` 与 `uid` 连接图集。保持 `terrain.png` 和地图内记录的相对路径有效。直接保存新布局，再用下方命令更新附录。

| 产物 | 游戏或工具如何使用 |
| --- | --- |
| [map.tmj](scene/map.tmj) · [map.json](scene/map.json) | 同一布局的 Tiled 文件与原生 JSON。包含地表索引、边界、贴花、摆放和围栏路径 |
| [manifest.json](scene/manifest.json) · [图集索引](scene/dusthaven-0.json) | 相机投影、资源清单、资产枢轴、朝向与颜色、法线、深度通道 |
| [terrain.json](scene/terrain.json) · [terrain.png](scene/terrain.png) | 小幅地表材质与邻接规则。PixiJS 按视口生成地块 |
| [casters.json](scene/casters.json) | 局部投影几何。场景光向改变时，由 PixiJS 重算室外阴影 |

## 作者怎样接入

1. 用[原始地图](../src/scene/map.js)作为位置和材质的来源，用[模型工厂](../src/scene/assets.js)返回零点为枢轴的独立模型。
2. 在[项目适配器](../replay/source.js)声明需要采集的朝向、地表材质与重复纹理。围栏片拆成可复用的板件和立柱，以路径和入口缺口拼合。[模块装配](../replay/architecture.js)
3. 用[共享导出器](../../tools/replay/README.md)采集颜色、法线、深度及投影代理，再由[附录宿主](../replay/viewer.js)把 TMJ、机位、灯光和场景绘制接到 PixiJS。人物作为场景摆放，游戏可用自己的物理和运行时控制实例。

幕布、风沙、烟雾和地面细碎装饰由原作表现。附录用固定姿态呈现四位居民，外围散石归为三种可复用的尺寸。附录覆盖可编辑的游戏布局和静态环境，原作保留完整的动态镜头和主题后期。

## 构建与验收

在仓库根安装共享工具依赖，进入尘港目录运行附录命令。发布通过 Chromium 捕获，需要 Playwright 浏览器。压缩包由 Python 3 标准库生成。

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
cd dusthaven
npm run replay
npm run replay:check
```

改过 TMJ 或原生 JSON 时，运行 `npm run replay -- --map /path/to/layout.tmj`。导入旧图时，导出器跳过旧地台侧壁，并沿用地图的地表和其余摆放。模型、材质和设置未变时，导出器会复用图集与投影代理。省略 `--map` 可从场景源码恢复默认布局。`npm run replay:check` 验证默认地图的数据往返、在线与离线的画面、命名机位、平移和实时光照。

建筑图集默认沿用尘港的 `outline.groundContact` 资产名单。单件如需另设，在导出资产的定义中显式填写 `groundContact: true` 或 `groundContact: false`。[配置与落地原点约定](../../tools/replay/README.md#接地免描边)
