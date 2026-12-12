# 七号断轨的装配

[world.js](world.js) 注册 20 件独立取景资产，编号与名称供页面和图鉴共用。[district.js](district.js) 沿机床长轴摆放门吊、检修面和断轨，在气闸前安排人员与育苗架。以 [forms.js](forms.js) 的局部轴按纵剖面搭出[开壳机床](loom.js)、[检修平台](rail.js)和[舱室](life.js)。

[terrain.js](terrain.js) 提供凹坑、坡肩和地表高程。[horizon.js](horizon.js) 用有深度的直立像素面安放远景。PNG 由 esbuild 离线打包，发布工具从已构建的页面读取资产描述。
