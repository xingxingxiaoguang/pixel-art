// 地形：地面图（干草坡 / 土路 / 碎石料场）+ 矿山台地（分层岩壁 + 岩包）+ 后山 + 左侧远山 + 远岭
import { M } from './palette.js';
import { L } from './layout.js';
import { fbm } from './ground.js';
import { F_NOLINE, mulberry32 } from './kit.js';

function h2(x, z, s = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s, 362437)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function blob(gp, cx, cz, rx, rz, m, seed, soft = 0.35) {
  for (let j = Math.floor(cz - rz - 1); j <= cz + rz + 1; j++)
    for (let i = Math.floor(cx - rx - 1); i <= cx + rx + 1; i++) {
      const dx = (i + 0.5 - cx) / rx, dz = (j + 0.5 - cz) / rz;
      const n = fbm(i / 9, j / 9, seed, 2);
      if (dx * dx + dz * dz + (n - 0.5) * soft * 2 < 1) gp.set(i, j, typeof m === 'function' ? m(i, j) : m);
    }
}

// 道路：噪声边缘 + 中间车辙 + 零星碎石
function road(gp, axis, c, a0, a1, hw, seed) {
  for (let a = a0; a <= a1; a++) {
    const w = hw + (fbm(a / 7, 0, seed, 2) - 0.5) * 3;
    for (let b = -hw - 2; b <= hw + 2; b++) {
      const ab = Math.abs(b);
      if (ab > w) continue;
      const x = axis === 'z' ? c + b : a, z = axis === 'z' ? a : c + b;
      const n = h2(x, z, seed);
      let m = M.road;
      if (ab < 1.3) m = n < 0.6 ? M.roadDark : M.road;
      else if (ab > w - 1.3) m = n < 0.45 ? M.dirt : M.road;
      else if (n < 0.06) m = M.gravel;
      if (n > 0.955) m = M.rut;
      gp.set(x, z, m);
    }
  }
}

