// 动态元素：篝火、炊烟、旗帜、水晶脉动光晕、风车叶轮、滚草
// 全部用「多帧网格 + 步进切换」实现；一律用实色块，不做抖动，画面上不会出现点阵。
import { MathUtils } from 'three';
import { M } from './palette.js';
import { Kit, F_NOLINE, F_EMIT, mulberry32 } from './kit.js';

// 篝火：4 帧火舌，每帧三层实色（外焰 / 内焰 / 焰心）+ 一粒火星
export function fireFrames(x, z) {
  const specs = [
    { dx: 0, a: [6, 9], b: [4, 11], c: [2, 6], spark: [-4, 12] },
    { dx: 1, a: [6, 8], b: [4, 12], c: [2, 5], spark: [3, 13] },
    { dx: 0, a: [6, 10], b: [4, 10], c: [2, 7], spark: [-2, 14] },
    { dx: -1, a: [6, 8], b: [4, 11], c: [2, 5], spark: [4, 12] },
  ];
  return specs.map(sp => {
    const k = new Kit();
    k.f(F_EMIT | F_NOLINE);
    k.vq(x - 3 + sp.dx, z, sp.a[0], 0, sp.a[1], M.fire, 1, 1, 0.2);
    k.vq(x - 2 + sp.dx, z, sp.b[0], 0, sp.b[1], M.fire, 1, 1, 0.35);
    k.vq(x - 1 + sp.dx, z, sp.c[0], 0, sp.c[1], M.fireCore, 1, 1, 0.5);
    k.vq(x + sp.spark[0], z, 1, sp.spark[1], 1, M.fire, 1, 1, 0.5);
    return k;
  });
}

// 炊烟：n 帧，烟团逐帧上飘并顺风偏移；每个烟团是「十字叠块」拼出的圆团，两种实色交替
export function smokeFrames(x, y, z, n = 4, m = M.canvasDark, m2 = M.canvas) {
  const frames = [];
  for (let f = 0; f < n; f++) {
    const k = new Kit();
    k.f(F_NOLINE);
    for (let i = 0; i < 6; i++) {
      const t = (i + f / n) / 4;
      const px = Math.round(x + t * 16), pz = Math.round(z - t * 16), py = Math.round(y + t * 18);
      const w = Math.round(3 + t * 3), h = Math.round(3 + t * 1.5);
      const mm = (i + f) % 2 ? m2 : m;
      const b = 0.2 + i * 0.05;
      k.vq(px, pz, w, py + Math.floor(h * 0.25), Math.max(1, Math.round(h * 0.5)), mm, 1, 1, b);
      k.vq(px + Math.floor(w * 0.25), pz, Math.max(1, w - Math.floor(w * 0.5)), py, h, mm, 1, 1, b + 0.02);
    }
    frames.push(k);
  }
  return frames;
}

// 旗帜：4 帧波动（沿风向 = 屏幕向右）
export function flagFrames(x, y, z, len, h, m, m2) {
  const waves = [[0, 1, 0, -1], [0, 0, 1, 0], [0, -1, 0, 1], [0, 0, -1, 0]];
  return waves.map(w => {
    const k = new Kit();
    const n = 3, d = len / n;
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push([x + i * d, y + w[i] * 0.8, z - i * d]);
    for (let i = 0; i < n; i++) k.ribbon(pts[i], pts[i + 1], h, i === n - 1 && m2 ? m2 : m);
    return k;
  });
}

// 水晶脉动光晕：2 帧（半径不同，内外两圈实色）
export function glowFrames(x, z, r0, r1, m, m2) {
  return [0, 1].map(i => {
    const k = new Kit();
    k.f(F_EMIT | F_NOLINE).glow(x, z, i ? r1 : r0, 0, m, m2);
    return k;
  });
}

// 风车叶轮：建在「屏幕右 / 上 / 朝向相机」的局部系里（等比像素），由 world.js 每帧设置旋转矩阵
export function buildWheel() {
  const k = new Kit().setScale(1, 1, 1);
  const ref = [0, 0, -10];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const d = [Math.cos(a), Math.sin(a), 0], p = [-Math.sin(a), Math.cos(a), 0];
    const P = (r, o) => [d[0] * r + p[0] * o, d[1] * r + p[1] * o, 0];
    k.m(M.sheet).quad(P(3, -1), P(15, -1), P(15, 1), P(3, 1), ref);
    k.m(i % 2 ? M.rust : M.canvas).quad(P(8, 1), P(15, 1), P(15, 4.5), P(8, 3.5), ref);
  }
  k.octa(0, 0, 0.8, 2.8, 2.8, 1.4, M.iron);
  return k;
}

