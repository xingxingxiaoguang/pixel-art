// 摆件：轨道 / 矿车 / 栈桥 / 围栏 / 灯柱 / 木箱桶 / 矿石堆 / 路牌 / 松树 / 矿工 / 马车 / 水井 / 柴堆 …
import { M } from './palette.js';
import { L } from './layout.js';
import { F_NOLINE, F_EMIT, mulberry32 } from './kit.js';

// ── 轨道 ──
// 沿 z 的平轨：枕木每 3 px，两根钢轨
export function trackZ(k, x, z0, z1, y) {
  k.group(kk => {
    for (let z = z0 + 1; z < z1 - 0.5; z += 3) kk.m(M.woodDark).box(x - 2.5, z, 5, 1, y, 0.5);
    kk.m(M.iron).box(x - 2.35, z0, 0.7, z1 - z0, y + 0.5, 0.6);
    kk.m(M.iron).box(x + 1.65, z0, 0.7, z1 - z0, y + 0.5, 0.6);
  });
}
export function trackX(k, z, x0, x1, y) {
  k.group(kk => {
    for (let x = x0 + 1; x < x1 - 0.5; x += 3) kk.m(M.woodDark).box(x, z - 2.5, 1, 5, y, 0.5);
    kk.m(M.iron).box(x0, z - 2.35, x1 - x0, 0.7, y + 0.5, 0.6);
    kk.m(M.iron).box(x0, z + 1.65, x1 - x0, 0.7, y + 0.5, 0.6);
  });
}

// 栈桥支架：两根柱 + 横梁 + 交叉撑
function bent(k, x, z, yTop, w = 6) {
  const h = yTop - 1;
  k.m(M.woodDark).box(x - w / 2, z - 0.5, 1, 1, 0, h);
  k.m(M.woodDark).box(x + w / 2 - 1, z - 0.5, 1, 1, 0, h);
  k.m(M.woodDark).box(x - w / 2 - 0.6, z - 0.5, w + 1.2, 1, h, 1);
  k.m(M.wood).box(x - w / 2, z - 0.3, w, 0.6, h * 0.5, 0.7);
  k.f(F_NOLINE).m(M.wood).ribbon([x - w / 2 + 0.5, 0.5, z], [x + w / 2 - 0.5, h - 0.2, z], 0.6, M.wood).ribbon([x + w / 2 - 0.5, 0.5, z], [x - w / 2 + 0.5, h - 0.2, z], 0.6, M.wood);
  k.f(0).d(1);
}

// 斜坡 + 栈桥（洞口轨道下山的那段）
export function buildIncline(k) {
  const T = L.track, x = T.x;
  k.group(kk => {
    // 斜坡桥面
    const y0 = T.yTop, y1 = T.yBot, z0 = T.inclineZ0, z1 = T.inclineZ1;
    kk.m(M.plankDark).quad([x - 3, y0, z0], [x + 3, y0, z0], [x + 3, y1, z1], [x - 3, y1, z1], [x, y0 - 6, (z0 + z1) / 2]);
    // 纵梁
    for (const sx of [-1, 1]) kk.m(M.woodDark).strut([x + sx * 3.3, y0 - 0.8, z0], [x + sx * 3.3, y1 - 0.8, z1], 1, M.woodDark);
    // 枕木
    for (let z = z0 + 1; z < z1; z += 3) kk.m(M.woodDark).box(x - 2.5, z, 5, 1, L.inclineY(z), 0.5);
    // 钢轨
    for (const sx of [-1, 1]) kk.m(M.iron).strut([x + sx * 2, y0 + 0.8, z0], [x + sx * 2, y1 + 0.8, z1], 0.7, M.iron);
    // 护栏（两侧）
    for (const sx of [-1, 1]) {
      for (let z = z0 + 2; z <= z1; z += 7) kk.m(M.wood).box(x + sx * 3.3 - 0.4, z - 0.4, 0.8, 0.8, L.inclineY(z), 3);
      kk.m(M.wood).strut([x + sx * 3.3, y0 + 3, z0], [x + sx * 3.3, y1 + 3, z1], 0.6, M.wood);
    }
    // 支架
    for (const z of [-6, 4, 14]) {
      const yt = L.inclineY(z) - 1.2;
      bent(kk, x, z, yt + 1);
    }
    // 平栈桥
    const y = y1;
    kk.m(M.plankDark).quad([x - 3, y, z1], [x + 3, y, z1], [x + 3, y, 61], [x - 3, y, 61], [x, y - 6, (z1 + 61) / 2]);
    for (const sx of [-1, 1]) kk.m(M.woodDark).box(x + sx * 3.3 - 0.5, z1, 1, 61 - z1, y - 1.3, 1.3);
    for (let z = z1 + 1; z < 61; z += 3) kk.m(M.woodDark).box(x - 2.5, z, 5, 1, y, 0.5);
    kk.m(M.iron).box(x - 2.35, z1, 0.7, 61 - z1, y + 0.5, 0.6);
    kk.m(M.iron).box(x + 1.65, z1, 0.7, 61 - z1, y + 0.5, 0.6);
    for (const sx of [-1, 1]) {
      for (let z = z1 + 2; z < 58; z += 7) kk.m(M.wood).box(x + sx * 3.3 - 0.4, z - 0.4, 0.8, 0.8, y, 3);
      kk.m(M.wood).box(x + sx * 3.3 - 0.3, z1, 0.6, 58 - z1, y + 2.7, 0.6);
    }
    for (const z of [29, 39, 49]) bent(kk, x, z, y);
    // 纵向交叉撑
    for (const sx of [-1, 1]) for (const [a, b] of [[29, 39], [39, 49]]) {
      kk.f(F_NOLINE).m(M.wood).ribbon([x + sx * 2.5, 0.5, a], [x + sx * 2.5, y - 1.5, b], 0.6, M.wood).ribbon([x + sx * 2.5, y - 1.5, a], [x + sx * 2.5, 0.5, b], 0.6, M.wood);
    }
    kk.f(0).d(1);
  });
}

