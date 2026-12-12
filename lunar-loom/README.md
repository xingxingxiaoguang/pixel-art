# 月背织轨场 · 七号断轨

[断轨工区](index.html)

撞击扯开了导轨头部的外壳。沿着露出的铜绕组向右看，吊机提起一只替换线盒，临时供电线还搭在检修面上。坑壁舱群前方，检修员从压力闸走向育苗架。舱壁暖窗与裸露的铜绕组，是灰色月壤上仍有人活动的两处标记。

## 创作意图与接续

突出露出的铜绕组和仍有人工作的闸口。闸前平台与坡肩共用一道高差，改地形时检查三名工人的脚下和育苗架的支腿。远景底画只用于构图，不能当作可行走表面。

在本目录用 `npm run inspect -- --frame habitat --brief` 看当前源码。改画后用 `npm run publish:art` 在本地生成封面、`atlas.png` 和 `assets/manifest.json` 对应的精灵。[取景与查询](../isometric-pixel-template/course/fieldwork/inspect.md) · [相近问题的画法](../isometric-pixel-template/experience/INDEX.md)

## 取景

- [开壳线圈](index.html#spindle) 中，完好的环箍、错位的绕组和撕开的薄片共用长轴，沿破口逐层减少覆盖。
- [坑壁气闸](index.html#habitat) 中，闸前削平的坡肩接住站台。育苗架沿坡往前挪，支腿按地貌高度下探。三名检修员给出通行尺度。
- [换卷吊台](index.html#transfer) 与[断口旁路](index.html#work-front) 可以沿着吊索、线盒和低处的跨接线核对维修路线。

## 装配与交付

主画幅 512×320。远景为[本地像素底画](src/scene/art/basin.png)，近处由地形网格、舱体和导轨构成。画幅与机位见 [art.json](src/art.json)，安装轴与站位见 [district.js](src/scene/district.js)。[设备清单](src/scene/world.js)让单件取景沿用实景造型与安装轴。打开[断裂导轨头](index.html?asset=B03)可单独查看。

清单的 `anchor` 按透明裁切后图像的左上边缘计算。在画面上选好目标安装点，减去该偏移再绘制。图鉴中每格标有自己的整数展示倍率。20 件资产沿用当前断轨方案。

装好根目录依赖和 Chromium 后在本目录运行 `npm run publish:art`，重新生成页面、五个机位、封面、图谱与资产。运行 `npm run inspect -- --frame habitat` 对照画面层次和分件遮挡。
