# 这里放你的场景

先打开 [world.js](world.js)。它会建立场景，把本项目的色板交给渲染器，再返回场景。用 Kit 搭的物件从这里调用 `world.addMesh` 加入；已经建好的 Three 模型用 `world.addModel` 加入。模型需要加载时，把 `buildWorld` 写成异步函数，等待资源就绪后再返回。

[terrain.js](terrain.js) 是可选的画地入口。要画一张索引地面时，在[作品配置](../art.json)里给 `ground` 填整数原点 `x0 / z0` 和边长 `size`，再把 `paintGround` 换成接收画笔的函数。初始值 `null` 表示这个作品可以直接从空画布开始。

有了明确的题材以后，可以把主体拆成独立文件，在这里记录哪些物件重要、从哪个方向看、哪些尺寸或动作有创作上的理由。颜色和亮暗关系放进[作品色板](../theme/palette.js)，布局留在场景里。