// ── 矿车 ──
export function oreCart(k, x, z, y = 0, axis = 'z', loaded = true, seed = 1, m = M.rust) {
  const rnd = mulberry32(seed);
  k.group(kk => {
    const Lg = 6, W = 5, H = 3.5;
    const bw = axis === 'z' ? W : Lg, bd = axis === 'z' ? Lg : W;
    const bx = x - bw / 2, bz = z - bd / 2;
    kk.m(m).box(bx + 0.3, bz + 0.3, bw - 0.6, bd - 0.6, y + 1.3, H - 0.3);
    kk.m(M.rustDark).box(bx, bz, bw, bd, y + 1.3 + H - 0.6, 0.6);
    kk.m(M.rustB).box(bx + 0.3, bz + bd - 0.3, bw - 0.6, 0.3, y + 1.3, H - 0.6);
    kk.m(M.ironDark).box(bx + 0.5, bz + 0.5, bw - 1, bd - 1, y + 0.9, 0.5);
    const wx = bw / 2 - 1, wz = bd / 2 - 1;
    if (axis === 'z') for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kk.m(M.ironDark).cylX(x + sx * wx - 0.5, x + sx * wx + 0.5, y + 1, z + sz * wz, 1, 8, M.ironDark);
    else for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kk.m(M.ironDark).cylZ(z + sz * wz - 0.5, z + sz * wz + 0.5, x + sx * wx, y + 1, 1, 8, M.ironDark);
    if (axis === 'z') { kk.m(M.ironDark).box(x - 0.5, z - Lg / 2 - 0.8, 1, 1.2, y + 1.4, 0.6); kk.m(M.ironDark).box(x - 0.5, z + Lg / 2 - 0.4, 1, 1.2, y + 1.4, 0.6); }
    else { kk.m(M.ironDark).box(x - Lg / 2 - 0.8, z - 0.5, 1.2, 1, y + 1.4, 0.6); kk.m(M.ironDark).box(x + Lg / 2 - 0.4, z - 0.5, 1.2, 1, y + 1.4, 0.6); }
    if (loaded) {
      const n = 5 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        const ox = bx + 1.2 + rnd() * (bw - 2.4), oz = bz + 1.2 + rnd() * (bd - 2.4), r = 0.8 + rnd() * 0.7;
        kk.m(rnd() < 0.3 ? M.gold : M.ore).rock(ox, y + 1.3 + H - 0.9, oz, r, r * 0.8, r, undefined, i * 13 + seed, false);
      }
    }
  });
}

// ── 围栏 ──
export function fence(k, x0, z0, x1, z1, h = 3.5, skip = null) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 6));
  k.group(kk => {
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      if (skip && skip(x, z)) continue;
      kk.m(M.woodDark).box(x - 0.45, z - 0.45, 0.9, 0.9, 0, h);
    }
    const segs = skip ? [[x0, z0, x1, z1]] : [[x0, z0, x1, z1]];
    for (const [a, b, c, d] of segs) {
      for (const y of [h * 0.4, h * 0.8]) {
        const along = Math.abs(c - a) > Math.abs(d - b) ? 'x' : 'z';
        if (along === 'x') kk.m(M.wood).box(a, b - 0.25, c - a, 0.5, y, 0.5);
        else kk.m(M.wood).box(a - 0.25, b, 0.5, d - b, y, 0.5);
      }
    }
  });
}

