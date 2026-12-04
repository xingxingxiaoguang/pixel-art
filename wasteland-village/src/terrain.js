// 地形：地面瓦片绘制（沙地 / 裂纹 / 道路 / 广场砖 / 农田）+ 崖壁、岩石、远景台地
import { M } from './palette.js';
import { fbm, vnoise } from './ground.js';
import { mulberry32 } from './kit.js';

const X0 = -168, X1 = 408;

export function h2(x, z, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s | 0, 362437)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// 不规则斑块
function blob(gp, cx, cz, rx, rz, m, seed, soft = 0.3) {
  for (let j = Math.floor(cz - rz * 1.5); j <= cz + rz * 1.5; j++)
    for (let i = Math.floor(cx - rx * 1.5); i <= cx + rx * 1.5; i++) {
      const d = Math.hypot((i + 0.5 - cx) / rx, (j + 0.5 - cz) / rz);
      const e = (fbm(i / 6, j / 6, seed, 2) - 0.5) * 2 * soft;
      if (d < 1 + e) gp.set(i, j, typeof m === 'function' ? m(i, j) : m);
    }
}

// 龟裂泥地：Voronoi 边界
function voronoiEdge(x, z, cell, seed) {
  const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
  let d1 = 1e9, d2 = 1e9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const gx = cx + i, gz = cz + j;
    const px = (gx + 0.15 + 0.7 * h2(gx, gz, seed)) * cell, pz = (gz + 0.15 + 0.7 * h2(gx, gz, seed + 1)) * cell;
    const d = Math.hypot(px - x, pz - z);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return d2 - d1;
}

// 土路：axis='x' 表示沿 x 方向延伸，中心线在 z=c
function road(gp, axis, c, a0, a1, hw, seed) {
  const lo = Math.floor(c - hw - 3), hi = Math.ceil(c + hw + 3);
  for (let a = a0; a < a1; a++) for (let t = lo; t <= hi; t++) {
    const x = axis === 'x' ? a : t, z = axis === 'x' ? t : a;
    const e = (vnoise(a / 7, 0.5, seed) - 0.5) * 3.4;
    const dist = Math.abs(t + 0.5 - c);
    if (dist > hw + e) continue;
    let m = M.road;
    const rut = Math.abs(dist - hw * 0.42);
    if (rut < 0.75 && vnoise(a / 5, t * 0.7, seed + 3) > 0.38) m = M.dirt;
    if (dist > hw + e - 1.3 && h2(x, z, seed + 9) < 0.35) m = M.dirtDark;
    if (h2(x, z, seed + 5) < 0.018) m = M.stone;
    else if (h2(x, z, seed + 6) < 0.035) m = M.dirtDark;
    gp.set(x, z, m);
  }
}

// 广场：8×8 混凝土板，砖缝、裂纹、缺板、沙蚀
function plaza(gp, x0, z0, n, slab, seed) {
  const rnd = mulberry32(seed);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + i, z = z0 + j;
    const si = Math.floor(i / slab), sj = Math.floor(j / slab);
    const er = Math.min(i, j, n - 1 - i, n - 1 - j);
    if (er < 1 + vnoise(x / 4, z / 4, seed) * 4.5) continue;          // 边缘被沙侵蚀
    const hs = h2(si, sj, seed + 1);
    let m = hs < 0.24 ? M.concreteB : M.concrete;
    if (hs > 0.92) m = M.dirt;                                          // 缺失的板
    if ((i % slab) === 0 || (j % slab) === 0) m = hs > 0.92 ? M.dirtDark : M.joint;
    if (m === M.concrete && fbm(x / 5, z / 5, seed + 7, 2) > 0.66) m = M.concreteB;   // 污渍
    if (h2(x, z, seed + 3) < 0.012) m = M.joint;
    gp.set(x, z, m);
  }
  for (let c = 0; c < 16; c++) {                                        // 裂纹
    let x = x0 + 5 + Math.floor(rnd() * (n - 10)), z = z0 + 5 + Math.floor(rnd() * (n - 10));
    let dx = rnd() < 0.5 ? 1 : -1, dz = rnd() < 0.5 ? 1 : -1;
    const len = 6 + Math.floor(rnd() * 14);
    for (let s = 0; s < len; s++) {
      gp.set(x, z, M.crackLine);
      if (rnd() < 0.6) x += dx; else z += dz;
      if (rnd() < 0.15) dx = -dx;
      if (rnd() < 0.15) dz = -dz;
    }
  }
}

