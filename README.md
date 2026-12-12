# pixel-art

用 three.js 做的「像素风 3 渲 2」等距场景合集。各作品自行选择像素画幅，几何可按像素单位建模或从已有 UV 模型接入，颜色取自手调调色板，最终打包成单文件 HTML——双击即可运行，不依赖网络。

六个图鉴作品共有 30 个机位，支持在本地生成 149 件透明像素资产。打开各作品的 `index.html` 可直接查看场景。仓库保留运行入口、源码和教学素材，图鉴、封面、精灵、烘焙分帧与重放包按需生成。

| 场景 | 说明 |
| --- | --- |
| [`isometric-pixel-template/`](isometric-pixel-template) | [**AI 等距像素场景创作指南**](isometric-pixel-template/README.md) · [修帆所选项与预览生成方法](isometric-pixel-template/preview/README.md)，在相同机位比较铺地、边线与投影配色 |
| [零点急诊 · NIGHT SHIFT 07](neon-district-hospital/index.html) | 霓虹雨夜中的第七区总医院，含街区全景、急诊街口和屋顶救援坪。[场景源码与构建说明](neon-district-hospital) |
| [`wasteland-village/`](wasteland-village) | 暖风废土 · 新手村：月夜篝火、屋顶哨塔、水塔与风车，索引地面上的废土聚落 |
| [尘港 · 07 号聚落](dusthaven/index.html) | 暖风废土小镇，旧公路接入水站广场，石板街通往诊所、修理棚和集市。[进入探索](dusthaven/play.html) · [场景源文件](dusthaven) · [TMJ 导出与 PixiJS 重放附录](dusthaven/appendix/README.md) |
| [`jiangnan-town/`](jiangnan-town) | 烟雨江南 · 水镇：白墙黛瓦、石拱桥、乌篷船、水面倒影 |
| [`mining-village/`](mining-village) | 矿村 · 赭石谷：分层岩壁台地与矿洞、斜坡栈桥、选矿楼、井架与卷扬机房、原木村落、料场矿车 |
| [`wasteland-factory/`](wasteland-factory) | 末日废土 · 工厂区：锯齿天窗厂房、砖烟囱、水泥筒仓与输送廊、冷却塔、仓库月台、储油罐区、废料场 |
| [背风四号窑](leeward-kiln/index.html) | 群山环绕的废弃煅烧厂，塔顶风向袋与地面流沙以八秒循环播放。[砂岩断崖制作手记](leeward-kiln/docs/terrain/README.md) |
| [白昼盐镜站](salt-heliograph/index.html) | 盐海塌陷后，一座缺瓣的光学塔与残存的镜阵靠旁路线维持通信。[制作说明](salt-heliograph/README.md) |
| [潮肺浮圩](mangrove-lung/index.html) | 二号鳃室已经沉没。浮户靠修补的压力壳与可抽换陶膜净水。[制作说明](mangrove-lung/README.md) |
| [霜线磁带库](rime-archive/index.html) | 撕开的保温壳露出两排机柜，双芯旁路把冰隙边的读写厅接回暖舱。[制作说明](rime-archive/README.md) |
| [余烬换流庭](ember-switchyard/index.html) | 烧毁的西跨中，抢修工用折角铜排把裸露的阀塔接回馈线。[制作说明](ember-switchyard/README.md) |
| [月背织轨场](lunar-loom/index.html) | 撞击坑边的七号断轨，坑壁气闸、铜绕组与检修工作面仍在役。[制作说明](lunar-loom/README.md) |
| [坠穹荒陆](skyfall-continent/index.html) | 人造大陆化为沙海，黎明的沙脊遮住了坠落天空城的拱脚。[制作说明](skyfall-continent/README.md) |

AI 接到创作任务后，从[工作流目录](isometric-pixel-template/course/README.md)确认意图、输入依赖、表示方法和验证条件。新作品默认使用空白工程。[能力地图](isometric-pixel-template/CAPABILITIES.md)在每项通用机制旁给出修帆所的实际调用，并说明哪些参数和外观要为当前作品重新决定。

