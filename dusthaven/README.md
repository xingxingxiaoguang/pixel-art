# 尘港 · 07 号聚落

打开 [index.html](index.html) 即可离线播放整个聚落。入口和修理铺有独立机位。[入口](index.html#gate) · [修理铺](index.html#workshop)

![尘港聚落全景](baked/1-village.png)

村落沿用 Dusthaven 默认户外地图的地块与物件摆放。诊所、修理铺、杂货店与住宅按游戏功能改造了外观。地台保留三层切角侧壁、四种地块和有磨损的道路标线。模型的 UV、招牌、锈铁皮、旧漆、帆布与材质色阶都在本项目中生成。源美术取自 `aseprite/dusthaven` 的 `1ff4333`。

本作品选用 2:1 正交投影，14 个渲染单位对应原场景 1 米。全景 960×576，两个局部机位各 360×216。每个机位从 0.75 秒开始，以 8 fps 烘焙 5 秒。雾尘、门旗和居民的动作按循环重定时。视角、画幅和动作节拍可在本场景里修改。

## 场景导出附录

[PixiJS 重放](appendix/index.html)读取导出的 TMJ，提供全景、入口、修理铺和可切换的实时光照。[Tiled 场景包](appendix/dusthaven-tiled.zip)包含地图、图集、地表纹理与投影代理。[导出与创作流程](appendix/README.md)说明怎样修改和复现。

## 编辑与复现

从场景目录运行。构建和金标需要 Playwright 与 Chromium，无损动画编码需要 Python 3、Pillow ≥10 及 WebP 支持。

```sh
pnpm install --frozen-lockfile
npm run build
npm run verify
npm run shot -- --frame gate --time 0.75
npm run export
```

| 文件 | 内容 |
| --- | --- |
| [src/scene/map.js](src/scene/map.js) | 24×24 地块与默认实例布局 |
| [src/scene/assets.js](src/scene/assets.js) · [land.js](src/scene/land.js) | 三维模型、独立地块、地台与 UV 地表 |
| [src/theme/materials.js](src/theme/materials.js) · [lighting.js](src/theme/lighting.js) | 原色板、材质纹理、明暗阶和午后光照 |
| [src/art.json](src/art.json) | 画幅、机位、光向与烘焙时序 |
| [baked/](baked) | 三张原生 PNG 与三段无损动画，可直接交给二维引擎 |
| `render.html` | 本地构建生成的三维取景页，可用 `__pixelScene` 定帧、查看法线和 ID 缓冲 |

地表由原地图离线生成 UV 纹理。仓库的索引地面噪点指标仅针对 GroundPainter 地面。本场景通过原生帧、回拨与烘焙像素比对验收。