function farm(gp, x0, z0, w, d, seed) {
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    const x = x0 + i, z = z0 + j;
    const border = i < 2 || j < 2 || i >= w - 2 || j >= d - 2;
    let m;
    if (border) m = h2(x, z, seed) < 0.2 ? M.dirt : M.dirtDark;
    else {
      const row = (j - 2) % 4;
      m = row < 2 ? M.soilDark : M.soil;
      if (h2(x, z, seed + 1) < 0.07) m = row < 2 ? M.soil : M.soilDark;
      if (h2(x, z, seed + 2) < 0.015) m = M.crackLine;
    }
    gp.set(x, z, m);
  }
}

export function paintGround(gp) {
  // 1) 沙地底色：低频明暗斑块 + 中频碎斑 + 颗粒（不画顺风条纹，避免画面出现横条）
  for (let z = X0; z < X1; z++) for (let x = X0; x < X1; x++) {
    const n = fbm(x / 34, z / 34, 3, 3);
    const n2 = fbm(x / 9, z / 9, 9, 2);
    const c = x + z;
    let m = M.sand;
    if (n > 0.58) m = M.sandLight; else if (n < 0.45) m = M.sandDark;
    if (n2 > 0.78) m = M.sandLight; else if (n2 < 0.23) m = M.sandDark;
    if (h2(x, z, 5) < 0.012) m = M.sandDark;
    else if (h2(x, z, 6) > 0.99) m = M.sandLight;
    if (c < 44 + fbm(x / 30, z / 30, 41, 2) * 28) m = M.sandFar;
    gp.set(x, z, m);
  }

  // 2) 龟裂地：低频噪声遮罩内画 Voronoi 裂纹
  for (let z = X0; z < X1; z++) for (let x = X0; x < X1; x++) {
    const cm = fbm(x / 30, z / 30, 61, 2);
    if (cm < 0.64) continue;
    if (x + z < 50) continue;
    const e = voronoiEdge(x + 0.5, z + 0.5, 7, 71);
    gp.set(x, z, e < 0.55 ? M.crackLine : (cm > 0.72 ? M.cracked : M.dirt));
  }

  // 3) 村内夯土地
  blob(gp, 135, 125, 62, 56, M.yard, 81, 0.28);
  blob(gp, 78, 172, 30, 26, M.yard, 82, 0.3);
  blob(gp, 205, 205, 34, 30, M.yard, 83, 0.32);
  blob(gp, 265, 82, 40, 30, M.dirt, 84, 0.35);
  blob(gp, 40, 62, 18, 22, M.yard, 85, 0.3);

  // 4) 道路
  road(gp, 'x', 135, 159, 400, 6, 101);        // 街道 A（右下）
  road(gp, 'z', 135, 159, 400, 6, 102);        // 街道 B（左下）
  gp.rect(114, 108, 12, 4, M.road);             // 主屋门口
  gp.line(159, 114, 186, 82, M.road, 4);        // 去水塔
  gp.line(111, 118, 30, 96, M.road, 4);         // 去风车
  gp.line(129, 204, 108, 232, M.road, 5);       // 去农田
  gp.line(205, 142, 205, 198, M.road, 4);       // 去营地
  gp.line(238, 128, 250, 100, M.road, 5);       // 去废料场
  gp.line(96, 92, 44, 72, M.road, 3);           // 去巴士屋
  gp.line(178, 112, 176, 128, M.road, 4);       // 集市
  gp.line(129, 135, 96, 124, M.road, 4);        // 去复活点

  // 5) 广场
  plaza(gp, 111, 111, 48, 8, 111);

  // 6) 复活点石台
  for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) {
    const r = Math.hypot(i, j);
    if (r > 10.5) continue;
    const x = 60 + i, z = 120 + j;
    let m = (i + j) % 6 === 0 ? M.joint : M.concreteB;
    if (Math.abs(r - 7.5) < 0.6) m = M.joint;
    if (h2(x, z, 131) < 0.05) m = M.concrete;
    gp.set(x, z, m);
  }

  // 7) 农田
  farm(gp, 40, 205, 70, 55, 141);

  // 8) 篝火灰烬、废料场油污
  blob(gp, 205, 205, 5, 5, M.dirtDark, 151, 0.2);
  blob(gp, 205, 205, 2.2, 2.2, M.dark, 152, 0.2);
  blob(gp, 262, 88, 9, 6, M.dirtDark, 153, 0.4);
  blob(gp, 232, 70, 6, 5, M.dirtDark, 154, 0.4);
  blob(gp, 288, 96, 7, 5, M.dirtDark, 155, 0.4);

  // 9) 散落碎石
  const rnd = mulberry32(171);
  for (let n = 0; n < 520; n++) {
    const x = Math.floor(rnd() * 576) + X0, z = Math.floor(rnd() * 576) + X0;
    if (x + z < 40) continue;
    const cur = gp.get(x, z);
    if (cur === M.sand || cur === M.sandLight || cur === M.sandDark) {
      if (rnd() < 0.7) gp.set(x, z, M.stone); else { gp.set(x, z, M.stone); gp.set(x + 1, z, M.stone); }
    }
  }
}

