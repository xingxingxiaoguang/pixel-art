# 修帆所附录 · 材质、布光和画面合成

假设要把修帆所改成一间木工房。你可能既想把木梁改深，又想让木纹变粗。先分两步处理。颜色由颜料或色阶决定，纹理间距取决于笔触和 UV。先到场景里看这块梁由 `addMesh` 还是 `addModel` 加入，就知道应该打开哪一份材料。

## Kit 造的面怎样取色

[ramps.json](ramps.json) 给出修帆所每种材质的五种颜色，依次用于亮面、中间色、暗面、描边和投影。[palette.js](palette.js) 读取这些色阶，再调用通用的 [createPalette](../core/palette.js)。看到场景写 `M.timber` 时，含义是“这个面使用木材那一列颜色”。新项目能沿用这个查色方法，材质名字和每一行颜色都由作者提供。

想让木材受投影时偏紫，可以画木材自己的第五行。希望整套材料的投影都带相近冷调，可以研究 [cool-shadow.js](cool-shadow.js) 怎样从暗阶推导第五行。这两种做法在同一材质的同一行上二选一。描边色是第四行，太阳朝向来自作品的 [art.json](../art.json)，仍可分别选择。

布行的漆字可以直接用 Kit 画在牌面上。[店名字稿](shop-sign.json)同时保存字形和每种笔触的颜色。主题把漆色加到 Kit 色板，[店铺](../scene/cloth-shop.js)把连续同色的格子画成横向贴花。要改字，先改字稿，再去同一机位看它在柜台和屋檐之间是否清楚。[布行与修帆棚](../../../isometric-pixel-template/preview.html#frame=sail-loft)

## 有 UV 的表面怎样画笔触

[pigments.json](pigments.json) 存底色、接缝、凸棱、磨损等笔触的颜料。[materials.js](materials.js) 决定画笔落在哪里。读 `wood` 时看长纹如何跨过几格，读 `metal` 时看锈迹为什么靠近接头，读 `cloth` 时看宽褶和窄缝的区别，读 `stone` 时看灰缝如何错开。四个配方最后由 `makeMaterials` 包成可以挂到模型上的材质。

可迁移的做法，是先抓材料的结构方向和磨损原因，然后把纹理放回实际大小的部件上看。船厂的 32×32 图块、暖色铁皮和晒黄帆布都是这次的美术选择。想分辨自己画出来的是木纹还是单纯换了棕色，可以跟[材质板实验](../../../isometric-pixel-template/references/README.md#材质)一样，临时给所有材料相同的颜料。负责重复取样和纹理坐标的代码在 [texture.js](../core/texture.js)。

## 灯光、表面痕迹和整幅画的效果

[lighting.js](lighting.js) 的 `lightHarbour` 为 Three 模型添加半球光和方向光，并交出主光供管线安排阴影。新项目可学两种模型共用光向的做法。天光偏暖、补光偏青、灯有多强，则需要结合自己的背景和材质来选。

[coastal-light.js](coastal-light.js) 里有两个不同的例子。`coastalSurface` 处理 Kit 表面，给木柱加纵向雨痕，允许远树整组向雾色靠近。`lampSpill` 在最终画面里从深度还原墙面位置，再根据墙面离工作灯有多远画出暖光。把灯放在门边是[场景的决定](../scene/buildings.js)，让附近的墙呈现什么颜色是主题的决定。这两个函数依赖修帆所的材质名、灯位和大气参数；做城市夜景时，可照用接口，换成店招、路灯或车灯的画法。

调试时先固定一个机位和时间看 `base`，确认纹理和明暗，再看 `final` 判断描边与局部光。具体命令见[从哪张图查问题](../../../isometric-pixel-template/ARCHITECTURE.md#从哪张图查问题)。
