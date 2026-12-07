import art from './art.json' with { type: 'json' };

export const ART = art;
export const G = Math.SQRT2, V = 2 / Math.sqrt(3);
// 2:1 正交投影：地面每步横移一像素、纵移半像素，高度每步纵移一像素。
export const SCREEN_R = [0.70710678, 0, -0.70710678];
export const SCREEN_U = [-0.35355339, 0.8660254, -0.35355339];
export const CAM_DIR = art.camera?.dir ?? [0.61237244, 0.5, 0.61237244];
export const CAM_TARGET = art.camera?.target ?? [0, 0];
export const CAM_DIST = art.camera?.dist ?? 1000;
export const PAN_LIMIT = art.camera?.panLimit ?? Infinity;
export const FRAMES = art.frames ?? [];
export const GROUND = art.ground;
export const [VIEW_W, VIEW_H] = art.resolution ?? [];

export function viewSizes(viewport) {
  const [w, h] = art.resolution ?? viewport;
  return (art.camera?.zooms ?? [w]).map(width => [width, art.resolution ? width * h / w : Math.round(width * h / w)]);
}