// ── 灯柱（带地面光晕，光晕进 deco）──
export function lanternPost(k, deco, x, z, y = 0) {
  k.group(kk => {
    kk.m(M.stoneDark).box(x - 0.8, z - 0.8, 1.6, 1.6, y, 0.6);
    kk.m(M.woodDark).box(x - 0.5, z - 0.5, 1, 1, y + 0.6, 8.5);
    kk.m(M.woodDark).box(x - 0.4, z - 0.4, 3.2, 0.8, y + 8.8, 0.7);
    kk.m(M.ironDark).box(x + 1.9, z - 0.9, 1.8, 1.8, y + 7.2, 0.5);
    kk.f(F_EMIT | F_NOLINE).m(M.lamp).box(x + 2.1, z - 0.7, 1.4, 1.4, y + 5.6, 1.6);
    kk.f(0).d(1);
    kk.m(M.ironDark).box(x + 1.9, z - 0.9, 1.8, 1.8, y + 5.2, 0.4);
  });
  if (deco) deco.f(F_EMIT | F_NOLINE).d(0.22).glow(x + 2.8, z + 0.6, 5.5, y, M.lamp, M.glow, 0.35, 12, 0.1);
}

// ── 木箱 / 木桶 / 麻袋 ──
export function crate(k, x, z, y = 0, s = 4, m = M.plank) {
  k.group(kk => {
    kk.m(m).box(x, z, s, s, y, s);
    kk.m(M.woodDark).box(x - 0.1, z + s - 0.5, s + 0.2, 0.5, y, 0.5);
    kk.m(M.woodDark).box(x - 0.1, z + s - 0.5, s + 0.2, 0.5, y + s - 0.5, 0.5);
    kk.m(M.woodDark).box(x - 0.1, z + s - 0.5, 0.5, 0.5, y, s);
    kk.m(M.woodDark).box(x + s - 0.5, z - 0.1, 0.5, s + 0.2, y, 0.5);
    kk.m(M.woodDark).box(x + s - 0.5, z - 0.1, 0.5, s + 0.2, y + s - 0.5, 0.5);
    kk.m(M.woodDark).box(x + s - 0.5, z + s - 0.5, 0.5, 0.5, y, s);
    kk.f(F_NOLINE).m(M.woodDark).wallZ(z + s, x + 0.4, x + s - 0.4, y + 0.4, y + s - 0.4, M.woodDark, 1, 0.06);
    kk.f(0).d(1);
  });
}
export function barrel(k, x, z, y = 0, m = M.plankB, h = 3.5) {
  k.group(kk => {
    kk.m(m).cyl(x, z, 1.3, y, h, 8, m, 1.1);
    kk.m(M.ironDark).cyl(x, z, 1.35, y + h * 0.25, 0.35, 8, M.ironDark);
    kk.m(M.ironDark).cyl(x, z, 1.35, y + h * 0.7, 0.35, 8, M.ironDark);
    kk.m(M.woodPale).cyl(x, z, 1.1, y + h, 0.15, 8, M.woodPale);
  });
}
export function sack(k, x, z, y = 0) {
  k.group(kk => { kk.m(M.canvas).tbox(x, z, 3, 2.4, y, 2.6, 0.6, 0.5, M.canvas); });
}
// 油桶
export function drum(k, x, z, m = M.tarp, h = 5) {
  k.group(kk => {
    kk.m(m).cyl(x, z, 1.3, 0, h, 8, m);
    kk.m(M.ironDark).cyl(x, z, 1.35, h * 0.3, 0.4, 8, M.ironDark);
    kk.m(M.ironDark).cyl(x, z, 1.35, h * 0.7, 0.4, 8, M.ironDark);
    kk.m(M.ironDark).cyl(x, z, 1.3, h, 0.2, 8, M.ironDark);
  });
}

// ── 矿石堆 / 煤堆 ──
export function orePile(k, cx, cz, r, seed, oreM = M.ore) {
  const rnd = mulberry32(seed);
  k.group(kk => {
    kk.m(oreM).rock(cx, 0, cz, r, r * 0.8, r * 0.85, undefined, seed, true);
    kk.m(M.rock).rock(cx + r * 0.3, r * 0.35, cz - r * 0.2, r * 0.55, r * 0.4, r * 0.5, undefined, seed + 1, false);
    const n = Math.round(r * 1.6);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = r * (0.5 + rnd() * 0.6), rr = 0.9 + rnd() * 1.3;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * 0.8;
      kk.m(rnd() < 0.55 ? oreM : M.rock).rock(x, 0, z, rr, rr * 0.75, rr, undefined, seed + i * 3, true);
    }
    for (let i = 0; i < 5; i++) {
      const a = rnd() * Math.PI * 2, d = rnd() * r * 0.7;
      kk.m(M.gold).octa(cx + Math.cos(a) * d, r * 0.4 + rnd() * r * 0.2, cz + Math.sin(a) * d * 0.8, 0.5, 0.5, 0.5, M.gold);
    }
  });
}

