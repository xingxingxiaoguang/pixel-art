#!/usr/bin/env node
// 像素相位守门：机位与相机如果没落在整数像素上，整个场景的棱边都会糊 1px。
// 做法不依赖渲染：用 SCREEN_R / SCREEN_U 正交基把世界点投到屏幕坐标，
// 要求注视点位于整数相位，地面沿轴每步横移 1 像素、纵移半行。
//
//   node tools/check-pixels.mjs <scene-dir>
//
// 退出码非 0 即失败（build.mjs 会据此拒绝出包）。
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const EPS = 1e-6;
const dir = path.resolve(process.argv[2] ?? process.cwd());
const cfgUrl = pathToFileURL(path.join(dir, 'src/config.js')).href;
const { G, VIEW_W, VIEW_H, SCREEN_R, SCREEN_U, CAM_DIR, CAM_TARGET, FRAMES, ZOOM_VIEWS: legacyViews, viewSizes, ART } = await import(cfgUrl);

// 自动预览的实际视口由浏览器提供；此处只验证投影基与配置。
const ZOOM_VIEWS = viewSizes ? viewSizes([2, 2]) : legacyViews;
if (viewSizes && ART.resolution !== undefined &&
    !(Array.isArray(ART.resolution) && ART.resolution.length === 2 && ART.resolution.every(n => Number.isSafeInteger(n) && n > 0)))
  throw new Error('art.json.resolution 需要两个正整数');
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const near = v => Math.abs(v - Math.round(v)) < EPS;

// 世界点 → 屏幕像素（正交相机，view 宽度 = VIEW_W 世界单位）
function project(p, target) {
  const d = [p[0] - target[0], p[1] - target[1], p[2] - target[2]];
  return [Math.floor((VIEW_W ?? 0) / 2) + dot(d, SCREEN_R), Math.floor((VIEW_H ?? 0) / 2) - dot(d, SCREEN_U)];
}

const errors = [];
const checkPoint = (label, p, target) => {
  const [sx, sy] = project(p, target);
  if (!near(sx) || !near(sy)) {
    errors.push(`${label}: 屏幕坐标 (${sx.toFixed(4)}, ${sy.toFixed(4)}) 不在整像素上`);
  }
};

const base = [CAM_TARGET[0] * G, 0, CAM_TARGET[1] * G];
checkPoint('camera.target', base, base);

// 地面网格是 2:1 菱形：目标点的 x/z 必须同奇偶，否则整张网落在半像素行上
const parity = (label, x, z) => {
  if (!Number.isInteger(x) || !Number.isInteger(z)) errors.push(`${label}: target 必须是整数地面像素`);
  else if (((x + z) & 1) !== 0) errors.push(`${label}: target (${x}, ${z}) 奇偶不一致，地面会落在半像素上`);
};
parity('camera', CAM_TARGET[0], CAM_TARGET[1]);

// 帧：注视点同样要落到整像素；再在它周围取一圈整数像素点验证相位
for (const f of FRAMES ?? []) {
  const t = [f.target[0] * G, 0, f.target[1] * G];
  checkPoint(`frame "${f.name}" target`, t, t);
  parity(`frame "${f.name}"`, f.target[0], f.target[1]);
  // 地面网格是 2:1 菱形：相邻 texel 的 sy 相差 0.5 是正常的，
  // 这里要求所有采样点落在「整数或半整数」行上，即网格本身没有偏移
  for (const [dx, dz] of [[1, 0], [0, 1], [-7, 3], [13, -5]]) {
    const xg = f.target[0] + dx, zg = f.target[1] + dz;
    const [sx, sy] = project([xg * G, 0, zg * G], t);
    if (!near(sx) || !near(sy * 2)) errors.push(`frame "${f.name}" ground(${xg},${zg}): (${sx.toFixed(3)}, ${sy.toFixed(3)}) 脱离半像素网格`);
  }
  const z = f.zoom ?? 0;
  if (ZOOM_VIEWS) {
    if (!Number.isInteger(z) || !ZOOM_VIEWS[z]) errors.push(`frame "${f.name}": 未声明的缩放档位 ${z}`);
  } else {
    // 老场景仍按右移计算分辨率。
    const w = VIEW_W >> z, h = VIEW_H >> z;
    if (w <= 0 || h <= 0 || w * VIEW_H !== h * VIEW_W) errors.push(`frame "${f.name}": 非法画幅 ${w}×${h}`);
  }
}

if (ZOOM_VIEWS) {
  if (!ZOOM_VIEWS.length) errors.push('camera.zooms 至少要有一个档位');
  for (const [w, h] of ZOOM_VIEWS) {
    if (![w, h].every(n => Number.isSafeInteger(n) && n > 0) || (VIEW_W && w * VIEW_H !== h * VIEW_W))
      errors.push(`camera.zooms: ${w}×${h} 不是有效的等比整数画幅`);
  }
}
const normal = [
  SCREEN_R[1] * SCREEN_U[2] - SCREEN_R[2] * SCREEN_U[1],
  SCREEN_R[2] * SCREEN_U[0] - SCREEN_R[0] * SCREEN_U[2],
  SCREEN_R[0] * SCREEN_U[1] - SCREEN_R[1] * SCREEN_U[0],
];
if (normal.some((v, i) => Math.abs(CAM_DIR[i] - v) > EPS))
  errors.push('camera.dir 与屏幕基向量不匹配，2:1 像素投影已偏离');
if (errors.length) {
  for (const e of errors) console.error(`❌ ${e}`);
  console.error(`像素相位检查未通过（${errors.length} 项）`);
  process.exit(1);
}
console.log(`✅ 像素相位  ${path.basename(dir)}  主相机及 ${(FRAMES ?? []).length} 个命名机位`);
