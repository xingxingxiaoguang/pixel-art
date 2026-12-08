# 背风四号窑

一座留在盐碱荒原里的煅烧厂。两辆料斗车停在断轨上，回转窑敞着炉口，拆下的齿圈已经半截没进沙里。塔顶风向袋、车间破帘和掠过枕木的薄沙朝同一侧运动。

[打开场景](index.html) · [八秒循环动图](shots/kiln-loop.webp) · [原尺寸 PNG](shots/kiln.png) · [两倍像素预览](shots/kiln@2x.png)

页面可直接用浏览器离线打开，支持暂停和继续。支持 WebGL 2 的浏览器会实时绘制场景，读取到系统的减少动态效果偏好时从静帧开始。动图与 PNG 可单独使用。

## 创作与工程

[砂岩断崖制作手记](docs/terrain/README.md)把通用几何、四号窑的美术选择和同机位对照图放在一起，并用一块退潮岩棚演示如何换题材。

- **空间**　以料轨和窑筒构成两条斜线，前景废齿圈呼应炉口。厂房的最后一跨留出真开口，能透过缺损的屋面看见桁架。厂区坐落在弧形山坳里。左翼山脚贴近旧铁路，右翼山脊绕过砂岩台地，后方两道错落的山岭连接两侧。太阳从左边的低垭口露出。
- **色彩**　沙土用杏黄和赭石，设备保留褪色的灰绿搪瓷。窑身沿圆周铺设剥漆，烟囱沿砖皮排布焦痕，风积沙纹顺着风向拉长。崖冠、断面与碎屑坡沿用厂房的日照方向，岩层色带按世界坐标贯穿转角。
- **技术来源**　从指定等距像素模板的空白 starter 起步，沿用 Kit 几何、2∶1 正交投影、材质索引地面、分色阶着色和定帧接口。厂房、机械、编号字稿、色板、台地以及动作均为这幅场景制作。

| 修改内容 | 入口 |
| --- | --- |
| 画幅、日照、机位、时序 | [作品配置](src/art.json) |
| 总装、空间范围 | [场景装配](src/scene/world.js) |
| 锯齿车间、烟囱、塔楼 | [建筑](src/scene/hall.js) |
| 炉体、输送桥、旋风分离器 | [工艺设备](src/scene/kiln.js) |
| 铁路、料斗车、荒漠植被 | [厂区](src/scene/yard.js) |
| 剥落、断梁、废齿圈 | [损坏构件](src/scene/damage.js) |
| 流沙、风向袋和破帘 | [风动](src/scene/wind.js) |
| 群山、侧翼山脊与厂后山嘴 | [环谷山脉和山口](src/scene/ranges.js) · [岩床与崖冠设计](src/scene/cliff-design.js) · [断崖装配](src/scene/escarpment.js) |
| 地面、色板和大气 | [沙地](src/scene/terrain.js) · [材质](src/theme/palette.js) · [天空与岩层着色](src/theme/horizon.js) |

## 重新构建

在本目录使用 Node.js 22.12 或更高版本。依赖锁定在 pnpm 锁文件中。

```sh
pnpm install --frozen-lockfile
pnpm build
```

构建时检查机位的像素相位和索引地面的孤立高对比像素。页面中可用原生定帧接口 `window.__pixelScene.freeze(0.75)` 重现交付的静帧，用 `unfreeze()` 恢复时间采样。

## 重新出图

```sh
pnpm exec playwright install chromium
pnpm shot
pnpm loop
```

截图脚本在 0.75 秒取样，输出 560 × 336 原图和 1120 × 672 最近邻预览。动图按每秒 8 帧采样，使用 Python 3 和带 WebP 支持的 Pillow 编码。
