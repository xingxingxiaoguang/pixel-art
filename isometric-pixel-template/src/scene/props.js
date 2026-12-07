import { M } from '../theme/palette.js';
import { F_NOLINE } from '../core/kit.js';

export function pier(k, z = 0) {
  // 栈桥先读作连续的甲板，只用端桩、碰垫与跳板改变剪影。
  const x = 21,
    w = 13,
    d = 43,
    y = 7;
  for (const zz of [z + 1, z + 14, z + 28, z + d - 2])
    for (const xx of [x + 1, x + w - 2]) {
      k.cyl(xx, zz, 1.6, -2, 12, 6, M.beam);
      k.cyl(xx, zz, 1.8, 9, 1.4, 6, M.paper);
    }
  k.box(x, z, w, d, y - 2, 2, M.beam);
  for (let n = 0; n < 14; n++)
    k.box(x - 0.5, z + n * 3, w + 1, 2.85, y, 1, n % 4 === 0 ? M.timber : M.sand);
  k.railing(
    [
      [x + w, z + 3, y + 1],
      [x + w, z + 27, y + 1],
    ],
    { h: 5, step: 9, m: M.timber, rails: [0.9], thick: 1 }
  );
  for (let n = 0; n < 3; n++) {
    const xx = x + 3 + (n % 2) * 5,
      zz = z + 31 - Math.floor(n / 2) * 5;
    k.box(xx, zz, 4, 4, y + 1, 4, M.timber);
    k.box(xx + 1, zz - 0.2, 1, 4.4, y + 1, 4.2, M.canvas);
  }
  k.ribbon([x + 2, 8, z], [x + 2, 16, z - 10], 2, M.beam);
  k.ribbon([x + w - 2, 8, z], [x + w - 2, 16, z - 10], 2, M.beam);
  for (let n = 0; n < 6; n++) k.box(x, z - 10 + n * 1.8, w, 2, 14.4 - n * 1.35, 1.5, M.timber);
}

export function cutter(k, x, z) {
  // 截面在船头渐收。浅色舷条在只有几像素时仍能分开船体与水。
  const rows = [
    [-18, 1],
    [-12, 4.1],
    [-3, 5.1],
    [8, 4.8],
    [13, 3.5],
    [17, 0.3],
  ];
  for (let i = 1; i < rows.length; i++) {
    const [a, aw] = rows[i - 1],
      [b, bw] = rows[i];
    k.m(M.timber).quad(
      [x + a, 4, z - aw],
      [x + b, 4, z - bw],
      [x + b, 4, z + bw],
      [x + a, 4, z + aw],
      [x, 0, z]
    );
    for (const side of [-1, 1]) {
      const A = [x + a, 4, z + aw * side],
        B = [x + b, 4, z + bw * side];
      const C = [x + b, 2.8, z + bw * 0.94 * side],
        D = [x + a, 2.8, z + aw * 0.94 * side];
      k.m(M.paper).quad(A, B, C, D, [x, 2, z]);
      k.m(M.navy).quad(
        D,
        C,
        [x + b, 0.25, z + bw * 0.62 * side],
        [x + a, 0.25, z + aw * 0.62 * side],
        [x, 2, z]
      );
    }
  }
  k.cyl(x + 2, z, 0.85, 4, 30, 6, M.beam);
  const tack = [x + 1, 9, z],
    head = [x + 1, 32, z],
    clew = [x - 13, 10, z + 1];
  k.m(M.canvas).tri(tack, head, clew, [x, 10, z - 2]);
  k.m(M.paper).tri([x + 3, 28, z], [x + 13, 7, z], [x + 4, 9, z], [x, 10, z - 2]);
  k.ribbon([x - 14, 9, z + 1], [x + 3, 8, z], 1.3, M.beam);
  // 两条一像素支索自行着色，避免后期轮廓吞掉线芯。
  k.f(F_NOLINE);
  k.ribbon([x + 2, 34, z], [x + 16, 4, z], 1, M.timber);
  k.ribbon([x + 2, 34, z], [x - 16, 4, z], 1, M.timber);
  k.f(0);
  k.box(x - 10, z - 1.8, 6, 3.6, 4, 2, M.oxide);
}

export function dockhand(k, x, z, y, s = 1, compact = false) {
  // 十来像素的人物优先保住帽沿、黄色外套和两只深色靴子。
  const box = (dx, dz, w, d, base, h, mat) =>
    k.box(x + dx * s, z + dz * s, w * s, d * s, y + base * s, h * s, mat);
  box(-1.8, -1, 1.5, 2, 0, 3, M.navy);
  box(0.35, -0.7, 1.5, 2.1, 0, 3, M.navy);
  box(-2.2, -1.3, 4.4, 2.8, 2.9, compact ? 4.7 : 4.2, M.canvas);
  box(-1.2, -0.7, 2.4, 2.3, 7, 2, M.sand);
  box(
    compact ? -2.4 : -1.7,
    -1.2,
    compact ? 4.8 : 3.5,
    compact ? 3.8 : 3,
    8.7,
    compact ? 2.2 : 1.6,
    M.oxide
  );
  if (!compact) {
    box(-2.8, 0, 1.1, 1.8, 3.2, 3, M.canvas);
    box(1.8, 0.5, 1.2, 1.6, 4.7, 2.1, M.canvas);
    box(-2, -1.4, 4, 3.2, 8.5, 0.55, M.beam);
  }
}
