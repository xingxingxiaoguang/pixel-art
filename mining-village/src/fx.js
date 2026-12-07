// 动效：烟 / 旗 / 矿车 / 飞鸟。每帧是一个 Kit（独立 mesh），按 8 步/秒切换显隐；移动体改 mesh.position。
import { Kit, F_NOLINE, F_EMIT, mulberry32 } from './kit.js';
import { M } from './palette.js';
import { G, V } from './config.js';
import { oreCart } from './props.js';

// 烟：n 个烟团沿风向（屏幕右上）升起、变大、变淡；每个烟团 = 深色底块 + 浅色主体 + 右上小块（轮廓不方正）；自发光取亮阶
export function smokeFrames(x, y, z, n = 4, m = M.smoke, m2 = M.smokeDark, big = 1) {
  const frames = [];
  for (let f = 0; f < 4; f++) {
    const k = new Kit();
    k.f(F_EMIT | F_NOLINE);
    for (let i = 0; i < n; i++) {
      const t = (i + f / 4) / n;
      const px = Math.round(x + t * 11 * big), pz = Math.round(z - t * 7 * big), py = Math.round(y + t * 22 * big);
      const s = Math.round((1.5 + t * 3.2) * big);
      const keep = Math.max(0.3, 1.0 - t * 0.55);
      k.d(keep).m(m2).vq(px, pz, s + 2, py, s + 1, m2, keep, keep * 0.9, 0.25);
      k.d(keep * 0.9).m(m).vq(px + 1, pz - 1, s + 1, py + Math.round(s * 0.5), s, m, keep * 0.9, keep * 0.8, 0.3);
      if (s > 2) k.d(keep * 0.7).m(m).vq(px + 2, pz - 2, s - 1, py + s, Math.max(1, s - 2), m, keep * 0.7, keep * 0.6, 0.3);
    }
    k.f(0).d(1);
    frames.push(k);
  }
  return frames;
}

// 旗：旗杆顶在 (x,y,z)，旗面沿 −z（屏幕右上）飘
export function flagFrames(x, y, z, len = 8, h = 4, m = M.red, m2 = M.rustB) {
  const frames = [];
  for (let f = 0; f < 4; f++) {
    const k = new Kit();
    k.m(M.woodDark).box(x - 0.25, z - 0.25, 0.5, 0.5, y - 10, 10);
    k.m(M.steel).octa(x, y + 0.5, z, 0.45, 0.45, 0.45, M.steel);
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const wav = Math.round(Math.sin(u * Math.PI * 1.5 + f * Math.PI / 2) * 1.3 * u);
      const hh = h - Math.round(u * 1.4);
      k.f(F_NOLINE).m(i < len * 0.55 ? m : m2).vq(x, z - i - 0.5, 1, y - 9 + wav, hh, i < len * 0.55 ? m : m2);
    }
    k.f(0).d(1);
    frames.push(k);
  }
  return frames;
}

// 飞鸟：两帧，一群 v 形
export function birdFrames(x, y, z, n = 5, seed = 5) {
  const rnd = mulberry32(seed);
  const pts = [];
  for (let i = 0; i < n; i++) pts.push([x + Math.round(rnd() * 26 - 13) - Math.round(rnd() * 10), y + Math.round(rnd() * 6 - 3), z - Math.round(rnd() * 20)]);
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

// 矿车运行的三段路线（像素坐标）：洞口出来 → 斜坡 → 栈桥 → 选矿楼
export const CART_PATHS = [
  { from: [125, 18, -30], to: [125, 18, -10.5] },
  { from: [125, 18, -10], to: [125, 10, 25], slope: true },
  { from: [125, 10, 25], to: [125, 10, 59] },
];

// 建一个沿路线运行的矿车 mesh（mkMesh(kit, haze) 由 world.js 提供，保证 userData.mats 齐全），返回 { mesh, step(t) }
export function makeCart(mkMesh, path, seed, phase, period = 22) {
  const k = new Kit();
  oreCart(k, 0, 0, 0, 'z', true, seed);
  const mesh = mkMesh(k, hazeOfPath(path));
  const theta = path.slope ? Math.atan2(8 * V, 35 * G) : 0;
  return {
    mesh,
    step(t) {
      const s = ((t / period + phase) % 1 + 1) % 1;
      const px = path.from[0] + (path.to[0] - path.from[0]) * s;
      const py = path.from[1] + (path.to[1] - path.from[1]) * s;
      const pz = path.from[2] + (path.to[2] - path.from[2]) * s;
      mesh.position.set(px * G, py * V, pz * G);
      mesh.rotation.x = theta;
    },
  };
}
function hazeOfPath(p) {
  // 与 world.js 的 hazeOf 同口径：视深 d≈1169.7−0.866(x+z)−0.577y → FOG {near:1030, far:1330}
  const x = (p.from[0] + p.to[0]) / 2, y = (p.from[1] + p.to[1]) / 2, z = (p.from[2] + p.to[2]) / 2;
  const d = 1169.7 - 0.866 * (x + z) - 0.577 * y;
  const f = Math.min(1, Math.max(0, (d - 1030) / 300));
  return Math.min(0.72, Math.round((0.02 + f * f * 0.7) / 0.08) * 0.08);
}