// ── 崖壁 ──
// 朝 +z 的崖面（沿 x 延伸），面在 z = zf，崖体向 -z 延伸 depth
function cliffZ(k, a0, a1, zf, depth, hMax, seed) {
  const rnd = mulberry32(seed);
  let a = a0;
  while (a < a1) {
    const b = Math.min(a + 10 + Math.floor(rnd() * 12), a1);
    const h = Math.round(hMax * (0.7 + 0.3 * vnoise(a / 70, 0.3, seed)) + (rnd() - 0.5) * 7);
    const off = Math.floor(rnd() * 4);
    strata(k, 'z', a, b, zf, depth, off, h, rnd);
    a = b;
  }
}
// 朝 +x 的崖面（沿 z 延伸），面在 x = xf
function cliffX(k, a0, a1, xf, depth, hMax, seed) {
  const rnd = mulberry32(seed);
  let a = a0;
  while (a < a1) {
    const b = Math.min(a + 10 + Math.floor(rnd() * 12), a1);
    const h = Math.round(hMax * (0.7 + 0.3 * vnoise(a / 70, 0.3, seed)) + (rnd() - 0.5) * 7);
    const off = Math.floor(rnd() * 4);
    strata(k, 'x', a, b, xf, depth, off, h, rnd);
    a = b;
  }
}


// 麻点：在崖面上撒 1–2px 的深浅斑，避免大面一片纯色（像素画里常用的“颗粒”手法）
function speckle(k, axis, f, o, a0, a1, y0, y1, count, rnd) {
  const span = a1 - a0 - 2, hgt = y1 - y0 - 2;
  if (span < 1 || hgt < 1) return;
  for (let n = 0; n < count; n++) {
    const p = a0 + 1 + Math.floor(rnd() * span);
    const y = y0 + 1 + Math.floor(rnd() * hgt);
    const w = rnd() < 0.75 ? 1 : 2;
    const m = rnd() < 0.62 ? M.rockB : M.rockPale;
    if (axis === 'z') k.wallZ(f - o, p, Math.min(a1, p + w), y, y + 1, m, 1, 0.05);
    else k.wallX(f - o, p, Math.min(a1, p + w), y, y + 1, m, 1, 0.05);
  }
}

