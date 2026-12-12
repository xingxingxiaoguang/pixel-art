# 在原生尺寸组织视线

## 人物与背景粘连

先看人物是否真的被挡住。独绘完整、现场残缺，优先找挡住它的物体。现场已完整，再看帽沿、肩、脚旁边的颜色以及轮廓接触。移动、换朝向、在身后让出一段不同明度的底色，都比一律加描边更容易保住原有风格。

在 [霜线](../../rime-archive/src/scene/world.js) 运行 `npm run inspect -- --object loading.worker`。下表在 0.75 秒固定其他物件，只改换卷员地面纵深。紧邻指人物可见像素中八邻域接触车体的个数。最后一列来自另一个机位。

| 相对原位 | 换卷场可见 | 紧邻履带车 | 补给线下缘 |
|---|---:|---:|---|
| 原位 | 4/76 | 4 | 余 15 px |
| 前移 4 px | 76/76 | 29 | 余 11 px |
| 前移 14 px | 76/76 | 2 | 余 1 px |
| 前移 16 px | 76/76 | 0 | 已裁切，画内仍显示 73/73 |

本作采用第三种，保持车前的工作关系。试图把接触降为零会损伤另一个机位。对照[改画前](../references/images/changeover-before.png)、[改画后](../references/images/changeover-after.png)。[余烬棚沿](../course/fieldwork/index.html#well) 还需要把值簿灯案与箱架沿通路排开。表现躲藏或密集排队时，可以让遮挡成为信息。

## 前后景抢焦点

把成片缩回原大，分别看三阶明度和细节密度。主体在明度图里已经消失，试改一组面的亮暗。大块关系成立却到处都是抢眼的短线，再试疏开高频边缘。在原图上确认颜色对比是否已经足够，明度图会舍弃色相差异。

[潮肺总装](../../mangrove-lung/src/scene/world.js) 的 `recede` 只让远岸退入湿雾，近处陶膜及栈桥保留原色。[前图](../references/images/estuary-before.png)与[后图](../references/images/estuary-after.png)还同时调整了水纹与站位，不能把所有改善都归于雾。换成[急诊夜景](../../neon-district-hospital/preview.png)，可以降低周围室内亮窗的比重，把最清楚的边界留给雨棚。导航图若需要多处设施同等可读，就分配不同的识别色。

## 留白与有意遮挡

空旷感来自参照物的关系。先摆一个能识别尺度的小物，检查视线能否沿连续轮廓到达远方。试着露出遗迹底边，比较它是漂在沙面上，还是确实沉进地表。

[坠穹全景](../../skyfall-continent/index.html)里城体与沙丘分层，[掩沙](../../skyfall-continent/src/scene/basin.js)遮住拱脚，旅人与风脊给出距离。运行 `npm run inspect -- --frame citadel --object city.hull` 看被遮掉的部分。与[月背的闸口](../references/images/habitat-after.png)对照，同样的掩埋落在通行平台上会让入口失去用途。判断依据是对象在此处承担的作用。