// ── 路牌 ──
export function sign(k, x, z, y, boards) {
  // boards: [{rows, dy, dir:'x'|'z'}]
  k.group(kk => {
    kk.m(M.woodDark).box(x - 0.4, z - 0.4, 0.8, 0.8, y, 6.5);
    for (const b of boards) {
      const w = b.rows[0].length * 0.9 + 1.2, h = b.rows.length * 0.9 + 1;
      if ((b.dir ?? 'z') === 'z') {
        kk.m(M.woodPale).box(x - w / 2, z + 0.4, w, 0.4, y + b.dy, h);
        kk.f(F_EMIT | F_NOLINE).sprite(x, z + 0.9, y + b.dy + 0.5, b.rows, { '#': M.dark }, { dx: 0 });
      } else {
        kk.m(M.woodPale).box(x + 0.4, z - w / 2, 0.4, w, y + b.dy, h);
      }
    }
    kk.f(0).d(1);
  });
}

// ── 松树 ──
export function pine(k, x, z, y = 0, h = 20, seed = 1) {
  const rnd = mulberry32(seed);
  const r = rnd();
  const m = r < 0.45 ? M.pine : r < 0.75 ? M.pineLight : M.pineDark;
  const m2 = r < 0.5 ? M.pineLight : M.pine;
  k.group(kk => {
    kk.m(M.trunk).box(x - 0.5, z - 0.5, 1, 1, y, h * 0.32);
    kk.m(m).cyl(x, z, h * 0.22, y + h * 0.18, h * 0.4, 6, m, 0.35);
    kk.m(m2).cyl(x, z, h * 0.165, y + h * 0.45, h * 0.38, 6, m2, 0.3);
    kk.m(m).cyl(x, z, h * 0.11, y + h * 0.7, h * 0.3, 6, m, 0.25);
  });
}

// ── 矿工（约 10 px 高）──
export function worker(k, x, z, o = {}) {
  const coat = o.coat ?? M.overall;
  k.group(kk => {
    kk.m(M.boots).box(x - 1.5, z - 0.8 + (o.walk ? 0.6 : 0), 1, 1.2, 0, 3.5);
    kk.m(M.boots).box(x + 0.5, z - 0.8 - (o.walk ? 0.6 : 0), 1, 1.2, 0, 3.5);
    kk.m(coat).box(x - 1.5, z - 1, 3, 2, 3.5, 4.5);
    kk.m(o.shirt ? M.shirt : coat).box(x - 1.5, z - 1, 3, 2, 6.5, 1.5);
    kk.m(coat).box(x - 2.3, z - 0.8, 0.8, 1.4, 3.5, 4);
    kk.m(coat).box(x + 1.5, z - 0.8, 0.8, 1.4, 3.5, 4);
    kk.m(M.skin).box(x - 1, z - 0.8, 2, 1.6, 8, 2);
    if (o.helmet !== false) {
      kk.m(M.helmet).box(x - 1.2, z - 1, 2.4, 2, 9.6, 1);
      kk.m(M.helmet).box(x - 1.5, z - 1.2, 3, 2.4, 9.4, 0.3);
    } else kk.m(M.coat).box(x - 1.1, z - 0.9, 2.2, 1.8, 9.8, 0.8);
    if (o.pick) {
      kk.m(M.wood).strut([x + 2.2, 3.5, z], [x + 0.3, 11.5, z + 0.4], 0.5, M.wood);
      kk.m(M.iron).box(x - 1, z + 0.1, 2.8, 0.5, 11.3, 0.6);
    }
    if (o.lantern) {
      kk.m(M.ironDark).box(x + 2.4, z - 0.3, 0.5, 0.5, 3, 0.4);
      kk.f(F_EMIT | F_NOLINE).m(M.lamp).box(x + 2.1, z - 0.6, 1.1, 1.1, 1.6, 1.4);
      kk.f(0).d(1);
    }
  });
}

