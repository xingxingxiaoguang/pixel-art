# 尘港 · 07 号聚落

打开 [index.html](index.html) 即可离线播放整个聚落。[水站广场](index.html#square) · [入口](index.html#gate) · [修理铺](index.html#workshop)

[进入探索](play.html)从镇门外启程，可以沿公路进入聚落，走过水站广场和各建筑之间的街道。用 WASD 或方向键移动，也可以点击地面自动绕行。按 Esc 停止移动。探索页可离线打开，需要支持 WebGL 2 的浏览器。

![尘港聚落全景](baked/1-village.png)

旧公路穿过入口，接上水站广场。砂岩石板通往浅灰泥诊所、铁皮修理棚和旧便利店。沙地延伸到镇外，暖色日光下的几处阴凉供旅客停留。场景从 `aseprite/dusthaven` 的 `1ff4333` 演变而来，沿用 24×24 地块和拾荒聚落题材，重排了建筑和居民的站位。

本作品选用 2:1 正交投影，16 个渲染单位对应场景 1 米。全景 960×576，广场 600×360，入口与修理铺各 360×216。每个机位从 0.75 秒开始，以 8 fps 烘焙 5 秒。雾尘、门旗和居民的动作按循环重定时。

## 场景导出附录

[PixiJS 重放](appendix/index.html)读取导出的 TMJ，提供四个机位和可切换的实时光照。[Tiled 场景包](appendix/dusthaven-tiled.zip)包含地图、图集、地表纹理与投影代理。[导出与创作流程](appendix/README.md)说明怎样修改和复现。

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
| [src/scene/assets.js](src/scene/assets.js) · [land.js](src/scene/land.js) | 三维模型、独立地块与 UV 地表 |
| [src/scene/residents.js](src/scene/residents.js) | 四位居民的服装、道具、站姿与建筑锚点 |
| [src/theme/materials.js](src/theme/materials.js) · [lighting.js](src/theme/lighting.js) | 原色板、材质纹理、明暗阶和午后光照 |
| [src/art.json](src/art.json) | 画幅、机位、光向与烘焙时序 |
| [play/](play) | 探索入口、主角骨骼与步态、碰撞和寻路 |
| [baked/](baked) | 四张原生 PNG 与四段无损动画，可直接交给二维引擎 |
| `render.html` | 本地构建生成的三维取景页，可用 `__pixelScene` 定帧、查看法线和 ID 缓冲 |

地表由原地图离线生成 UV 纹理。仓库的索引地面噪点指标仅针对 GroundPainter 地面。本场景通过原生帧、回拨与烘焙像素比对验收。