// 分层岩体：各层材质交替、逐层内收，形成台阶与棱线
function strata(k, axis, a, b, f, depth, off, h, rnd) {
  const y1 = 5 + Math.floor(rnd() * 4), y2 = 13 + Math.floor(rnd() * 4), y3 = y2 + 1;
  const y4 = Math.min(h - 6, 26 + Math.floor(rnd() * 5)), y5 = y4 + 1;
  const ys = [0, y1, y2, y3, y4, y5, h];
  const ms = [M.rockB, M.rock, M.rockPale, M.rock, M.rockPale, M.rockPale];
  const os = [off, off, off + 1, off + 1, off + 2, off + 2];
  for (let i = 0; i < 6; i++) {
    if (ys[i + 1] <= ys[i]) continue;
    const o = os[i], y = ys[i], hh = ys[i + 1] - ys[i];
    if (axis === 'z') k.box(a, f - depth, b - a, depth - o, y, hh, ms[i]);
    else k.box(f - depth, a, depth - o, b - a, y, hh, ms[i]);
  }
  // 层理（横向暗线）与水流痕（竖向亮线）：给每层岩面加内部明暗，避免大块纯色
  for (let i = 1; i < 6; i++) {
    const hh = ys[i + 1] - ys[i];
    if (hh < 5 || b - a < 7) continue;
    const o = os[i];
    const ya = ys[i] + 2 + Math.floor(rnd() * (hh - 3));
    const p0 = a + 1 + Math.floor(rnd() * (b - a - 7)), len = 3 + Math.floor(rnd() * 6);
    if (axis === 'z') k.wallZ(f - o, p0, p0 + len, ya, ya + 1, M.rockB, 1, 0.055);
    else k.wallX(f - o, p0, p0 + len, ya, ya + 1, M.rockB, 1, 0.055);
    if (rnd() < 0.7) {
      const p1 = a + 2 + Math.floor(rnd() * Math.max(1, b - a - 4));
      const y0 = ys[i] + 1, y1s = Math.min(ys[i + 1] - 1, y0 + 3 + Math.floor(rnd() * 6));
      if (y1s > y0) {
        if (axis === 'z') k.wallZ(f - o, p1, p1 + 1, y0, y1s, M.rockPale, 1, 0.06);
        else k.wallX(f - o, p1, p1 + 1, y0, y1s, M.rockPale, 1, 0.06);
      }
    }
  }

  // 麻点（按层撒）
  for (let i = 0; i < 6; i++) {
    const hh = ys[i + 1] - ys[i];
    if (hh < 4) continue;
    const cnt = Math.min(46, Math.floor((b - a) * hh / 7));
    speckle(k, axis, f, os[i], a, b, ys[i], ys[i + 1], cnt, rnd);
  }

  // 竖向裂隙（按所在岩层分别贴在该层崖面上）
  const n = Math.floor((b - a) / 5);
  for (let c = 0; c < n; c++) {
    const p = a + 1 + Math.floor(rnd() * (b - a - 2));
    const bi = 1 + 2 * Math.floor(rnd() * 3);            // 落在第 1 / 3 / 5 层
    const y0 = ys[bi] + Math.floor(rnd() * 2), y1b = Math.min(ys[bi + 1] - 1, y0 + 3 + Math.floor(rnd() * 7));
    if (y1b <= y0) continue;
    const o = os[bi];
    if (axis === 'z') k.wallZ(f - o, p, p + 1, y0, y1b, M.rockB, 1, 0.07);
    else k.wallX(f - o, p, p + 1, y0, y1b, M.rockB, 1, 0.07);
  }
}

