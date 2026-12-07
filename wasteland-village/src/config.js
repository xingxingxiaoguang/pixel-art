// 全局规格：像素对齐的坐标系统
//
// 相机为正交相机，方位角 45°、俯角 30°（经典 2:1 像素等距）。
// 为了让所有轴对齐盒体的棱边都落在屏幕像素边界上，场景用「像素单位」建模：
//   地面 1 像素 (xg/zg) = √2 世界单位   → 地面上 1 像素在屏幕上是 2:1 菱形的一格
//   垂直 1 像素 (yg)    = 2/√3 世界单位  → 竖直方向 1 像素正好是屏幕 1 像素
// 屏幕映射：sx = xg - zg + 240,  sy = (xg + zg) / 2 - yg   （屏幕原点在左上）

import art from './art.json' with { type: 'json' };

export const ART = art;

export const G = Math.SQRT2;
export const V = 2 / Math.sqrt(3);

export const VIEW_W = 480;
export const VIEW_H = 270;
export const PAN_LIMIT = art.camera.panLimit;

// 地面贴图范围（地面像素）。1 贴图像素 = 1 地面像素 = 屏幕上 2×1 的菱形
export const GROUND = { x0: -168, z0: -168, size: 576 };

// 相机注视点（地面像素）与距离
export const CAM_TARGET = art.camera.target;
export const CAM_DIST = art.camera.dist;
export const CAM_DIR = art.camera.dir;
export const FRAMES = art.frames;
export const ATMOSPHERE = art.atmosphere;

// 月光从画面左侧斜掠过村子，约 32° 的仰角拉长地面投影。
const moonDirection = [-0.42, 0.56, 0.78];
const moonLength = Math.hypot(...moonDirection);
export const MOON = moonDirection.map(component => component / moonLength);

// 篝火的道具、火焰和光源共用同一组地面坐标。
export const CAMPFIRE = [205, 205];
export const CRYSTAL = [60, 9.5, 120];

// 屏幕基向量（世界坐标）
export const SCREEN_R = [0.70710678, 0, -0.70710678];
export const SCREEN_U = [-0.35355339, 0.8660254, -0.35355339];

// 风的地面方向：屏幕正右方
export const WIND = [1, -1];

// 谷口靠近风车的一列阵风：地面纵深、每秒横移的原生像素、两阵尘头的间距。
export const CANYON_GUST = { lane: 60, speed: 12, spacing: 205, phase: 0.02 };