// ── 马车（无马，装着木箱）──
export function wagon(k, x, z, axis = 'x') {
  const Lg = 10, W = 5;
  const bw = axis === 'x' ? Lg : W, bd = axis === 'x' ? W : Lg;
  const bx = x - bw / 2, bz = z - bd / 2;
  k.group(kk => {
    kk.m(M.wood).box(bx, bz, bw, bd, 2.6, 0.8);
    kk.m(M.plankDark).box(bx, bz, bw, 0.5, 3.4, 1.6);
    kk.m(M.plankDark).box(bx, bz + bd - 0.5, bw, 0.5, 3.4, 1.6);
    kk.m(M.plankDark).box(bx, bz, 0.5, bd, 3.4, 1.6);
    kk.m(M.plankDark).box(bx + bw - 0.5, bz, 0.5, bd, 3.4, 1.6);
    const wx = bw / 2 - 1.5, wz = bd / 2 - 0.2;
    if (axis === 'x') for (const [sx, sz] of [[-1, 1], [1, 1]]) kk.m(M.woodDark).cylZ(z + sz * wz - 0.5, z + sz * wz + 0.5, x + sx * wx, 2.2, 2.2, 10, M.woodDark);
    else for (const [sx, sz] of [[1, -1], [1, 1]]) kk.m(M.woodDark).cylX(x + sx * wx - 0.5, x + sx * wx + 0.5, 2.2, z + sz * wz, 2.2, 10, M.woodDark);
    if (axis === 'x') { kk.m(M.wood).strut([bx - 0.2, 2.8, z - 1], [bx - 6, 1.2, z - 1.6], 0.7, M.wood); kk.m(M.wood).strut([bx - 0.2, 2.8, z + 1], [bx - 6, 1.2, z + 1.6], 0.7, M.wood); }
    else { kk.m(M.wood).strut([x - 1, 2.8, bz - 0.2], [x - 1.6, 1.2, bz - 6], 0.7, M.wood); kk.m(M.wood).strut([x + 1, 2.8, bz - 0.2], [x + 1.6, 1.2, bz - 6], 0.7, M.wood); }
    crate(kk, bx + 1, bz + 1, 3.4, 3);
    crate(kk, bx + 4.5, bz + 1.2, 3.4, 2.5);
    sack(kk, bx + 6.5, bz + 0.8, 3.4);
  });
}

// ── 水井 ──
export function well(k, x, z) {
  k.group(kk => {
    kk.m(M.stone).cyl(x, z, 2.6, 0, 2.2, 10, M.stone);
    kk.m(M.stoneDark).cyl(x, z, 2.7, 2.0, 0.4, 10, M.stoneDark);
    kk.f(F_NOLINE).m(M.dark).flat(x - 1.8, z - 1.8, 3.6, 3.6, 2.2, M.dark, 0.02);
    kk.f(0).d(1);
    kk.m(M.woodDark).box(x - 2.4, z - 0.4, 0.8, 0.8, 2.2, 6);
    kk.m(M.woodDark).box(x + 1.6, z - 0.4, 0.8, 0.8, 2.2, 6);
    kk.m(M.wood).cylX(x - 2.6, x + 2.6, 7, z, 0.6, 6, M.wood);
    kk.gable(x - 3.2, z - 2.2, 6.4, 4.4, 8.2, 2, 'x', M.tin, M.tinB, M.woodDark);
    kk.f(F_NOLINE).m(M.ironDark).ribbon([x, 6.4, z], [x, 3.6, z], 0.3, M.ironDark);
    kk.m(M.woodDark).cyl(x, z, 0.9, 2.8, 1.4, 6, M.woodDark);
  });
}