// 大台地：四层岩阶逐层内收，+z / +x 两面带竖向裂隙
function mesa(k, x, z, w, d, h, seed) {
  const rnd = mulberry32(seed);
  k.group(kk => {
    // [x 偏移, z 偏移, 高度占比, 材质]：台阶故意不对称，避免看成金字塔
    const layers = [[0, 0, 0.36, M.rockB], [2, 1, 0.26, M.rock], [4, 4, 0.2, M.rockPale], [9, 6, 0.18, M.rock]];
    let y = 0;
    for (const [ox, oz, frac, m] of layers) {
      const hh = Math.max(2, Math.round(h * frac));
      const lx = x + ox, lz = z + oz, lw = w - ox - 4, ld = d - oz - 3;
      // 面板化：一层岩阶拆成若干竖面板，材质交替 + 前后错 1px，避免整面一个颜色
      let pan = lx;
      while (pan < lx + lw) {
        const pw = Math.min(8 + Math.floor(rnd() * 9), lx + lw - pan);
        const r = rnd();
        const mm = r < 0.30 ? M.rockB : (r < 0.52 ? M.rockPale : m);
        const dz = rnd() < 0.22 ? 1 : 0;
        kk.box(pan, lz + dz, pw, ld - dz, y, hh, mm);
        pan += pw;
      }
      for (let n = 0; n < Math.floor(lw / 7); n++) {
        const px = lx + 1 + Math.floor(rnd() * (lw - 2));
        const y0 = y + Math.floor(rnd() * 2), y1 = Math.min(y + hh - 1, y0 + 3 + Math.floor(rnd() * 8));
        if (y1 > y0) kk.wallZ(lz + ld, px, px + 1, y0, y1, M.rockB, 1, 0.07);
      }
      // 横向层理 + 突出的大块（打破规则台阶）
      for (let n = 0; n < Math.floor(lw / 11); n++) {
        const px = lx + 2 + Math.floor(rnd() * Math.max(1, lw - 8));
        const ya = y + 2 + Math.floor(rnd() * Math.max(1, hh - 4));
        kk.wallZ(lz + ld, px, px + 4 + Math.floor(rnd() * 5), ya, ya + 1, M.rockB, 1, 0.055);
      }
      speckle(kk, 'z', lz + ld, 0, lx, lx + lw, y, y + hh, Math.min(110, Math.floor(lw * hh / 10)), rnd);
      speckle(kk, 'x', lx + lw, 0, lz, lz + ld, y, y + hh, Math.min(70, Math.floor(ld * hh / 12)), rnd);
      // 崖面上的突出岩块（用 rock 而不是方块，避免看成窗户）
      for (let n = 0; n < Math.floor(lw / 16); n++) {
        const bx = lx + 4 + rnd() * Math.max(1, lw - 10);
        const r = 3 + rnd() * 4;
        const by = y + 2 + rnd() * Math.max(1, hh - 5);
        kk.rock(bx, by, lz + ld - 1.5, r, r * 0.8, 2.2, rnd() < 0.5 ? M.rockPale : M.rockB, seed * 11 + n);
      }
      // 阶脚碎石
      for (let n = 0; n < Math.floor(lw / 20); n++) {
        const bx = lx + 3 + rnd() * Math.max(1, lw - 8), r = 1.5 + rnd() * 2.5;
        kk.rock(bx, r * 0.5, lz + ld + 1, r, r * 0.8, r, rnd() < 0.5 ? M.rock : M.rockB, seed * 13 + n);
      }
      for (let n = 0; n < Math.floor(ld / 7); n++) {
        const pz = lz + 1 + Math.floor(rnd() * (ld - 2));
        const y0 = y + Math.floor(rnd() * 2), y1 = Math.min(y + hh - 1, y0 + 3 + Math.floor(rnd() * 8));
        if (y1 > y0) kk.wallX(lx + lw, pz, pz + 1, y0, y1, M.rockB, 1, 0.07);
      }
      y += hh;
    }
    // 台地顶面：沙斑、裂缝、碎石（顶面是最大的纯色面，必须给纹理）
    const topY = y;
    const tx = x + 9, tz = z + 6, tw = Math.max(6, w - 13), td = Math.max(6, d - 9);
    for (let n = 0; n < Math.floor(tw * td / 240); n++) {
      const px = tx + 2 + rnd() * Math.max(1, tw - 8), pz = tz + 2 + rnd() * Math.max(1, td - 7);
      const sw = 3 + rnd() * 7, sd = 2 + rnd() * 4;
      kk.flat(px, pz, sw, sd, topY, rnd() < 0.55 ? M.sand : M.sandLight, 0.09);
    }
    for (let n = 0; n < Math.floor(tw / 10); n++) {
      const px = tx + 2 + rnd() * Math.max(1, tw - 7), pz = tz + 2 + rnd() * Math.max(1, td - 12);
      kk.flat(px, pz, 1, 4 + rnd() * 9, topY, M.rockB, 0.1);
    }
    // 台地顶上的碎石与残柱
    for (let n = 0; n < 5; n++) {
      const rx = x + 12 + rnd() * (w - 26), rz = z + 12 + rnd() * (d - 26), r = 2 + rnd() * 3;
      kk.rock(rx, y + r * 0.5, rz, r, r * 0.9, r, rnd() < 0.5 ? M.rock : M.rockPale, seed * 7 + n);
    }
  });
}

