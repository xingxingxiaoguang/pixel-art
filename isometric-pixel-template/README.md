# 等距像素场景模板

本项目提供从 3D 几何到像素画面的渲染方法。仓库中的废土村演示了一种完整的美术选择。生成器从 `starter/` 取新项目的场景、色板与配置。AI 入口见 [AGENTS.md](AGENTS.md)。

## 新项目

```bash
npm run scene:new -- my-scene
cd my-scene
npm install
npm run build
```

初始 `art.json` 为 `{}`。页面使用主相机和透明画布，随浏览器视口调整尺寸。在 `src/theme/palette.js` 定义项目材质，通过 `src/scene/world.js` 的 `addMesh(kit)` 接入几何。选择索引地面时，将绘制函数传给 `createWorld(paintGround)`。

## 表达决定的归属

| 能力 | 项目如何选择 | 废土村的用法 |
| --- | --- | --- |
| 画幅和取景 | `resolution: [宽, 高]` 设置原生尺寸；可选 `camera.target`、`camera.zooms` 和 `frames[]` | 480×270，另配近景档位和四个命名机位 |
| 场景内容 | 用 Kit 组合形体；需要时使用地面、门窗、栏杆等原语 | 村落、道路、塔架和营火 |
| 色板和表面 | `createPalette` 接受项目命名的单色或五阶色；`createWorld(paintGround, surface)` 可注入材质处理 | 冷投影、立面流痕与分桶尘色在 `theme/surface.js` 和色板中定义 |
| 光、背景和描边 | 默认使用材质本色。按需设置 `lightDir`、`background`、`outline` 或传入 `world.atmosphere`；启用投影时提供 `world.bounds` | 月光、暖窗、组色描边和流动的远雾 |
| 动画 | 静态场景只渲染所需帧。更新器接收绝对秒数；`animation.stepFps` 和 `renderFps` 可独立选择 | 帧循环限 15fps，部分动画按每秒 8 步采样 |
| GLB 材质 | 默认导出中间色阶的无光照顶点色；`exportRamp`、`exportMaterial` 可选择色阶与标准材质参数 | 粗糙度 0.92 |

2:1 正交投影是此模板的坐标约定：地面沿单轴移动一格，屏幕横移一像素、纵移半像素。画幅比例、物体尺寸和机位数量独立于这个约定。建筑原语只有在场景调用时才产生几何；窗格、把手和岩石的贴地裁切由调用方选择。

## 出图和验收

```bash
npm run build
npm run shot
npm run shot -- --pass base --time 0.75
npm run golden:update    # 作品确定后，首次建立或有意更新金标
npm run verify           # 构建并比对
npm run export
```

没有命名机位时，截图使用主相机，文件名为 `view.png`；定义机位后可用 `--frame 名称` 选取。每张原图附带两倍最近邻预览。跨设备交付需要固定尺寸时，在项目内写明 `resolution`。

像素相位检查按作品的画幅和缩放档位运行。启用索引地面时，检查孤立高对比像素；新地面硬预算为 0.12%。金标比较同一机位的原生尺寸、基础色块和最终合成两组 32×18 亮度指纹，透明画面另存覆盖率，并检查回拨复现。core 上限 1000 行，总行数对登记基线做棘轮。

## 进一步参考

- [架构与题材迁移示例](ARCHITECTURE.md)
- [废土村的场景 brief](src/scene/README.md)
- [材质和大气接口](src/theme/README.md)
