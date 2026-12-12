# AI 接手场景工程

先读当前委托、本工程 README 的创作决定、`src/art.json` 中相关机位和 `src/scene/world.js`。区分用户要求、已经验证的作品取舍和本次可逆假设。新建原创工程在仓库根用 `npm run scene:new -- my-scene`。仅在明确改编修帆所时选示例。

- 原创先用体块或一个真实资产试出最关键的关系，原生尺寸确认构图后再做造型、光色和细节。局部改画先保存同机位原图。作品有意的留白、遮挡与低对比都可以保留。
- 在工程内运行 `npm run inspect -- --brief` 从当前源码取景。先看 `shots/inspect/brief.json` 指向的成片和局部图。需要查物件用 `--object 稳定ID`，找像素来源用 `--frame 机位 --pick 列,行`。先看画面，再读原因，改后复查相关机位。命令和边界见[取景手册](../isometric-pixel-template/course/fieldwork/inspect.md)。
- 按症状选[创作经验](../isometric-pixel-template/experience/INDEX.md)，查实现用[能力地图](../isometric-pixel-template/CAPABILITIES.md)，技术故障查[排错](../isometric-pixel-template/course/questions.md)，题目开放时按需读[创作流程](../isometric-pixel-template/course/README.md)。
- 布局造型在 `src/scene/`，材质和后期在 `src/theme/`，机位、灯光和时间在 `src/art.json`。改通用机制前读[架构](../isometric-pixel-template/ARCHITECTURE.md)。沿用仓库根适用于本工程的构建检查。
- 取景不更新交付物。交付按本工程脚本运行 `npm run build` 或带图鉴的 `npm run publish:art`，核对用户实际收到的文件。对后续修改有影响的决定及原因可简记在本工程 README，避免把本次试值当成其他作品的规则。
