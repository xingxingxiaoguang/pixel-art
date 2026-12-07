// 全局规格：像素对齐的坐标系统 + 相机/地面参数。
// 视觉语言（光线、大气、题材坐标）在 theme/ 里，不在这里。
//
// 正交相机，方位 45°、俯角 30°（经典 2:1 像素等距）。场景用「像素单位」建模：
//   地面 1 像素 (xg/zg) = √2 世界单位  → 屏幕上是一个 2×1 的菱形格
//   垂直 1 像素 (yg)    = 2/√3 世界单位 → 屏幕上正好 1 像素
// 屏幕映射：sx = xg - zg + 240,  sy = (xg + zg)/2 - yg
import art from './art.json' with { type: 'json' };

export const ART = art;
export const G = Math.SQRT2;
export const V = 2 / Math.sqrt(3);
export const VIEW_W = 480;
export const VIEW_H = 270;

// 屏幕基向量（世界坐标）：往右 / 往上各 1 像素
export const SCREEN_R = [0.70710678, 0, -0.70710678];
export const SCREEN_U = [-0.35355339, 0.8660254, -0.35355339];

// 地面贴图范围（地面像素）：1 贴图像素 = 1 地面像素 = 屏幕上 2×1 菱形
export const GROUND = { x0: -168, z0: -168, size: 576 };

// 相机 / 机位全部来自 art.json，代码里不再写第二份
export const PAN_LIMIT = art.camera.panLimit;
export const CAM_TARGET = art.camera.target;
export const CAM_DIST = art.camera.dist;
export const CAM_DIR = art.camera.dir;
export const FRAMES = art.frames;
