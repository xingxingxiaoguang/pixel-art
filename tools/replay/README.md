# 可重放 2D 场景导出

共享工具生成 PixiJS 可加载的场景包。它负责从 Three.js 捕获可复用资产、验证并打包通道、输出程序地表数据及原生 JSON / Tiled TMJ。裁切和锚点作用于独立模型，布局、围栏路径和地表继续以数据交付。

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
npm run replay:export -- --config dusthaven/replay/profile.mjs --out dusthaven/appendix/scene
```

要完整重建示例，包括可双击的页面与下载包，进入 `dusthaven` 运行 `npm run replay`。[尘港示例](../../dusthaven/appendix/README.md)

## 创作者和工具的交界

| 创作者提供 | 工具生成 |
| --- | --- |
| 独立模型、稳定 ID、局部枢轴、所需朝向与动画采样 | 颜色、视空间法线、RG16 深度、共享裁切和图集 |
| 固定正交机位、像素密度、世界坐标布局、围栏套件与路径 | 原生地图 v2 和 TMJ，校验资产 ID、开口和地表材质 |
| 可重复的地表纹理、格网或稀疏块、贴花与邻接规则 | 材质小图集和重建参数，PixiJS 按视口绘制地面 |
| 几何的 `castShadow`，复杂物件可以提供独立代理 | 量化、焊接后的位置与索引。室外阴影由重放端按光向计算 |

配置文件默认导出 `{ source, inputs, prefix, config, fenceKits }`。从作品的 `art.json` 取固定机位和像素密度。源适配器和引用的创作文件位于工具工作区，`inputs` 声明捕获依赖的目录与跨项目文件。未变化的资产可由 `--map <布局.json|布局.tmj>` 单独更新地图，使用 `--force` 可以重新采集资产。 [尘港配置实例](../../dusthaven/replay/profile.mjs)

场景适配器默认导出 `openScene(config)`，返回下列字段。坐标为同一套世界单位，旋转为角度。场景表面为单层水平地表，地表格距和原点使用整数单位。

| 字段 | 输入 |
| --- | --- |
| `assets` | 至少包括资产 ID。可提供朝向、动画采样帧、占地、高度、碰撞代理 |
| `createAsset(id)` | 独立、未挂载的 Three.js 对象，根原点是落点。合并前登记 Kit 部件和枢轴，自定义着色转换为能采集的无光照颜色 |
| `map` | 原生 v2 布局，地表索引、`uid` 与 `asset`、栅栏路径、开口和出生标记 |
| `terrainTexture(name)` | 可以绘入 Canvas 的可重复材质纹理 |
| `poseAsset(object, frame)` | 可选。按帧号确定姿态，便于重烘复现 |
| `caster(id)` | 可选。为活动物件提供固定局部投影几何，或返回 `null` 关闭这一资产的投影 |
| `omissions` | 可选。把需要独立绘制或暂未适配的内容记入清单 |

## 接地免描边

在场景的 `art.json` 中配好 `outline.groundContact`，导出 profile 将该对象传给 `config.groundContact`。`assets` 列出默认免去底边的资产 ID，`height` 用采集模型的世界单位。例如尘港的 `height: 0.25` 表示四分之一米。场景和导出共用这份资产名单。[尘港配置](../../dusthaven/src/art.json) · [导出 profile](../../dusthaven/replay/profile.mjs)

资产清单的单项可以声明 `groundContact: true` 或 `groundContact: false`，分别开启或关闭单件烘焙的接地免描边。省略该字段时按场景名单继承。场景未配置接触距离时，显式开启使用一个采集像素对应的世界距离。全局 `outlines` 仍控制图集描边的总开关。

单件以模型根原点为落地标高。烘焙器只在靠近该标高、且与透明背景相邻的轮廓像素跳过描边。导出的清单在各资产的 `groundContact` 记录最终生效值。

## 宿主接入

`pixi/replay.js` 导出处理 PixiJS 8 WebGL2 的 `OutdoorReplay` 和 `createDepthSurface`。宿主以清单和地图 URL 加载场景，决定视口、光向和绘制时机。移动实例时提交已经算好的姿态。输入、物理和时序由宿主负责。资源可由宿主注入读取器，附录用这一接口读取本地副本。[宿主示例](../../dusthaven/replay/viewer.js)