模板的 [创作参考](isometric-pixel-template/references/README.md) 可按美术问题查阅。每组配图都由项目代码在原生尺寸下渲染。[架构](isometric-pixel-template/ARCHITECTURE.md) 说明技术管线、视觉主题和场景创作之间的接口。

![潮汐修帆所](isometric-pixel-template/screenshot.png)

## 观察画面，再决定怎样改

- 打开[同机位四次改画](isometric-pixel-template/course/fieldwork/index.html)切换前后图。背景、遮挡、站台与人物的取舍见[实景复盘](isometric-pixel-template/course/fieldwork/README.md)。
- [按画面问题查经验](isometric-pixel-template/experience/INDEX.md) · [查询命令和报告](isometric-pixel-template/course/fieldwork/inspect.md)。模板、新项目和六个图鉴作品在各自目录用 `npm run inspect -- --brief` 直接看源码试稿。看图用 `shots/inspect/index.html`，给 AI 用的摘要在同目录 `brief.json`。
- 六个图鉴项目用 `npm run publish:art` 在本地重建页面、机位、图鉴与资产。仓库根用 `npm run check:art` 核对当前成品，用 `npm run test:art` 运行脚手架和渲染测试。[工具说明](tools/README.md#取景台和发布复查)

## 本地复现

在仓库根运行 `pnpm install --frozen-lockfile`。需要取景或烘焙时安装 `pnpm exec playwright install chromium`。动画烘焙还需支持 WebP 的 Python Pillow。

| 所需产物 | 到指定目录执行 | 输出 |
|---|---|---|
| 六个图鉴作品中的任一套 | 作品内 `npm run publish:art` | `cover.png`、`atlas.png`、`assets/manifest.json` 与透明 PNG |
| 修帆所选项对照 | 模板内 `npm run preview` | `preview.html` |
| 尘港分帧与重放 | 尘港内 `npm run build` 和 `npm run replay` | `baked/`、`appendix/index.html` 和 Tiled 包 |

## 用模板创作新项目

```bash
npm run scene:new -- my-scene
cd my-scene
npm install
npm run build
```

新项目包含空场景、空色板、空美术配置及共享 core。题材与模型在 `src/scene/`，材质在 `src/theme/`，画幅、光向、机位和动画时序在 `src/art.json`。已有模型可保留自身 UV、贴图和层级。AI 入口见 [模板 AGENTS.md](isometric-pixel-template/AGENTS.md)。

## 查看、出图与导出

要学习修帆所的铺地、描边或光色，按[画法对照说明](isometric-pixel-template/preview/README.md)生成本地 `preview.html`。直接打开作品目录中的 `index.html` 可看二维成品或实时场景。潮汐修帆所与尘港会离线播放已经烘焙的二维画面；构建生成的 `render.html` 是三维取景页。模板示例可用下列命令复现。

```bash
cd isometric-pixel-template
npm install
npm run build
npm run studies
npm run shot -- --frame sail-loft
npm run export
```

各作品可按需选用共享的地面检查、相位检查、出图与 GLB 导出工具。保留行数或金标的旧作品沿用各自的脚本和基线。旧场景的预览操作见各自的 README。

## 地面质感：约定与自动检查

使用索引地面的作品自行定义覆盖范围，1 个格点 = 屏幕上 2×1 的亮点。**单像素的高对比细节**放大后就是一颗“芝麻点”，
整片撒开就是满屏噪点——这类画法很容易被下一个场景照抄。因此仓库把规则做进了工具链：

- `tools/groundkit.mjs`：成团碎石 `speckle()`、浮土 `dustPatch()`、去孤岛 `denoise()`、量化 `measureNoise()`；
- `tools/check-ground.mjs`：在 node 里把每个场景的地面画一遍，统计孤立高对比像素占比。
  新场景硬预算 0.12%；老场景对基线做棘轮（只能变好），`--update` 拒绝放宽基线；
- 每个场景的 `build.mjs` 都会先跑这道检查，**不通过就不产出 `index.html`**。

```bash
npm run check                       # 全仓库
node tools/check-ground.mjs mining-village
```

细节规则与新增场景清单见 [AGENTS.md](AGENTS.md)。
