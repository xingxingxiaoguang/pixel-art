// 动效：烟、蒸汽、火焰、乌鸦。每帧一个 Kit（独立 mesh），按 8 步/秒切换显隐。
import { Kit, F_NOLINE, F_EMIT, mulberry32 } from './kit.js';
import { M } from './palette.js';

// 烟：烟团沿风（屏幕右上）升起、变大、变淡；深色底块 + 浅色主体 + 右上小块
export function smokeFrames(x, y, z, n = 6, m = M.smoke, m2 = M.smokeDark, big = 1) {
  const frames = [];
  for (let f = 0; f < 4; f++) {
    const k = new Kit();
    k.f(F_EMIT | F_NOLINE);
    for (let i = 0; i < n; i++) {
      const t = (i + f / 4) / n;
      const px = Math.round(x + t * 20 * big), pz = Math.round(z - t * 12 * big), py = Math.round(y + t * 24 * big);
      const s = Math.round((2.2 + t * 5.2) * big);
      const keep = Math.max(0.28, 1.0 - t * 0.62);
      k.d(keep).m(m2).vq(px, pz, s + 2, py, s + 1, m2, keep, keep * 0.9, 0.25);
      k.d(keep * 0.9).m(m).vq(px + 1, pz - 1, s + 1, py + Math.round(s * 0.5), s, m, keep * 0.9, keep * 0.8, 0.3);
      if (s > 2) k.d(keep * 0.7).m(m).vq(px + 2, pz - 2, s - 1, py + s, Math.max(1, s - 2), m, keep * 0.7, keep * 0.6, 0.3);
    }
    k.f(0).d(1);
    frames.push(k);
  }
  return frames;
}

// 冷却塔的白汽：柱状、上升慢、扩散快
export function steamFrames(x, y, z, n = 7, big = 1) {
  const frames = [];
  for (let f = 0; f < 4; f++) {
    const k = new Kit();
    k.f(F_EMIT | F_NOLINE);
    for (let i = 0; i < n; i++) {
      const t = (i + f / 4) / n;
      const px = Math.round(x + t * 12 * big), pz = Math.round(z - t * 7 * big), py = Math.round(y + t * 28 * big);
      const s = Math.round((2.8 + t * 5.4) * big);
      const keep = Math.max(0.22, 0.95 - t * 0.7);
      k.d(keep * 0.8).m(M.steam).vq(px, pz, s + 2, py, s + 1, M.steam, keep * 0.8, keep * 0.7, 0.25);
      k.d(keep).m(M.smoke).vq(px + 1, pz - 1, s, py + Math.round(s * 0.4), s - 1, M.smoke, keep, keep * 0.85, 0.3);
    }
    k.f(0).d(1);
    frames.push(k);
  }
  return frames;
}

// 油桶火：三帧火苗 + 底部的暖光
export function fireFrames(x, z, y = 4.6) {
  const frames = [];
  const shapes = [
    [[-1, 0, 3, 3], [1, 1, 2, 2]],
    [[-1, 1, 4, 3], [2, 0, 2, 3]],
    [[0, 1, 3, 4], [-2, 0, 2, 2]],
  ];
  for (let f = 0; f < 3; f++) {
    const k = new Kit();
    k.f(F_EMIT | F_NOLINE);
    k.d(0.55).m(M.forge).vq(x - 3, z - 1, 7, y - 0.5, 2, M.forge, 0.5, 0.3, 0.2);
    for (const [dx, , w, h] of shapes[f]) {
      k.d(0.8).m(M.forge).vq(x + dx, z - 1, w, y + 0.5, h, M.forge, 0.8, 0.5, 0.25);
      k.d(0.6).m(M.glow).vq(x + dx + 0.5, z - 1.2, Math.max(1, w - 1), y + 1, Math.max(1, h - 1), M.glow, 0.7, 0.4, 0.3);
    }
    k.f(0).d(1);
    frames.push(k);
  }
  return frames;
}

// 乌鸦：两帧，一小群
export function birdFrames(x, y, z, n = 4, seed = 9) {
  const rnd = mulberry32(seed);
  const pts = [];
  for (let i = 0; i < n; i++) pts.push([x + Math.round(rnd() * 30 - 15), y + Math.round(rnd() * 7 - 3), z - Math.round(rnd() * 24)]);
  const frames = [];
  for (let f = 0; f < 2; f++) {
    const k = new Kit();
    k.f(F_NOLINE).d(1).m(M.dark);
    for (const [px, py, pz] of pts) {
      const up = f ? 1 : 0;
      k.m(M.dark).vq(px, pz, 1, py + up, 1, M.dark);
      k.m(M.dark).vq(px - 1, pz + 1, 1, py + 1 - up, 1, M.dark);
      k.m(M.dark).vq(px + 1, pz - 1, 1, py + 1 - up, 1, M.dark);
    }
    frames.push(k);
  }
  return frames;
}