export function paintGround(gp) {
  const n = gp.n, x0 = gp.x0, z0 = gp.z0;
  // 1) 底色：干草 / 泥土大块混合，细碎斑块
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + i, z = z0 + j;
    const v = fbm(x / 32, z / 32, 7, 3), w = fbm(x / 11, z / 11, 31, 2), s = h2(x, z, 3);
    let m = M.grass;
    if (v > 0.55) m = M.earth; else if (v < 0.42) m = M.grassB;
    if (w > 0.64 && m !== M.earth) m = M.dirt;
    if (s > 0.965) m = M.grassB; else if (s < 0.018) m = M.earth;
    gp.set(x, z, m);
  }
  // 2) 左侧远山山脚：碎石带
  const H = L.hill;
  for (let z = H.z0 - 4; z <= H.z1 + 10; z++) for (let x = H.x1 - 2; x <= H.x1 + 12; x++) {
    const t = (x - H.x1) / 12, r = h2(x, z, 11);
    if (r < 0.78 - t * 0.6) gp.set(x, z, r < 0.35 ? M.gravel : r < 0.6 ? M.rockB : M.earth);
  }
  for (let x = H.x0; x <= H.x1 + 12; x++) for (let z = H.z1 - 2; z <= H.z1 + 10; z++) {
    const t = (z - H.z1) / 10, r = h2(x, z, 12);
    if (r < 0.7 - t * 0.6) gp.set(x, z, r < 0.35 ? M.gravel : r < 0.6 ? M.rockB : M.earth);
  }
  // 3) 料场：碎石 + 泥 + 油污
  const Y = L.yard;
  for (let z = Y.z0; z <= Y.z1; z++) for (let x = Y.x0; x <= Y.x1; x++) {
    const r = h2(x, z, 21), v = fbm(x / 6, z / 6, 22, 2);
    const edge = Math.min(x - Y.x0, Y.x1 - x, z - Y.z0, Y.z1 - z);
    if (edge < 3 && fbm(x / 4, z / 4, 25, 2) > 0.33 + edge * 0.14) continue;
    let m = v > 0.56 ? M.gravel : v > 0.44 ? M.dirt : M.earth;
    if (v < 0.34) m = M.rockDark;
    if (r > 0.965) m = M.rockDark; else if (r < 0.03) m = M.gravel;
    gp.set(x, z, m);
  }
  blob(gp, L.forge.x + 12, L.forge.z + 20, 5, 3.5, (x, z) => h2(x, z, 23) < 0.7 ? M.dark : M.rockDark, 23, 0.6);
  blob(gp, L.shed.x + 8, L.shed.z + 26, 4, 3, (x, z) => h2(x, z, 24) < 0.6 ? M.dark : M.rockDark, 24, 0.6);
  // 4) 道路
  road(gp, 'z', (L.roadA.x0 + L.roadA.x1) / 2, L.roadA.z0, L.roadA.z1, 5, 41);
  road(gp, 'x', (L.roadB.z0 + L.roadB.z1) / 2, L.roadB.x0, L.roadB.x1, 5, 42);
  // 通往锻铁房 / 敞棚 / 卷扬机房的小径
  road(gp, 'z', L.forge.x + 9, 82, L.forge.z + 14, 3, 43);
  road(gp, 'z', L.shed.x + 14, 82, L.shed.z + 20, 3, 44);
  road(gp, 'x', L.winch.z1 + 4, 142, L.winch.x0 + 11, 2.5, 45);
  road(gp, 'z', L.winch.x0 + 11, L.winch.z1 + 4, 80, 2.5, 46);
  // 5) 轨道道床
  const T = L.track;
  for (let x = T.siding.x0 - 2; x <= T.siding.x1 + 2; x++) for (let z = T.siding.z - 4; z <= T.siding.z + 4; z++) {
    const r = h2(x, z, 51); if (r > 0.9) continue;
    const v = fbm(x / 4, z / 4, 55, 2);
    gp.set(x, z, v < 0.42 ? M.rockDark : v < 0.6 ? M.gravel : r < 0.08 ? M.coal : M.dirt);
  }
  for (let z = T.shaft.z0 - 2; z <= T.shaft.z1 + 2; z++) for (let x = T.shaft.x - 4; x <= T.shaft.x + 4; x++) {
    const r = h2(x, z, 52); if (r > 0.9) continue;
    const v = fbm(x / 4, z / 4, 56, 2);
    gp.set(x, z, v < 0.42 ? M.rockDark : v < 0.6 ? M.gravel : r < 0.08 ? M.coal : M.dirt);
  }
  // 井口周围踩实的土
  blob(gp, L.shaft.cx, L.shaft.cz + 2, 14, 12, (x, z) => h2(x, z, 53) < 0.5 ? M.dirt : M.gravel, 53);
  // 6) 房屋脚下：踩出的土 + 门前小径
  const houses = [L.bunkhouse, L.store, L.cabin1, L.cabin2, L.cabinFar, L.forge];
  for (const h of houses) {
    const w = h.w, d = h.d;
    for (let z = h.z - 2; z <= h.z + d + 4; z++) for (let x = h.x - 2; x <= h.x + w + 2; x++) {
      const r = h2(x, z, 61); if (r > 0.72) continue;
      gp.set(x, z, r < 0.45 ? M.dirt : M.earth);
    }
    // 门前（+z 面中点）到最近的道路
    const dx = h.x + w / 2, dz = h.z + d;
    if (h === L.cabinFar) gp.line(dx, dz, dx, dz + 16, M.dirt, 3);
    else if (h === L.forge) gp.line(dx, dz, dx, 82, M.dirt, 3);
    else if (h.z + d < L.roadB.z0 - 6) gp.line(h.x - 1, h.z + d / 2, L.roadA.x1 + 1, h.z + d / 2, M.dirt, 3);
    else gp.line(h.x - 1, h.z + d / 2, L.roadA.x1 + 1, h.z + d / 2, M.dirt, 3);
  }
  // 7) 散石：草地上零星的小石子
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const m = gp.d[j * n + i];
    if (m !== M.grass && m !== M.grassB) continue;
    const r = h2(i, j, 71);
    if (r > 0.985) gp.d[j * n + i] = r > 0.993 ? M.rockPale : M.rockB;
  }
  return gp;
}

