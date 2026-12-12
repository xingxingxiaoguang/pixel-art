# 从作品源码取景

在已装好[依赖与 Chromium](../../../tools/README.md#截图和烘焙需要什么)的作品目录执行。适用于当前模板、新工程及六个图鉴作品。第一次接手运行 `npm run inspect -- --brief`，只需一个机位就加 `--frame`。查看帮助用 `npm run inspect -- --help`。

## 复现一个完整查询

以下命令在 `rime-archive` 中运行。每一条可以独立执行。默认目录中的摘要指向最后一次取景的结果，需要保留对照时用不同的 `--out`。

```sh
npm run inspect -- --frame changeover --brief
npm run inspect -- --frame changeover --pick 63,75
npm run inspect -- --object loading.worker --nearby 4
npm run inspect -- --frame changeover --surface 124.5,89.5 --project 124.5,0,89.5
npm run inspect -- --frame changeover --region 44,48,48,44
npm run -s inspect -- --object loading.worker --json
```

1. 先读原生整图。`--pick` 用左上为原点的整数列、行，按像素中心取样。分件 ID 来自实际渲染。相机射线只返回与该分件一致的几何交点。这里命中换卷员，`source` 从布局调用位置追到建模入口。交点位于人物表面，不能拿帽顶高度当脚底。
2. 用 `--object` 查稳定 ID 或完整名称。默认看所有机位。换卷员在 `field`、`traverse` 和 `changeover` 中有像素覆盖。补给线机位尤其要看下边距。[站位实验](../../experience/composition.md#人物与背景粘连)说明为什么紧邻不必降为零。
3. `--surface` 的两个数是 Kit 的 x、z。这里落在人物正下方，纵向穿过人物、雪面和深处的冰层。核对分件名、朝向和高度，选雪面 y=0。`--project` 接受 Kit 的 x、y、z，脚底投影是画面边缘坐标 [63,82]。负数可写成 `--project=-8,4,6`。
4. `--region` 按左、上、宽、高读取一片原生像素。输出原图裁片、最近邻放大和各分件的可见覆盖。区域统计不含遮挡后的部分。`--pick`、`--region` 与 `--object` 一次选一种。未指定镜头时点选、区域和单独取高使用第一机位。
5. `--nearby` 给出选中物体与其他画内独绘框之间的最大轴向间隙，单位为屏幕像素。投影框重叠时也记 0。查真正贴在一起的轮廓看 `touching`，要判断脚下接触则看三维表面。

## 如何读取结果

`--json` 将摘要单独写到标准输出。通过 npm 调用时用 `npm run -s` 屏蔽 npm 的标题。默认目录 `shots/inspect/` 中有以下文件。

| 内容 | 适合什么时候读 |
|---|---|
| `brief.json` | 先读 `build` 和 `objects`，再读相应机位的 `study`、`subjects`、`query` 和图片路径。`objects.frames` 只统计本次取景有独绘像素的机位，包含完全被挡的物件。 |
| `*.final.png`、`*.crop.png`、`*.detail.png`、`*.silhouette.png` | 原生整图、裁片、整数放大、剪影。特写围绕指定物件或首个有覆盖的关注对象。米白为可见，橙色为遮挡。单独查区域只给裁片与放大。 |
| `report.json` | 全部分件、几何范围、遮挡来源和接触关系。摘要会截短较长的列表。`hidden` 按行存放每段的起始像素和长度，起点按 y × 宽 + x 编号。`keys.png` 的红、绿通道分别是本帧编号的低、高字节。 |
| `index.html` | 人或 AI 可选用的离线查看器。分件编号独立于作品描边，用 `#机位名` 直达。 |

`build.sample` 为 `source`。每次从源码临时编译，比较同一编译器产生的页面与磁盘上的取景页。`current` 表示字节一致，`different` 表示不同，`missing` 表示尚未生成。烘焙项目只比较 `render.html`，交付的二维入口和资产另行验证。`repeatable` 仅说明同一时刻复画结果。诊断不写成品、不触发烘焙。`--images-only` 用于快速试稿，跳过分件、源码追踪结果和逐件复画。`--compare` 比较同一源码的两个绝对时刻，分件对应 `--time`，默认 0.75 秒。

## 怎样让对象便于再找到

只标注值得再次找到的物件。已有 `mesh.name` 或 `k.part('入口', draw)` 仍可用。需要跨次修改跟踪时，让 ID 随物件身份保持不变。两种写法选对应的一种。

```js
const gate = { id: 'court.gate', name: '压力闸', role: '入口', intent: '沿平台看见门洞' };
k.part(gate, () => drawGate(k));  // 合批的 Kit，内层标注优先
mesh.userData.part = gate;        // 或者独立网格
```

在 `src/art.json` 对应的机位对象里可加入 `"watch": ["court.gate"]` 和 `"study": "站台是否仍与门口连通"`。空白工程无需为使用工具添加这些字段。报告的 `key` 为上述稳定 ID，`id` 为本次取景的数字编号。按稳定 ID 优先、全名其次查找。重名报告 `ambiguous`，未登记为 `unknown`，画外、无覆盖或没有有效三角面时可出现 `no-sample`，画内完全遮挡为 `hidden`。

- `visible / solo` 比较现场与画内独绘的像素数。`box` 和 `extent.projected` 均为左、上、右、下。前者为画内独绘的半开区间，后者为包含画外部分的连续几何投影。`margins` 按左、上、右、下标注剩余像素。触边不等于裁切。
- `extent.min/max` 是变换后顶点的 Kit 范围。射线查询按实体三角形返回世界法线及 Kit 坐标。镂空纹理、着色器形变、透明层、粒子和绘画用面片可能与几何不同。上表面并不保证可走。网格无有效映射时省略源码位置。
- `touching.count` 按本件八邻域紧邻另一件的可见像素计数，按邻居去重，方向互换后数值可能不同。`blockers` 统计每个缺失像素最前方的分件。遮挡、留白与低对比都由本次表达目标决定。
