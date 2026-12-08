# 本作品的场景与装配

[world.js](world.js) 是本工程开始画图的位置。它取得本项目的色板并建立一个 world。在返回前，可以用 `world.addMesh(kit)` 添加按像素单位建的几何，也可以用 `world.addModel(root, options)` 注册已有模型。需要读模型文件时，把 `buildWorld` 写成异步函数并等待；首帧应包含本次任务需要的全部输入。

把当前作品自己的实例来源、落点、尺寸、转角和动作放在本目录。若采用索引地面，在[作品配置](../art.json)里给出 `ground.x0 / z0 / size`，从[terrain.js](terrain.js)导出画地函数并交给 `createWorld`。当前默认值 `null` 表示没有索引地面。现有模型已经带有地表时，先验证它是否满足任务，再决定是否需要其他表示。

[空白工程接线](../../../isometric-pixel-template/starter/README.md)给出了可直接使用的函数和参数的单位。[内容与表示](../../../isometric-pixel-template/course/construction/README.md)用示例说明该复用哪层代码、哪些值必须回到当前输入重新确定。
