// 动态元素：篝火、炊烟、旗帜、水晶脉动光晕、风车叶轮、滚草
// 全部用「多帧网格 + 步进切换」实现；一律用实色块，不做抖动，画面上不会出现点阵。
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

// 风里的浮尘：几小团被风吹着走的沙尘（实色小块，稀疏、低对比），用来交代风向而不是铺满地面
export function dustPuffs(seed = 13, n = 9) {
  const rnd = mulberry32(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const k = new Kit();
    k.f(F_NOLINE);
    const nb = 2 + Math.floor(rnd() * 2);
    for (let j = 0; j < nb; j++) {
      const w = 2 + Math.floor(rnd() * 3), h = 1 + Math.floor(rnd() * 2);
      const lx = Math.round((rnd() - 0.5) * 3), lz = Math.round((rnd() - 0.5) * 3);
      const ly = Math.round(rnd() * 2);
      k.vq(lx, lz, w, ly, h, rnd() < 0.6 ? M.sandLight : M.sandFar, 1, 1, 0.3 + j * 0.06);
    }
    const sy = Math.round(8 + rnd() * 250), y = Math.round(3 + rnd() * 24);
    const S = -264, C = 2 * (sy + y);          // 由屏幕坐标反推地面像素坐标（S 取偶数保证整数）
    out.push({
      kit: k, x0: Math.round((S + C) / 2), z0: Math.round((C - S) / 2), y,
      phase: Math.round(rnd() * 240), speed: 6 + Math.round(rnd() * 6), span: 300,
      bob: rnd() * 6.283,
    });
  }
  return out;
}

// 被风卷起的浮尘团：椭圆块状、抖动边缘、上亮下暗，比“长条”更像团状尘雾
function blob(k, w, h, mTop, mBot, bias) {
  const rx = w / 2, ry = h / 2;
  const n = ((w * 7 + h * 13) % 5) / 5;            // 形状种子
  for (let y = -ry; y <= ry; y += 3) {
    for (let x = -rx; x <= rx; x += 3) {
      const e = (x * x) / (rx * rx) + (y * y) / (ry * ry);
      const puff = 0.72 + 0.5 * ((Math.sin(x * 0.7 + n * 9) + Math.cos(y * 0.9 + n * 5)) * 0.25 + 0.25);
      if (e > puff) continue;
      const edge = e > puff * 0.72;
      const d = edge ? 0.75 : 1;
      k.vq(Math.round(x), 0, 3, Math.round(-y), 3, y < 0 ? mTop : mBot, d, d, bias);
    }
  }
}

export function dustClouds(seed = 91, n = 6) {
  const rnd = mulberry32(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const k = new Kit();
    k.f(F_NOLINE | F_EMIT);
    const big = i < 2;
    const w = big ? 30 + Math.round(rnd() * 22) : 8 + Math.round(rnd() * 14);
    const h = big ? 9 + Math.round(rnd() * 7) : 3 + Math.round(rnd() * 4);
    blob(k, w, h, M.dust, M.dustDark, 0.34 + rnd() * 0.1);
    if (big) blob(k, Math.round(w * 0.55), Math.round(h * 0.6), M.dust, M.dust, 0.40);
    const sy = Math.round(34 + rnd() * 168);
    const y = Math.round(3 + rnd() * 12);
    const S = -300, C = 2 * (sy + y);
    out.push({
      kit: k, x0: Math.round((S + C) / 2), z0: Math.round((C - S) / 2), y,
      phase: Math.round(rnd() * 520), speed: 9 + Math.round(rnd() * 7), span: 640,
    });
  }
  return out;
}

// 近景风沙：贴地掠过的半透沙幕 + 被风抽着跑的沙粒（屏幕上偏下三分之一，离相机最近）
export function dustDevils(seed = 57) {
  const rnd = mulberry32(seed);
  const out = [];
  for (let i = 0; i < 6; i++) {
    const k = new Kit();
    k.f(F_NOLINE | F_EMIT);
    const n = 7 + Math.round(rnd() * 4);
    const hgt = 30 + Math.round(rnd() * 22);
    for (let j = 0; j < n; j++) {
      const u = j / (n - 1);
      const a = u * 3.4 + i;
      const r = (1 - u * 0.55) * (5 + rnd() * 3);
      const px = Math.round(Math.cos(a) * r), py = Math.round(u * hgt);
      const w = 4 + Math.round(rnd() * 4), h = 3 + Math.round(rnd() * 3);
      k.vq(px, 0, w, py, h, rnd() < 0.4 ? M.dustLight : M.dust, 1, 1, 0.5 + rnd() * 0.04);
    }
    const sy = 200 + Math.round(rnd() * 58);
    const C = 2 * (sy + 1);
    out.push({ kit: k, x0: Math.round((-200 + C) / 2), z0: Math.round((C + 200) / 2), y: 1,
      phase: Math.round(rnd() * 800), speed: 16 + Math.round(rnd() * 12), span: 820 });
  }
  return out;
}

export function nearSand(seed = 31) {
  const rnd = mulberry32(seed);
  const flecks = new Kit();
  flecks.f(F_NOLINE | F_EMIT);
  const items = [];
  for (let i = 0; i < 420; i++) {
    const q = rnd();
    const w = q < 0.6 ? 1 : (q < 0.9 ? 2 : 3);
    const h = q < 0.7 ? 1 : 2;
    const c = rnd();
    const m = c < 0.42 ? M.dustLight : (c < 0.72 ? M.dust : M.sandDark);
    const before = flecks.pos.length;
    flecks.vq(0, 0, w, 0, h, m, 1, 1, 0.5 + rnd() * 0.03);
    items.push({ tri: before / 3, sy: 140 + Math.round(rnd() * 130), y: Math.round(rnd() * 34),
      phase: Math.round(rnd() * 900), speed: 90 + Math.round(rnd() * 130), span: 900 });
  }
  return { flecks, items };
}
