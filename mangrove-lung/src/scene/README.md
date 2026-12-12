# 潮肺浮圩的搭建入口

- [world.js](world.js) 组装西岸、鳃室、东圩和渡台，定义图鉴取样名单与关卡路径。
- [forms.js](forms.js) 提供截面放样、管路、流纹与取景平面坐标换算。
- [ecology.js](ecology.js) 定义盐泥阶地、红树、草簇、进水口、验潮杆与旧轨断梁。
- [workshop.js](workshop.js) 定义开裂的鳃室外壳、出水旁路和风帽、双囊气台、隔仓滤床、供水亭及木台。
- [pressureworks.js](pressureworks.js) 定义可抽陶膜匣、反冲阀树、观察窗、腐蚀桩、折断进水管与沉没压力壳。
- [settlement.js](settlement.js) 定义住宅、变向栈桥、水工、岸上货物、舟和渡台。

所有资产函数在本地 Kit 坐标搭建。总装中 `place(fn,u,v,y,scale)` 把水面投影的横、纵位置换回 Kit 平面坐标。例图和尺寸见[项目手册](../../README.md)。