export function buildTumbleweed() {
  const k = new Kit();
  k.rock(0, 2, 0, 2.6, 2.3, 2.6, M.bush, 9, false);
  k.f(F_NOLINE);
  k.ribbon([-2.5, 2, 0], [2.5, 2, 0], 1, M.woodDark);
  k.ribbon([0, 0, -2.5], [0, 4, 2.5], 1, M.woodDark);
  k.f(0);
  return k;
}

export function nearSand(seed = 31) {
  const rnd = mulberry32(seed);
  const densityRoll = mulberry32(seed + 1);
  const flecks = new Kit().f(F_NOLINE | F_EMIT);
  const grains = [];
  const span = 900;
  // 沙粒只分布在前景和村内，远处的崖壁由雾层表现。
  const grainsPerBand = 420;
  for (let i = 0; i < 2 * grainsPerBand; i++) {
    const laneStart = 140 - 130 * Math.floor(i / grainsPerBand);
    const q = rnd();
    const c = rnd();
    const color = c < 0.42 ? M.dustLight : (c < 0.72 ? M.dust : M.sandDark);
    const bias = 0.5 + rnd() * 0.03;
    const lane = laneStart + Math.round(rnd() * 130) + Math.round(rnd() * 34);
    const phase = Math.round(rnd() * span);
    const baseSpeed = 90 + Math.round(rnd() * 130);
    // 从营地向水井逐渐抽稀，两侧平滑衔接。只在生成时抽样，以免沙粒在运动中闪烁。
    const mid = MathUtils.smoothstep(lane, 42, 90) * (1 - MathUtils.smoothstep(lane, 155, 209));
    const coverage = MathUtils.smoothstep(lane, 80, 98);
    if (densityRoll() < 1 - coverage * (1 - 0.26 * mid)) continue;
    const size = q * (1 - 0.18 * mid);
    const width = size < 0.6 ? 1 : (size < 0.9 ? 2 : 3);
    const height = size < 0.7 ? 1 : 2;
    // lane 越大越靠近镜头。近端沿用原速，远端平滑降至约五分之一。
    const speed = baseSpeed * MathUtils.lerp(0.22, 1, MathUtils.smoothstep(lane, 30, 250));
    grains.push({ firstVertex: flecks.pos.length / 3, phase, speed });
    flecks.vq(lane, lane, width, 0, height, color, 1, 1, bias);
  }
  return { flecks, grains, span };
}

export function buildDryLeaf() {
  const k = new Kit().setScale(1, 1, 1).f(F_NOLINE);
  const stem = [-2.6, -0.7, 0], tip = [4.5, 1.1, 0.5], vein = [0.8, 0.3, 1.0];
  const front = [0, 0, -8];
  k.m(M.bush).quad(stem, [-1.0, 1.7, 0.2], [1.8, 1.9, 0.0], vein, front);
  k.tri(vein, [1.8, 1.9, 0.0], tip, front);
  k.m(M.wood).quad(stem, vein, tip, [0.5, -1.7, 0], front);
  k.m(M.woodDark).quad([-4.7, -1.9, 0], [-4.4, -2.5, 0], [-2.1, -0.8, 0], stem, front);
  return k;
}

export function buildPlasticBag() {
  const k = new Kit().setScale(1.15, 1.15, 1).f(F_NOLINE);
  const front = [0, 0, -12];
  const rimL = [-3.8, 1.5, 0], rimR = [3.5, 2, 0], fold = [-0.6, -1.2, 1.4];
  const baseL = [-3, -3.2, 0.4], baseR = [2.5, -3.6, 0.4];
  k.m(M.sheet).tri(rimL, fold, rimR, front);
  k.m(M.canvasDark).quad(rimL, [-4.4, -1.8, 0], baseL, fold, front);
  k.m(M.sheetDark).tri(baseL, baseR, fold, front);
  k.m(M.sheet).quad(fold, baseR, [4.2, -0.8, 0.1], rimR, front);
  // 一边提手被风拉开，中央的孔在原生分辨率下也能透出背景。
  k.m(M.sheetDark).quad([-3.6, 1.5, 0], [-2.2, 1.5, 0], [-1.6, 5.5, 0], [-2.7, 6.4, 0], front);
  k.m(M.bone).quad([-2.7, 6.4, 0], [-1.6, 5.5, 0], [1.6, 5.2, 0], [2.3, 6.4, 0], front);
  k.m(M.sheet).quad([1.6, 5.2, 0], [1.9, 1.8, 0], [3.4, 2.0, 0], [2.3, 6.4, 0], front);
  return k;
}
