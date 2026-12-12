# tools · 给项目用的命令和画笔

新项目和 `tools/` 应在同一层目录。日常操作可以用项目里的 npm 命令；想修改命令本身或查输出文件时，从这里找脚本。若在找“怎样画出某种材料、形状或地面”，直接看[模板能力地图](../isometric-pixel-template/CAPABILITIES.md)。

| 要做什么 | 在哪运行 | 实现与输出 |
| --- | --- | --- |
| 用真实文案试排像素字 | 模板或新生成的项目目录，`npm run glyphs -- --font 字稿.json --text '文案'` | [proof-glyphs.mjs](proof-glyphs.mjs) 打印字样和格数。加 `--png shots/label.png` 可通过 Chromium 导出透明原图。[从自己的字稿到墙面试样](../isometric-pixel-template/course/visual-language/lettering/README.md) |
| 创建新场景 | 仓库根目录，`npm run scene:new -- my-scene` | [new-scene.mjs](new-scene.mjs) 解析参数，[lib/scaffold.mjs](lib/scaffold.mjs) 复制通用管线并写入项目首页。默认得到空白工程。需要改编[完整示例](../isometric-pixel-template/appendix/README.md)时，加 `--example harbour`。 |
| 画碎石、积尘，清理孤立亮点 | 在作品的索引地面绘制函数里导入 | [groundkit.mjs](groundkit.mjs) 的 `speckle` 画成团小物，`dustPatch` 画有连续边缘的色斑，`denoise` 清理孤岛。`measureNoise` 可以测结果。[完整的调用方](../isometric-pixel-template/src/scene/yard.js) |
| 检查地面和机位 | 新项目目录，`npm run check`。正式构建也会执行这两项。 | [check-ground.mjs](check-ground.mjs) 用本项目色板的明度检查孤立点；[check-pixels.mjs](check-pixels.mjs) 检查投影和机位的像素网格。旧地面的历史值保存在 [ground-baseline.json](ground-baseline.json)。 |
| 从已经构建的作品拍一张图 | 作品目录，`npm run shot` | [shot.mjs](shot.mjs) 在 `shots/` 保存机位原图与两倍预览。[lib/capture.mjs](lib/capture.mjs) 负责找到取景页、选择机位并冻结到同一时刻。 |
| 交付离线二维画面 | 在作品的 `src/art.json` 选用 `bake`，然后从作品目录运行 `npm run build` | [bake-scene.mjs](bake-scene.mjs) 按机位取帧，[pack-animation.py](lib/pack-animation.py) 将多帧编码为无损 WebP，[baked.html](lib/baked.html) 是二维播放器的页面原稿。[verify-bake.mjs](lib/verify-bake.mjs) 可对照播放器、取景页和整像素平移的结果。 |
| 将网格交给另一个三维工程 | 构建好作品后，在作品目录运行 `npm run export` | [export-glb.mjs](export-glb.mjs) 写入 `export/model.glb`、清单和三维页面，实际材质转换由工程内的 [src/export.js](../isometric-pixel-template/src/export.js) 完成。 |
| 维护已有的旧作品 | 按对应作品的 `package.json` 运行 | [check-lines.mjs](check-lines.mjs) 与 [line-baseline.json](line-baseline.json) 用于登记了行数预算的作品。[golden.mjs](golden.mjs) 用于有金标的作品。模板的日常学习入口是选项预览和单项实验。 |
| 导出可重放场景 | 仓库根目录，`npm run replay:export -- --config 场景配置 --out 产物目录` | [TMJ 与 PixiJS 场景工具](replay/README.md)，包含资产图集、地图、程序地表和投影代理。 |

## 截图和烘焙需要什么

先在作品目录运行 `npm install` 安装 three 和 esbuild。普通空白项目的构建到这里就能完成。截图、三维导出，以及选用烘焙的构建，还要在后台打开 Chromium 实际画图。仓库里已经能运行 `npm run shot` 的环境可以继续沿用。如果是新机器，在作品目录运行 `npm install -D playwright` 和 `npx playwright install chromium`。也可以用 `PLAYWRIGHT_PATH` 指向已有的 Playwright 模块入口。

单张 PNG 不需要动画编码器。多帧 WebP 另需 `python3` 可导入支持 WebP 的 Pillow 10 或以上版本。模板目录的 `npm run build` 还会重做教学预览，生成项目的同名命令只构建自己的作品。[项目命令](../isometric-pixel-template/package.json)

## 取景台和发布复查

- `node tools/inspect.mjs rime-archive --object loading.worker` 直接从当前源码取景。只看摘要用 `--brief`，只取 JSON 用 `--json`。机位、原图、分件、几何取高及局部查询见[取景手册](../isometric-pixel-template/course/fieldwork/inspect.md)。命令与正式构建共享 [scene-build.mjs](lib/scene-build.mjs)，无需先发布。
- `node tools/sprites.mjs 场景` 按 `world.assets` 取出带锚点的透明 PNG。可在修帆所目录运行 `npm run sprites`。取样与兼容旧清单由 [sprites.mjs](lib/sprites.mjs) 处理，造型由页面加载，Node 无须直接导入 PNG 或 glTF。[登记示例](../isometric-pixel-template/starter/README.md#在整景和单件之间复用同一份造型)
- 有封面和图鉴的六个场景在各自目录运行 `npm run publish:art`。此命令只重建本地文件，依次构建、出机位、重画本项目的封面及图鉴、复查输出。单件清单保留每个项目原有字段，跨项目读取可用 `normalizeAssets(manifest)` 取得统一的 `id / name / file / width / height / anchor`。
- 在仓库根运行 `npm run check:art` 复核上述图鉴项目。它检查取景页与源码是否一致、机位和画幅是否匹配。全新检出没有本地图鉴时会明确提示。已有发布文件时，成套检查主机位与封面、已有机位图与当前页面的 RGBA、图鉴可读取性、资产清单的 ID、文件名、尺寸、锚点和非空覆盖。本地发布还会传入 `--shots` 要求所有机位图和图鉴交付物齐全，便于仓库不提交临时截图。以第一个机位、0.75 秒为当前六个项目的封面约定。美术诊断不参与判定。依赖仓库根的 Sharp、Playwright 和 Chromium。
- `npm run test:art` 在临时目录验证脚手架、投影、诊断、混合光照、透明取样与烘焙。需要上面的浏览器和 WebP 编码环境。
