# pixel-art

用 three.js 做的「像素风 3 渲 2」等距场景合集。渲染分辨率固定 480×270，所有几何按像素单位建模，颜色取自手调调色板，最终打包成单文件 HTML——双击即可运行，不依赖网络。

| 场景 | 说明 |
| --- | --- |
| [`wasteland-village/`](wasteland-village) | 暖风废土 · 新手村：沙尘、锈铁、帐篷营地、复活水晶 |
| [`jiangnan-town/`](jiangnan-town) | 烟雨江南 · 水镇：白墙黛瓦、石拱桥、乌篷船、水面倒影 |

两个场景共用同一套管线（`kit.js` / `shaders.js` / `palette.js` 各自独立演进）。

## 目录

```
wasteland-village/          暖风废土 · 新手村（见下）
├── index.html              构建产物（自包含，双击运行）
├── screenshot.png
├── build.mjs               esbuild 打包 + 内联
├── src/
│   ├── main.js             渲染管线（阴影 → 颜色 → 法线 → ID → 后处理）
│   ├── shaders.js          三阶色 LUT 着色器、后处理（描边/空气透视/尘）
│   ├── kit.js              像素单位建模工具（box/gable/cyl/rock/ribbon…）
│   ├── palette.js          57 个材质 × 5 行调色板（亮/中/暗/描边/冷调投影）
│   ├── world.js            场景编排、按深度分桶的整块空气透视、动画
│   ├── terrain.js          地面绘制、崖壁、台地
│   ├── buildings.js        主屋、工坊、水塔、瞭望塔、集市、帐篷
│   ├── props.js            路灯、围栏、井、篝火、载具残骸、前景大件
│   └── fx.js               火、烟、旗、尘卷风、近景沙粒
└── shots/                  过程截图（不纳入版本库）

jiangnan-town/              烟雨江南 · 水镇
├── index.html              构建产物（自包含，双击运行）
├── build.mjs  package.json  README.md
└── src/                    layout.js / world.js / buildings.js / props.js …
```

> 版本库只收文本源码与构建产物：`node_modules/`、`shots/`、`ref/` 以及图片等二进制文件都不入库（唯一的例外是 `wasteland-village/screenshot.png`，用作仓库预览图）。

## 运行

- 直接双击 `wasteland-village/index.html`。
- 改源码后重新构建：

```bash
cd wasteland-village
pnpm install
node build.mjs          # 输出 index.html
node build.mjs --watch  # 监听改动
```

## 操作

| 操作 | 说明 |
| --- | --- |
| 拖拽 / 方向键 / WASD | 整数像素平移镜头 |
| Z / 滚轮 | 整数倍缩放（480×270 → 240×135 → 160×90） |
| P | 导出 PNG |
| H | 隐藏 HUD |
| R | 复位 |

## 技术要点

1. **像素网格**：正交相机 45° 方位 / 30° 俯角，1 地面像素 = √2 世界单位、1 垂直像素 = 2/√3，几何坐标取整到像素，棱边落在像素边界。
2. **颜色**：每个材质只有 3 阶明暗 + 描边 + 冷调投影，存进 5 行 LUT；明暗靠门限切档，不做平滑光照，也没有抗锯齿。
3. **阴影**：自建正交阴影图 + 4 tap 多数表决（边缘是像素阶梯而非灰边）；背光面跳过阴影查询，避免掠射面自阴影。
4. **描边**：后处理用「平面感知的深度偏差 + 绝对深度差」判定真轮廓，再叠凸棱高光和 ID 边；掠射面（斜屋顶、地面）不会被误判成一整片黑边。
5. **空气透视**：按物体深度分桶，一个物体一个雾量整块淡出（不是逐像素），配合去饱和、贴地尘、顶部尘光、近景压暗。
