// 全局常量：像素 ↔ 世界的换算、视野、地面贴图范围、相机与太阳
export const G = Math.SQRT2;                 // 地面像素 → 世界（2:1 等距：x/z 各 1 px = 屏幕 1 px 水平）
export const V = 2 / Math.sqrt(3);           // 竖直像素 → 世界（1 px = 屏幕 1 px 竖直）
export const VIEW_W = 480, VIEW_H = 270;     // 基准分辨率（整数倍放大）

export const GROUND = { x0: -168, z0: -168, size: 576 };   // 地面材质图覆盖的像素范围

export const CAM_TARGET = [100, 96];        // 视线落在地面上的点（像素）
export const CAM_DIST = 1000;

// 光从左后上来：顶面受光，+z 面中间调，+x 面背光；投影落在屏幕右侧
export const SUN = (() => { const v = [-0.30, 0.75, 0.60], l = Math.hypot(...v); return v.map(a => a / l); })();
export const VIEW_DIR = [0.61237244, 0.5, 0.61237244];      // 场景 → 相机

// ── 江南水镇 ──
export const WATER_Y = -3;                          // 水面高度（竖直像素）
export const CANAL = { z0: 92, z1: 140, x0: -200, x1: 440 };   // 主河道（沿 x 贯穿全图）
export const BRIDGE = { x0: 124, w: 24, z0: 86, z1: 148, zc: 116, r: 12 };   // 石拱桥
export const FOG = { near: 1120, far: 1420 };       // 空气透视：按视深（z0）计
