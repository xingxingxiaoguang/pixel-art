# 从空白工程接入本次任务的内容

使用支持 JSON 导入属性的 Node.js 环境；本指南的命令在 Node.js 22 上验证。在仓库根运行 `npm run scene:new -- my-scene`。最后一个参数是新目录名，可换成符合当前任务的名字。然后进入该目录运行 `npm install`、`npm run build`。新项目的 `src/art.json` 初始为 `{}`，色板没有命名材料，`buildWorld` 返回空场景，索引地面尚未启用。此时页面透明、画幅随视口变化，是可以开始创作的状态。已经有目标工程时，直接使用其现有入口。

## 先把一个真实决定画出来

1. 从任务中选出第一张图要检验的关系。用户指定了画幅时，把实际的 `[宽, 高]` 写入本项目 `src/art.json` 的 `resolution`。需要对准地面某处时再配 `camera.target`，两个整数须同奇偶。画幅和背景没有固定艺术取值，透明交付时可省略背景色。
2. 选择自己的输入。使用 Kit 时，在 `src/theme/palette.js` 的 `createPalette({...})` 中加入当前作品使用的材质名和色值，再从 `src/scene/world.js` 组装几何。传入真实模型时，则先从源文件确认尺寸、枢轴和离线资源，按下面的模型接入方法执行。内容选择来自本项目。
3. 在工程目录用 `npm run dev` 监听修改。看到输出文件名后打开该文件，修改后等待重建再刷新。正式取图可用 `npm run build` 和 `npm run shot`。第一次截图需要 Chromium，详见[安装说明](../../tools/README.md#截图和烘焙需要什么)。从实际尺寸看这张图能否回答第一步提出的问题，然后再引入下一类内容。

## 可以抄到场景模块的两段接线

下面是可放在目标工程 `src/scene/` 下的两个独立函数。选择与你的表示方法相符的一段，从自己的 `buildWorld` 调用。函数的参数刻意由调用方提供，正文没有为新作品指定一套物件、取景或颜色。

**用体块验证位置和占幅。** 适用于需要先验证外轮廓与空间关系的内容。将 `position` 约定为 Kit 空间的 `[x,y,z]`，将 `size` 约定为 `[沿 x 的宽度, 垂直高度, 沿 z 的深度]`。下面显式重排参数，因为 `box` 的签名是 `(x,z,w,d,y,h,material)`。调用方传本作品中有效的材质编号，例如从自己的 `M` 里取得。

```js
import { Kit } from '../core/kit.js';

export function addVolume(world, position, size, material) {
  const [x, y, z] = position;
  const [width, height, depth] = size;
  const kit = new Kit();
  kit.box(x, z, width, depth, y, height, material);
  return world.addMesh(kit);
}
```

在空白入口中，先用 `const world = createWorld({ palette, paintGround })` 得到场景，在 `return world` 前调用这个函数。第一张图只验证一个体块时，一个 Kit 即可。多个对象需要用 ID 区分时，可以在一个 Kit 中用 `group` 分组；若使用多个 Kit，要协调编号。修帆所总装就是在实例超过一组时显式划分 ID 范围。[总装中的分组和注册](../src/scene/world.js)

**把一份刚性模型放到约定位置。** 下段可以原样接入同样的 core。调用者传入 glTF 文本或 GLB 字节、实际资源基地址、目标位置、放置参数和注册参数。异步 `buildWorld` 必须 `await` 完成后再返回。源模型使用受光材质时，还需在工程中设置适当的 Three 光照；外置纹理需要可解析、可随交付取得的地址。

```js
import { loadRigidModel } from '../core/load-model.js';
import { placeModel } from '../core/placement.js';

export async function addAsset(world, data, resourcePath, at, placement, registration) {
  const model = await loadRigidModel(data, resourcePath);
  const root = placeModel(model, at, placement);
  return world.addModel(root, registration);
}
```

`at` 是目标 Kit 坐标；`placement.pivot` 是源模型局部坐标，`unitsPerUnit` 表示一个源单位对应多少世界单位，`yaw` 以弧度计。为注册提供当前实例的 `id` 和本项目色板中用于边线查色的 `ramp`。原始 UV 和材质由模型携带。修帆所的绞盘使用同样的连续三步，原调用还包含测得的底脚偏移、阴影开关和船厂色板编号。换模型时，按自己的输入重新确定这些值。[绞盘调用](../src/scene/winch.js) · [两条建模路线的取舍](../course/construction/README.md)

各文件的职责还可以查[场景说明](scene/README.md)和[主题说明](theme/README.md)。需要排除场景错误时，先读[诊断目录](../course/questions.md)。

## 在整景和单件之间复用同一份造型

初次创作先做一组会互相遮挡的物件。先运行 `npm run inspect -- --brief`，从 `shots/inspect/brief.json` 读回原图与落点。用 `--pick 列,行` 查某个像素的来源。命名网格用 `mesh.name`，想在一个 Kit 内单独观察一部分，可以用 `kit.part('入口', () => drawEntrance(kit))`。名字只帮助取景，保留原来的线色分组。要追踪稳定 ID、查询支撑高度或看前后图，见[取景手册](../course/fieldwork/inspect.md)和[经验索引](../experience/INDEX.md)。按屏幕位置放置或混入二维远景可查[投影与图层](../ARCHITECTURE.md#把取景和画面检查接回装配)。

需要透明精灵时，把同一造型函数用于正常装配与独立取景。[修帆所入口](../src/scene/world.js)提供可运行示例。下面的 `drawGate` 由当前作品提供。

```js
const world = createWorld({ palette });
const gate = { id: 'gate', name: '入口', at: [0, 0, 0] };
world.assets = [gate];
if (new URLSearchParams(location.search).get('asset') === gate.id) {
  const kit = new Kit();
  drawGate(kit, ...gate.at);
  world.addMesh(kit);
  world.assetId = gate.id;
  return world;
}
// 在这里按主场景实际位置调用同一个 drawGate，最后返回 world。
```

从当前工程运行 `npm run build` 和 `npm run sprites`，输出在 `shots/sprites/`。可用 `-- --out assets` 明确指定交付目录。资产 ID 用字母、数字、下划线或短横线。单独取景时 `at` 是需要投影的 Kit 安装点，可选 `time`、`padding` 和 `allowClip`，默认 0.75 秒、1 px 透明边距、触及画框时提醒重新取景。单件输出走透明通道，不用背景色抠图。完整场景与单件需要相同光向时，同时传入需要的灯光和包围盒。

清单中 `anchor` 是裁后图片左上边缘到安装点的偏移。在二维端将目标安装位置减去该偏移即可放置，支持锚点在图外。精灵只能保留烘好的光色。要让角色从栏杆前走到栏杆后，可拆分遮挡层，或使用[深度重放工具](../../tools/replay/README.md)。
