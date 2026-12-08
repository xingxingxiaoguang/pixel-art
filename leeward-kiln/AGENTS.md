# 背风四号窑

作品为独立目录。修改场景从 `src/scene/world.js` 定位，材质与大气放在 `src/theme/`，相机与时序放在 `src/art.json`。代码和工具均从项目内加载。

继续使用整像素机位和最近邻预览。索引地面的碎屑和浮沙用 `tools/groundkit.mjs` 画成簇，收尾执行两遍去孤岛。运行 `pnpm build` 检查地面预算与相机相位，再用 `pnpm shot` 查看原尺寸定帧。动作根据绝对时间取样并在配置时长处闭合，画面改变后同步更新 `pnpm loop` 的产物。