// ── 岩壁 ──
// 分层：每层 [高度, 材质, 内收]；暗层/每隔几层多收一点 → 层理
function cliffLayers(rnd, total, dark = false) {
  const layers = [];
  let y = 0, k = 0;
  while (y < total - 0.01) {
    const h = Math.min(total - y, 1.6 + rnd() * 3.2);
    const r = rnd();
    // dark：远岭用暗色为主的层，雾里才读得出轮廓
    const mat = dark ? (r < 0.4 ? M.rockDark : r < 0.8 ? M.rockB : M.rock) : r < 0.34 ? M.rockB : r < 0.62 ? M.rock : r < 0.84 ? M.rockPale : M.rockDark;
    const inset = (k % 3 === 1 ? 1 : 0) + (mat === M.rockDark ? 1.2 : 0) + (rnd() < 0.25 ? 1 : 0);
    layers.push({ y, h, mat, inset });
    y += h; k++;
  }
  return layers;
}

// 一块台地：逐层 box（+x/+z 面按层内收），+z 面再切成随机宽度的面板（随机材质、前错 0/1 px），面板上撒麻点和竖裂隙
function stratified(k, o) {
  const rnd = mulberry32(o.seed);
  const layers = cliffLayers(rnd, o.h, o.dark);
  const w = o.x1 - o.x0, d = o.z1 - o.z0;
  for (const l of layers) k.m(l.mat).box(o.x0, o.z0, w - l.inset, d - l.inset, l.y, l.h);
  if (o.panels !== false) for (const l of layers) {
    if (l.h < 1.4) continue;
    const zf = o.z1 - l.inset, xe = o.x1 - l.inset;
    let px = o.x0;
    while (px < xe - 0.5) {
      const pw = Math.min(7 + rnd() * 9, xe - px);
      const r = rnd();
      const mat = r < 0.3 ? M.rockB : r < 0.52 ? M.rockPale : l.mat;
      const jit = rnd() < 0.22 ? 1 : 0;
      k.m(mat).box(px + 0.15, zf - jit, pw - 0.3, 1.2 + jit, l.y, l.h - 0.25);
      const zf2 = zf - jit;
      const specks = Math.floor(pw * l.h * 0.1);
      for (let s = 0; s < specks; s++) {
        const sx = px + 0.4 + rnd() * (pw - 1.4), sy = l.y + 0.3 + rnd() * Math.max(0.2, l.h - 1.1);
        const sm = rnd() < 0.5 ? M.rockPale : M.rockDark;
        k.m(sm).f(F_NOLINE).wallZ(zf2 - 0.05, sx, sx + 1, sy, sy + 0.8, sm, 1, 0);
      }
      if (rnd() < 0.32 && l.h > 2.2) {
        const cx = px + 1 + rnd() * (pw - 2.2), ch = 1.2 + rnd() * (l.h - 1.6);
        k.m(M.rockDark).f(F_NOLINE).wallZ(zf2 - 0.08, cx, cx + 0.6, l.y + l.h - 0.35 - ch, l.y + l.h - 0.35, M.rockDark, 1, 0);
      }
      px += pw;
    }
    // +x 面（露出的部分不长）：按 z 切几块
    if (o.xPanels) {
      const xf = o.x1 - l.inset, ze = o.z1 - l.inset;
      let pz = Math.max(o.z0, o.xPanelFrom ?? o.z0);
      while (pz < ze - 0.5) {
        const pd = Math.min(7 + rnd() * 9, ze - pz);
        const r = rnd();
        const mat = r < 0.3 ? M.rockB : r < 0.52 ? M.rockPale : l.mat;
        const jit = rnd() < 0.22 ? 1 : 0;
        k.m(mat).box(xf - jit, pz + 0.15, 1.2 + jit, pd - 0.3, l.y, l.h - 0.25);
        pz += pd;
      }
    }
  }
  // 顶面：石屑 + 草皮斑块（仅台地顶，后山不用）
  if (o.top) {
    const y = o.h;
    const rnd2 = mulberry32(o.seed + 99);
    const n = Math.floor(w * d / 60);
    for (let i = 0; i < n; i++) {
      const x = o.x0 + 2 + rnd2() * (w - 6), z = o.z0 + 2 + rnd2() * (d - 6);
      const r = rnd2();
      const m = r < 0.4 ? M.gravel : r < 0.62 ? M.rockB : r < 0.9 ? M.grassB : M.grass;
      const pw = 3 + rnd2() * 7, pd = 2 + rnd2() * 5;
      k.m(m).flat(x, z, pw, pd, y, m, 0.06 + rnd2() * 0.04);
    }
  }
  return layers;
}

