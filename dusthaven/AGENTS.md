# 等距像素创作入口

从用户给出的创作意图出发。需要留给下一位作者的决定记在 `src/scene/README.md`。仓库根的 `npm run scene:new -- <name>` 从空白 starter 创建项目。模板目录里的村落、主题和配置属于随附示例。

| 决定 | 归属 |
| --- | --- |
| 题材、主体、几何、摆放、动作 | `src/scene/` |
| 材质颜色、光影分阶、表面与大气效果 | `src/theme/` |
| 成品画幅、镜头、背景、光向、描边、时间采样 | `src/art.json` |
| 2:1 等距投影、整数像素相位、离屏缓冲、颜色与 ID 编码 | `src/core/` |

- `createWorld()` 创建空场景，`addMesh(kit)` 接入几何。需要索引地面时，在 `scene/terrain.js` 导出绘制函数，配置 `art.ground` 的 `x0 / z0 / size`，细节用仓库的 groundkit 成团绘制。
- 已有 UV 模型用 `addModel(object, { id, ramp, flags })` 接入。一个调用可绑定一个实例 ID，色阶与 Kit 共用 LUT。原始网格保留材质、UV、坐标和旋转，场景自行设置单位比例和 Three 灯光。
- 在 `art.json` 选用 `"bake": {}` 时，构建将无 WebGL 的二维作品写到 `index.html`，三维取景页写到 `render.html`。加 `time / count / fps` 可烘循环动画。多帧编码需要 Python 3 与支持 WebP 的 Pillow 10 及以上版本。
- 固定成品画幅写入 `resolution: [宽, 高]`。省略时使用渲染视口。命名机位按作品需要添加，未声明时用主相机。
- `npm run build` 生成单文件页面。`npm run shot` 固定时间导出原图；`--pass base` 可对照材质层，`--time` 选择秒数。脚本使用 `window.__pixelScene` 的 `frameNames()`、`setFrame(name)`、`setPass(pass)` 和 `freeze(seconds)`。
- 画面确定后用 `npm run golden:update` 建立本项目金标，后续用 `npm run verify`。地面预算、原图尺寸、像素相位、回拨复现和代码预算由工具检查。