function butte(k, x, z, w, d, h, m, m2) {
  k.group(kk => {
    kk.tbox(x, z, w, d, 0, h * 0.5, -3, -3, m);
    kk.box(x + 4, z + 4, w - 8, d - 8, h * 0.5, h * 0.3, m2);
    kk.box(x + 7, z + 6, w - 14, d - 13, h * 0.8, h * 0.2, m);
    // 层理：几道更深的横向带，远看有沉积岩的层次
    for (let i = 0; i < 3; i++) {
      const y = 3 + Math.floor((h * 0.5 - 4) * (i / 3) + (i % 2) * 2);
      kk.wallZ(z + d, x + 2, x + w - 4, y, y + 1, m2, 1, 0.055);
      kk.wallX(x + w, z + 2, z + d - 4, y, y + 1, m2, 1, 0.055);
    }
  });
}

export function buildTerrain(k) {
  // 两侧崖壁（左上暗面、右上中调面）
  cliffZ(k, 56, 410, -60, 110, 46, 3);
  cliffX(k, 56, 410, -60, 110, 46, 7);

  // 崖脚碎石
  const rnd = mulberry32(23);
  for (let i = 0; i < 44; i++) {
    const t = 62 + rnd() * 330;
    const r = 2 + rnd() * 4;
    const near = rnd() < 0.5;
    const x = near ? t : -56 + rnd() * 6, z = near ? -56 + rnd() * 6 : t;
    k.group(kk => kk.rock(x, r * 0.4, z, r, r * 0.8, r * (0.7 + rnd() * 0.5), rnd() < 0.5 ? M.rock : M.rockB, 100 + i));
  }
  // 瞭望塔下的岩石台
  k.group(kk => {
    kk.box(203, 19, 24, 22, 0, 7, M.rock);
    kk.box(206, 21, 19, 17, 7, 6, M.rockB);
    kk.box(208, 23, 14, 13, 13, 4, M.rockPale);
    kk.rock(201, 2, 40, 5, 4, 5, M.rock, 31);
    kk.rock(228, 2, 36, 4, 3, 4, M.rockB, 32);
    kk.rock(216, 2, 44, 5, 3, 4, M.rock, 33);
  });

  // 后方台地：把村子围成一个小峡谷
  mesa(k, -30, -30, 84, 70, 58, 301);
  mesa(k, 96, -44, 72, 46, 44, 302);
  mesa(k, -46, 66, 42, 62, 40, 303);
  // 远景台地（预混浮尘色）
  butte(k, 70, -70, 30, 24, 26, M.mesaFar, M.mesaFarB);
  butte(k, -60, 150, 24, 22, 22, M.mesaFarB, M.mesaFar);
  butte(k, 160, -80, 26, 22, 24, M.mesaFar, M.mesaFarB);

  // 峡谷口的废墟塔：断壁残垣
  k.group(kk => {
    kk.box(74, 6, 9, 9, 0, 17, M.rockB);
    kk.box(74, 6, 9, 9, 17, 5, M.rock);
    kk.box(74, 6, 5, 6, 22, 6, M.rockB);
    kk.box(79, 11, 3, 3, 22, 3, M.rock);
    for (let y = 4; y < 20; y += 5) for (let x = 75; x < 82; x += 3) kk.wallZ(15, x, x + 2, y, y + 3, M.dark, 1, 0.07);
    for (let y = 4; y < 20; y += 5) for (let z = 7; z < 14; z += 3) kk.wallX(83, z, z + 2, y, y + 3, M.dark, 1, 0.07);
    kk.box(83, 6, 5, 3, 0, 4, M.rock);
    kk.rock(87, 1.5, 13, 2.5, 2, 2.5, M.rockPale, 77);
  });
}