// ── 柴堆 / 树桩 / 长凳 / 手推车 / 工具 ──
export function woodpile(k, x, z, n = 5) {
  k.group(kk => {
    for (let i = 0; i < n; i++) kk.m(i % 2 ? M.trunk : M.wood).cylX(x, x + 5, 0.9, z + i * 1.8, 0.9, 6, i % 2 ? M.trunk : M.wood);
    for (let i = 0; i < n - 1; i++) kk.m(i % 2 ? M.wood : M.trunk).cylX(x + 0.2, x + 4.8, 2.5, z + 0.9 + i * 1.8, 0.9, 6, i % 2 ? M.wood : M.trunk);
    for (let i = 0; i < n - 2; i++) kk.m(M.trunk).cylX(x + 0.5, x + 4.5, 4.1, z + 1.8 + i * 1.8, 0.9, 6, M.trunk);
  });
}
export function stump(k, x, z, y = 0) {
  k.group(kk => {
    kk.m(M.trunk).cyl(x, z, 1.3, y, 1.4, 6, M.trunk);
    kk.m(M.wood).flat(x - 1, z - 1, 2, 2, y + 1.4, M.wood, 0.02);
    kk.f(F_NOLINE).m(M.woodDark).flat(x - 0.3, z - 0.3, 0.6, 0.6, y + 1.45, M.woodDark, 0.03);
  });
}
// 灌木：几个小球挤在一起 + 几点亮叶
export function shrub(k, x, z, y = 0, seed = 1) {
  const rnd = mulberry32(seed * 31 + 7);
  k.group(kk => {
    const n = 2 + Math.floor(rnd() * 2);
    for (let i = 0; i < n; i++) {
      const r = 1.5 + rnd() * 1.3, ox = (rnd() - 0.5) * 3, oz = (rnd() - 0.5) * 2.5;
      kk.m(rnd() < 0.5 ? M.pineDark : M.pine).rock(x + ox, y + 0.2, z + oz, r, r * 0.75, r, undefined, seed * 10 + i, true);
    }
    kk.f(F_NOLINE);
    for (let i = 0; i < 3; i++) kk.m(M.pineLight).flat(x + (rnd() - 0.5) * 3, z + (rnd() - 0.5) * 2, 1, 1, y + 1.4 + rnd() * 1.2, M.pineLight, 0.05);
  });
}
// 锯木架：两组交叉腿 + 横放的原木
export function sawbuck(k, x, z, axis = 'x') {
  k.group(kk => {
    const dx = axis === 'x' ? 1 : 0, dz = axis === 'x' ? 0 : 1;
    for (const s of [-2, 2]) {
      kk.m(M.wood).strut([x + s * dx - 1.2 * dz, 0, z + s * dz - 1.2 * dx], [x + s * dx + 1.2 * dz, 3.2, z + s * dz + 1.2 * dx], 0.6, M.wood);
      kk.m(M.wood).strut([x + s * dx + 1.2 * dz, 0, z + s * dz + 1.2 * dx], [x + s * dx - 1.2 * dz, 3.2, z + s * dz - 1.2 * dx], 0.6, M.wood);
    }
    if (axis === 'x') kk.m(M.log).cylX(x - 5, x + 5, 3.7, z, 1.3, 8, M.log);
    else kk.m(M.log).cylZ(z - 5, z + 5, x, 3.7, 1.3, 8, M.log);
  });
}
// 木料堆：垫木 + 几层木板（交错错位）
export function lumberStack(k, x, z, n = 3) {
  k.group(kk => {
    kk.m(M.woodDark).box(x + 1, z, 0.7, 2.6, 0, 0.6); kk.m(M.woodDark).box(x + 7.3, z, 0.7, 2.6, 0, 0.6);
    for (let l = 0; l < n; l++) {
      const off = (l % 2) * 0.5;
      kk.m(l % 2 ? M.plankB : M.plank).box(x + off, z + 0.2 + off * 0.3, 9, 2.2, 0.6 + l * 1.0, 0.85);
    }
  });
}
// 水槽
export function trough(k, x, z, axis = 'x') {
  k.group(kk => {
    const w = axis === 'x' ? 8 : 2.6, d = axis === 'x' ? 2.6 : 8;
    kk.m(M.woodDark).box(x + 0.3, z + 0.3, 0.7, 0.7, 0, 0.8); kk.m(M.woodDark).box(x + w - 1, z + d - 1, 0.7, 0.7, 0, 0.8);
    kk.m(M.plankB).box(x, z, w, d, 0.8, 2.2);
    kk.f(F_EMIT | F_NOLINE).m(M.water).flat(x + 0.5, z + 0.5, w - 1, d - 1, 2.6, M.water, 0.05);
    kk.f(0).d(1);
  });
}
// 菜地：翻过的土 + 垄 + 幼苗 + 矮篱笆
export function garden(k, x, z, w = 18, d = 11) {
  k.group(kk => {
    kk.m(M.dirt).flat(x, z, w, d, 0.03, M.dirt);
    for (let r = 1; r < d - 1; r += 2.4) {
      kk.m(M.earth).flat(x + 1, z + r, w - 2, 1.2, 0.08, M.earth);
      kk.f(F_NOLINE);
      for (let c = 2; c < w - 1; c += 3) if ((r * 3 + c) % 2) kk.m(M.pineLight).flat(x + c, z + r + 0.3, 0.9, 0.6, 0.12, M.pineLight, 0.02);
      kk.f(0);
    }
    fence(kk, x - 1.5, z - 1.5, x + w + 1.5, z - 1.5, 2.2);
    fence(kk, x - 1.5, z + d + 1.5, x + w + 1.5, z + d + 1.5, 2.2);
    fence(kk, x - 1.5, z - 1.5, x - 1.5, z + d + 1.5, 2.2);
    fence(kk, x + w + 1.5, z - 1.5, x + w + 1.5, z + d + 1.5, 2.2);
  });
}
export function bench(k, x, z, axis = 'x') {
  k.group(kk => {
    if (axis === 'x') {
      kk.m(M.woodDark).box(x, z, 0.6, 1.4, 0, 1.8); kk.m(M.woodDark).box(x + 4.4, z, 0.6, 1.4, 0, 1.8);
      kk.m(M.wood).box(x - 0.2, z - 0.1, 5.4, 1.6, 1.8, 0.5);
    } else {
      kk.m(M.woodDark).box(x, z, 1.4, 0.6, 0, 1.8); kk.m(M.woodDark).box(x, z + 4.4, 1.4, 0.6, 0, 1.8);
      kk.m(M.wood).box(x - 0.1, z - 0.2, 1.6, 5.4, 1.8, 0.5);
    }
  });
}
export function wheelbarrow(k, x, z, axis = 'z') {
  k.group(kk => {
    kk.m(M.wood).tbox(x - 1.5, z - 2, 3, 4, 1.6, 1.8, 0.4, 0.5, M.wood);
    if (axis === 'z') { kk.m(M.ironDark).cylX(x - 0.4, x + 0.4, 1, z - 2.6, 1, 8, M.ironDark); kk.m(M.wood).strut([x - 1.3, 1.6, z + 1.5], [x - 1.6, 2.6, z + 4.5], 0.5, M.wood); kk.m(M.wood).strut([x + 1.3, 1.6, z + 1.5], [x + 1.6, 2.6, z + 4.5], 0.5, M.wood); }
    else { kk.m(M.ironDark).cylZ(z - 0.4, z + 0.4, x - 2.6, 1, 1, 8, M.ironDark); kk.m(M.wood).strut([x + 1.5, 1.6, z - 1.3], [x + 4.5, 2.6, z - 1.6], 0.5, M.wood); kk.m(M.wood).strut([x + 1.5, 1.6, z + 1.3], [x + 4.5, 2.6, z + 1.6], 0.5, M.wood); }
    kk.m(M.rockB).rock(x, 2.6, z, 1, 0.8, 1.2, undefined, 3, false);
  });
}
export function pickaxe(k, x, z, lean = 0) {
  k.m(M.wood).strut([x, 0, z], [x + lean, 7, z + 0.4], 0.45, M.wood);
  k.m(M.iron).box(x + lean - 1.4, z + 0.2, 3, 0.45, 6.9, 0.5);
}

