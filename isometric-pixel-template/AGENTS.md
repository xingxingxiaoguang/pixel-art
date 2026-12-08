# AI 接手场景工程

当前委托决定这部作品要表达什么。先读用户输入、当前工程的 `src/art.json` 和 `src/scene/world.js`，辨认已有资产、输出要求以及本次允许改变的范围。新创作从仓库根的 `npm run scene:new -- my-scene` 开始。仓库附带的完整作品供查证实现，只有任务明确要改编它时才从示例创建工程。

## 如何取用知识

- 创作目标还很宽泛时，读[意图与输入](../isometric-pixel-template/course/intent/README.md)。区分用户指定的条件、从当前素材读出的事实、自己采用的可逆假设。
- 已知目标时，可以并行研读[空间关系](../isometric-pixel-template/course/composition/README.md)、[内容表示](../isometric-pixel-template/course/construction/README.md)和[视觉语言](../isometric-pixel-template/course/visual-language/README.md)。这些维度共享同一份画幅、观察方向、坐标约定和交付条件。[流程目录](../isometric-pixel-template/course/README.md)说明如何汇合。
- 某项实现不清楚，先按[能力地图](../isometric-pixel-template/CAPABILITIES.md)查接口和适用条件。要确认一段机制确实同时处理遮挡、着色或导出，再进入[完整作品附录](../isometric-pixel-template/appendix/README.md)。把返回的知识用于当前题目，自行决定造型、比例、色值和节奏。
- 保存一次可比较的原生渲染。新项目在项目目录运行 `npm install`、`npm run build`，需要 PNG 时接着运行 `npm run shot`。出现意外结果时，固定机位与时间，按[问题诊断](../isometric-pixel-template/course/questions.md)缩小范围。交付前按[验证与交付](../isometric-pixel-template/course/delivery/README.md)打开实际产物核对。

## 到哪里改

在本工程的 `src/scene/` 组织实例、落点和动作；在 `src/theme/` 定视觉处理；画幅、机位、光向、大气参数和时序集中在 `src/art.json`。通用接口在 `src/core/`，生成器给每个项目复制一份。修改底层前读[渲染流程](../isometric-pixel-template/ARCHITECTURE.md)。

沿用仓库根 AGENTS.md 中适用于当前表示方式的规则。索引地面的碎石、浮土用共享画笔成团绘制并清除孤岛；构建时保留地面和像素相位检查。旧作品自选的金标、行数预算及题材规则在接手相应作品时生效。