// 岩堆：一串大小不一的 rock()
function talus(k, rnd, x0, x1, z, n, y = 0, big = 2.2) {
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd() * (x1 - x0), zz = z + (rnd() - 0.5) * 6;
    const r = 0.9 + rnd() * big;
    k.m(rnd() < 0.5 ? M.rock : M.rockB).rock(x, y, zz, r * (1 + rnd() * 0.4), r * (0.6 + rnd() * 0.5), r, undefined, i * 7 + 1, true);
  }
}

export function buildTerrain(k) {
  const rnd = mulberry32(2024);
  const B = L.bench;
  // ── 矿山台地 ──
  k.group(kk => {
    stratified(kk, { x0: B.x0, z0: B.z0, x1: B.x1, z1: B.z1, h: B.y, seed: 11, top: true, xPanels: true, xPanelFrom: -40 });
    // 台地顶：矿场踩实的土 + 通往洞口的碎石路 + 火药库小径
    kk.m(M.dirt).flat(100, -40, 50, 30, B.y, M.dirt, 0.05);
    kk.m(M.gravel).flat(112, -34, 26, 24, B.y, M.gravel, 0.09);
    kk.m(M.dirt).flat(60, -66, 46, 10, B.y, M.dirt, 0.07);
    kk.m(M.dirt).flat(52, -66, 10, 40, B.y, M.dirt, 0.07);
    // 台地边缘的护坡石（+z 棱线）
    for (let x = B.x0 + 4; x < B.x1 - 4; x += 3 + rnd() * 3) {
      if (x > 118 && x < 133) continue;   // 斜坡口
      const r = 0.7 + rnd() * 0.8;
      kk.m(rnd() < 0.5 ? M.rockB : M.rock).rock(x, B.y, B.z1 - 1.5 - rnd() * 2, r * 1.2, r * 0.7, r, undefined, x, true);
    }
    // 台地脚下：塌落的岩堆
    talus(kk, rnd, B.x0 + 6, B.x1 - 6, B.z1 + 2, 46, 0, 2.4);
  });
  // ── 岩包（洞口上方）与右侧露头 ──
  const K = L.knoll;
  k.group(kk => {
    kk.m(M.rockB).rock(K.cx, B.y, K.cz, K.rx, K.ry, K.rz, undefined, 7, true);
    kk.m(M.rock).rock(K.cx + 9, B.y + K.ry * 0.45, K.cz - 6, K.rx * 0.5, K.ry * 0.55, K.rz * 0.5, undefined, 8, false);
    kk.m(M.rock).rock(K.cx - 12, B.y + 1, K.cz + 8, 8, 6, 7, undefined, 9, true);
    kk.m(M.rockDark).rock(K.cx + 14, B.y + 3, K.cz + 9, 6, 5, 5, undefined, 10, true);
    kk.m(M.rockDark).rock(K.cx - 9, B.y + 5, K.cz + 11, 5, 4, 4, undefined, 11, false);
    kk.m(M.rock).rock(K.cx + 5, B.y + 9, K.cz + 10, 5.5, 4.5, 4, undefined, 12, false);
    kk.m(M.rockDark).rock(K.cx - 3, B.y + 15, K.cz + 7, 4.5, 3.5, 3.5, undefined, 13, false);
    kk.m(M.rockPale).rock(K.cx + 12, B.y + 14, K.cz + 2, 4, 3.5, 4, undefined, 14, false);
    talus(kk, rnd, K.cx - 30, K.cx + 30, K.cz + 20, 12, B.y, 1.4);
  });
  const K2 = L.knoll2;
  k.group(kk => {
    kk.m(M.rockB).rock(K2.cx, B.y, K2.cz, K2.rx, K2.ry, K2.rz, undefined, 17, true);
    kk.m(M.rock).rock(K2.cx - 10, B.y + 1, K2.cz + 9, 6, 4, 5, undefined, 18, true);
  });
  // ── 后山：台地之后继续抬高的山体（雾中），挡住远处地面 ──
  k.group(kk => {
    stratified(kk, { x0: B.x0 - 10, z0: -260, x1: B.x1 + 20, z1: B.z0, h: 40, seed: 31, panels: false });
    kk.m(M.rock).rock(150, 40, -130, 40, 14, 30, undefined, 32, true);
    kk.m(M.rockB).rock(70, 40, -140, 34, 12, 26, undefined, 33, true);
  });
  // ── 远岭：村子背后的山谷尽头（两级，顶上放几个岩包打散轮廓）──
  k.group(kk => {
    stratified(kk, { x0: -96, z0: -60, x1: 22, z1: -14, h: 20, seed: 41, panels: false, dark: true });
    stratified(kk, { x0: -60, z0: -72, x1: 0, z1: -30, h: 32, seed: 43, panels: false, dark: true });
    kk.m(M.rockB).rock(-36, 32, -50, 16, 7, 10, undefined, 44, true);
    kk.m(M.rockDark).rock(-8, 32, -52, 12, 6, 9, undefined, 45, true);
    kk.m(M.rockDark).rock(6, 20, -40, 9, 5, 7, undefined, 46, true);
    kk.m(M.rockB).rock(-78, 20, -44, 11, 5, 8, undefined, 47, true);
  });
  // ── 左侧远山：两级台地，各由两块错开的台地叠成不规则轮廓，棱线上放大石 ──
  const H = L.hill;
  k.group(kk => {
    const lower = [
      { x0: H.x0, z0: H.z0 - 14, x1: H.x1, z1: H.z1, h: H.lower, seed: 51, xPanels: true },
      { x0: H.x1 - 4, z0: H.z0 + 40, x1: H.x1 + 18, z1: H.z1 - 12, h: H.lower - 5, seed: 53 },
    ];
    const upper = [
      { x0: H.x0, z0: H.z0, x1: H.upperX1, z1: H.z1 - 20, h: H.upper, seed: 52, xPanels: true },
      { x0: H.x0, z0: H.z0 + 70, x1: H.upperX1 + 16, z1: H.z1 - 50, h: H.upper - 5, seed: 54 },
    ];
    for (const b of lower) stratified(kk, { ...b, panels: true, top: true });
    for (const b of upper) stratified(kk, { ...b, panels: false });
    // 棱线大石：让直边破碎
    for (const b of [...lower, ...upper]) {
      for (let x = b.x0 + 6; x < b.x1 - 4; x += 9 + rnd() * 9) {
        const r = 2 + rnd() * 3;
        kk.m(rnd() < 0.5 ? M.rock : M.rockB).rock(x, b.h, b.z1 - 2 - rnd() * 3, r * 1.3, r * 0.8, r, undefined, x + b.h, true);
      }
      for (let z = b.z0 + 8; z < b.z1 - 6; z += 11 + rnd() * 10) {
        const r = 2 + rnd() * 3;
        kk.m(rnd() < 0.5 ? M.rockB : M.rock).rock(b.x1 - 2 - rnd() * 3, b.h, z, r, r * 0.8, r * 1.3, undefined, z + b.h, true);
      }
      kk.m(M.rock).rock(b.x1 - 3, b.h, b.z1 - 3, 5, 3.5, 5, undefined, b.h * 3, true);
    }
    // 山脚大石
    talus(kk, rnd, H.x1 + 1, H.x1 + 8, H.z0 + 30, 10, 0, 3);
    for (let z = H.z0 + 10; z < H.z1; z += 14 + rnd() * 10) {
      const r = 1.5 + rnd() * 2.5;
      kk.m(rnd() < 0.5 ? M.rock : M.rockB).rock(H.x1 + 1 + rnd() * 3, 0, z, r * 1.3, r, r, undefined, z, true);
    }
    for (let z = H.z1 - 10; z < H.z1 + 10; z += 8 + rnd() * 6) {
      const r = 1.5 + rnd() * 2.5;
      kk.m(rnd() < 0.5 ? M.rock : M.rockB).rock(H.x1 - 20 + rnd() * 30, 0, z, r, r * 0.8, r * 1.3, undefined, z, true);
    }
  });
}