// ── 总装 ──
export function buildProps(k, deco) {
  const rnd = mulberry32(777);
  const A = { carts: [] };
  const T = L.track, B = L.bench;
  // 轨道
  trackZ(k, T.x, T.yardZ0, T.yardZ1, B.y);
  buildIncline(k);
  trackX(k, T.siding.z, T.siding.x0, T.siding.x1, 0);
  trackZ(k, T.shaft.x, T.shaft.z0, T.shaft.z1, 0);
  // 停着的矿车
  L.parkedCarts.forEach((c, i) => oreCart(k, c.x, c.z, 0, 'x', i !== 1, i + 3, i === 1 ? M.rustB : M.rust));
  oreCart(k, T.x, -20, B.y, 'z', true, 9);
  // 围栏
  fence(k, L.yardFence.x, L.yardFence.z0, L.yardFence.x, L.yardFence.z1, 3.5, (x, z) => z > L.yardFence.gate[0] - 1 && z < L.yardFence.gate[1] + 1);
  fence(k, L.frontFence.x0, L.frontFence.z, L.frontFence.x1, L.frontFence.z, 3.5);
  // 料场门柱 + 牌子
  for (const z of L.yardFence.gate) { k.m(M.woodDark).box(L.yardFence.x - 0.7, z - 0.7, 1.4, 1.4, 0, 5.5); k.m(M.woodPale).box(L.yardFence.x - 0.9, z - 0.9, 1.8, 1.8, 5.5, 0.5); }
  sign(k, L.yardFence.x + 1.5, L.yardFence.gate[1] + 3, 0, [{ rows: ['.##..##..#.##.', '.#.#.#.#.#.#.#', '.#.#.#.#.#.###', '.#.#.#.#.#.#.#', '.##..##..#.##.'], dy: 4.2 }]);
  // 路口的指示牌
  sign(k, 22, 146, 0, [{ rows: ['####..##.#', '#...#..#.#.', '###..#..##.', '#...#..#.#.', '#...##.#.#.'], dy: 5, dir: 'z' }, { rows: ['.##.#.#.##', '..#..#..#.', '.##..#..##', '.#...#..#.', '.#..###.#.'], dy: 2.6, dir: 'z' }]);
  // 矿山入口的牌子（台地边，斜坡口旁）
  sign(k, 134, -13, B.y, [{ rows: ['.##.#..#.####', '.#..##.#.#...', '.#..#.#.#.###', '.#..#...#.#...', '.##.#...#.###'], dy: 4 }]);
  // 灯柱
  for (const [x, z, y] of L.lanterns) lanternPost(k, deco, x, z, y ?? 0);
  // 矿石堆 / 煤堆
  L.orePiles.forEach((p, i) => orePile(k, p.x, p.z, p.r, 100 + i));
  orePile(k, L.coalPile.x, L.coalPile.z, L.coalPile.r, 140, M.coal);
  // 料场杂物
  crate(k, 170, 120, 0, 4); crate(k, 175, 121, 0, 3); crate(k, 171, 121, 4, 3);
  for (let i = 0; i < 3; i++) barrel(k, 152 + i * 3.2, 128, 0, i === 1 ? M.rustB : M.plankB);
  for (let i = 0; i < 2; i++) drum(k, 258 + i * 2.8, 126, i === 0 ? M.rust : M.tarp);
  crate(k, 232, 120, 0, 5); crate(k, 238, 122, 0, 3.5); sack(k, 226, 122); sack(k, 228.5, 123.5);
  oreCart(k, 270, 134, 0, 'x', false, 31, M.rustB);
  // 选矿楼门口：卸矿槽下的矿车 + 木箱
  oreCart(k, 122, 93, 0, 'z', true, 17);
  crate(k, 128, 87, 0, 4); crate(k, 132, 88, 0, 3);
  wheelbarrow(k, 146, 92, 'x');
  // 村子：门口的杂物
  barrel(k, 36, 147, 0); barrel(k, 39.5, 148, 0, M.rustB); crate(k, 33, 150, 0, 3.5);
  bench(k, 72, 113.5, 'x');
  woodpile(k, 76, 91, 6);
  stump(k, 100, 100);
  pickaxe(k, 104, 98, 0.8);
  well(k, 26, 162);
  bench(k, 62.5, 194, 'x');
  woodpile(k, 62, 175, 4);
  barrel(k, 66, 193);
  wheelbarrow(k, 12, 180, 'z');
  // 左下前景：牧场围栏 + 锯木架 + 木料 + 水槽 + 灌木
  fence(k, -12, 214, 8, 214, 3.5);
  fence(k, 26, 214, 58, 214, 3.5);
  fence(k, 58, 214, 58, 262, 3.5);
  sawbuck(k, 42, 210, 'x');
  lumberStack(k, 48, 206, 3);
  trough(k, 26, 208, 'x');
  wagon(k, 17, 226, 'z');
  for (const [x, z, s] of [[-20, 192, 1], [70, 196, 2], [32, 240, 3], [76, 236, 4], [100, 214, 5], [-8, 236, 6], [120, 120, 7], [60, 60, 8], [140, 142, 9], [-30, 176, 10], [128, 124, 11]]) shrub(k, x, z, 0, s);
  garden(k, 94, 128, 18, 11);
  // 空地上的马车
  wagon(k, 70, 156, 'x');
  crate(k, 80, 153, 0, 3); crate(k, 84, 155, 0, 2.5);
  shrub(k, 70, 230, 0, 12); shrub(k, 112, 252, 0, 13);
  // 卷扬机房旁：钢轨 / 枕木料堆
  for (let i = 0; i < 4; i++) k.m(M.woodDark).box(178, 28 + i * 1.6, 8, 1, i < 2 ? 0 : 0.9, 0.9);
  for (let i = 0; i < 3; i++) k.m(M.iron).box(178, 36 + i * 0.9, 12, 0.7, i * 0.6, 0.6);
  // 台地顶：火药库旁的木箱、岩堆边的矿车
  crate(k, 60, -66, B.y, 3);
  // 散石：村子周围的大石头
  for (const [x, z, r] of [[-60, 30, 2.5], [-70, 112, 3], [12, 40, 2], [98, 132, 1.8], [120, 160, 2.2], [90, 200, 2.4], [150, 180, 2], [260, 160, 2.8], [280, 140, 2.2], [-40, 180, 2.6]]) {
    k.m(rnd() < 0.5 ? M.rock : M.rockB).rock(x, 0, z, r * 1.2, r * 0.8, r, undefined, x + z, true);
  }
  // 松树
  L.pines.forEach((p, i) => pine(k, p.x, p.z, p.y ?? 0, p.big ? 30 : 17 + (i % 3) * 3, i + 1));
  // 矿工
  const W = L.workers;
  worker(k, W[0].x, W[0].z, { pick: true });
  worker(k, W[1].x, W[1].z, { coat: M.coat, helmet: true });
  worker(k, W[2].x, W[2].z, { coat: M.shirt, helmet: false, walk: true, lantern: true });
  worker(k, W[3].x, W[3].z, { coat: M.red, helmet: true, walk: true });
  worker(k, 150, 74, { pick: true, coat: M.coat });
  worker(k, 246, 92, { coat: M.overall });
  // 烟囱旁的煤车
  oreCart(k, 144, 70, 0, 'z', true, 51, M.rustB);
  return A;
}
