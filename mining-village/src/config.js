// 全局常量：像素 ↔ 世界的换算、视野、地面贴图范围、相机与太阳
// 美术参数（相机/机位/大气）的唯一来源是 src/art.json，改这里只改数值定义。
import art from './art.json' with { type: 'json' };

export const G = Math.SQRT2;                 // 地面像素 → 世界（2:1 等距：x/z 各 1 px = 屏幕 1 px 水平）
export const V = 2 / Math.sqrt(3);           // 竖直像素 → 世界（1 px = 屏幕 1 px 竖直）
export const VIEW_W = 480, VIEW_H = 270;     // 基准分辨率（整数倍放大）

export const GROUND = { x0: -168, z0: -168, size: 576 };   // 地面材质图覆盖的像素范围

// ── 美术参数（唯一来源：src/art.json）──
export const ART = art;
export const CAM_TARGET = art.camera.target;   // 视线落在地面上的点（像素）
export const CAM_DIST = art.camera.dist;
export const CAM_DIR = art.camera.dir;         // 场景 → 相机
export const PAN_LIMIT = art.camera.panLimit;  // 拖拽/按键平移上限（基准像素）
export const FRAMES = art.frames;
export const ATMOSPHERE = art.atmosphere;

// 正交相机在屏幕平面上的基向量（像素 → 世界），与 kit.js 的 R/U 同源
export const SCREEN_R = [0.70710678, 0, -0.70710678];
export const SCREEN_U = [-0.35355339, 0.8660254, -0.35355339];

// 光从左后上来：顶面受光，+z 面中间调，+x 面背光；投影落在屏幕右侧
export const SUN = (() => { const v = [-0.30, 0.75, 0.60], l = Math.hypot(...v); return v.map(a => a / l); })();
export const VIEW_DIR = [0.61237244, 0.5, 0.61237244];      // 场景 → 相机

export const WATER_Y = -3;                          // 水面高度（竖直像素）：低于它的几何体被染成水色（本场景无水面）
export const FOG = { near: art.atmosphere.fog[0], far: art.atmosphere.fog[1] };
