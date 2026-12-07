// 地面：一张 512×512 的「材质索引图」，每个贴图像素 = 1 个地面像素 = 屏幕上 2×1 的菱形。
// 沥青场院、混凝土台面、土路、铁轨碎石、死水洼、油污、裂缝、杂草都在这里画，不需要几何体。
import { fbm } from './ground.js';
import { speckle, dustPatch, denoise } from '../../tools/groundkit.mjs';
import { mulberry32 } from './kit.js';
import { M } from './palette.js';
import { L } from './layout.js';

const rnd = mulberry32(20261206);

// 手画裂缝：从 (x,z) 出发，带抖动的折线
function crack(gp, x, z, len, dir, m, seed) {
  const r = mulberry32(seed);
  let a = dir;
  for (let i = 0; i < len; i++) {
    gp.set(x, z, m);
    if (r() < 0.5) gp.set(x + 1, z, m);
    if (r() < 0.3) gp.set(x, z + 1, m);
    a += (r() - 0.5) * 0.9;
    x += Math.round(Math.cos(a));
    z += Math.round(Math.sin(a));
    if (r() < 0.1) { x += Math.round(Math.cos(a + 1.4)); z += Math.round(Math.sin(a + 1.4)); gp.set(x, z, m); }
  }
}

// 椭圆水洼：外圈湿边 → 浅水 → 深水
function puddle(gp, p) {
  const rx = p.rx, rz = p.rz;
  for (let j = -rz - 3; j <= rz + 3; j++) for (let i = -rx - 3; i <= rx + 3; i++) {
    const d = (i / rx) ** 2 + (j / rz) ** 2;
    const x = p.x + i, z = p.z + j;
    if (d <= 0.72) gp.set(x, z, d < 0.42 ? M.puddleDeep : M.puddle);
    else if (d <= 1.0) gp.set(x, z, M.puddle);
    else if (d <= 1.18) gp.set(x, z, M.concreteDark);       // 湿边
    else if (d <= 1.3 && rnd() < 0.4) gp.set(x, z, M.oil);
  }
  // 水面高光：几粒更冷的反光
  for (let i = 0; i < 5; i++) gp.set(p.x + Math.round((rnd() - 0.5) * rx * 1.3), p.z + Math.round((rnd() - 0.3) * rz * 1.2), M.glass);
}

export function paintGround(gp) {
  // ── 1. 全图底色：干土 / 碎石 / 枯草 ──
  gp.rect(gp.x0, gp.z0, gp.n, gp.n, (x, z) => {
    const n = fbm(x * 0.032, z * 0.032, 1);
    const f = fbm(x * 0.19, z * 0.19, 5);
    if (n > 0.62) return f > 0.55 ? M.dirt : M.earth;
    if (n > 0.44) return f > 0.6 ? M.gravel : M.earth;
    if (n < 0.34 && f > 0.52) return f > 0.8 ? M.dryWeed : M.dryGrass;
    return M.gravel;
  });
  // 场外枯草团：一条条顺着风倒伏
  for (let i = 0; i < 820; i++) {
    const x = gp.x0 + rnd() * gp.n, z = gp.z0 + rnd() * gp.n;
    const n = 2 + Math.floor(rnd() * 5);
    for (let j = 0; j < n; j++) gp.set(x + j * 0.6, z + (rnd() < 0.3 ? 1 : 0), rnd() < 0.55 ? M.dryGrass : M.dryWeed);
  }

  // ── 2. 围墙内的沥青场院 ──
  const f = L.fence;
  gp.rect(f.x0, f.z0, f.x1 - f.x0, f.z1 - f.z0, (x, z) => {
    // 边缘啃出毛边，让沥青和土面咬合
    const e = Math.min(x - f.x0, f.x1 - x, z - f.z0, f.z1 - z);
    const edge = fbm(x * 0.09, z * 0.09, 31);
    if (e < 8 && edge < 0.42 + e * 0.02) return fbm(x * 0.15, z * 0.15, 12) > 0.5 ? M.dirt : M.gravel;
    const a = fbm(x * 0.055, z * 0.055, 7);
    const b = fbm(x * 0.28, z * 0.28, 19);
    if (b > 0.68) return M.asphaltB;
    if (b < 0.33) return M.asphalt;
    return a > 0.56 ? M.asphaltB : M.asphalt;
  });
  // 场院上的浮土 / 风积尘：成团铺开，不撒单像素
  for (let i = 0; i < 46; i++) {
    const x = f.x0 + 20 + rnd() * (f.x1 - f.x0 - 40);
    const z = f.z0 + 20 + rnd() * (f.z1 - f.z0 - 40);
    dustPatch(gp, {
      x, z, rx: 5 + rnd() * 16, fbm, rnd, seed: 300 + i * 7,
      pick: () => (rnd() < 0.55 ? M.dust : M.chips),
    });
  }

  // ── 3. 混凝土台面 ──
  const slabs = [
    { x0: -160, z0: -54, x1: -26, z1: 44 },     // 主厂房 + 锅炉房
    { x0: -12, z0: -92, x1: 66, z1: -30 },      // 料仓
    { x0: 4, z0: -164, x1: 72, z1: -88 },       // 冷却塔
    { x0: 50, z0: -42, x1: 138, z1: 26 },       // 仓库 / 月台
    { x0: -104, z0: 30, x1: -64, z1: 136 },     // 铁路装卸区
  ];
  for (const s of slabs) {
    gp.rect(s.x0, s.z0, s.x1 - s.x0, s.z1 - s.z0, (x, z) => {
      const n = fbm(x * 0.15, z * 0.15, 3);
      const joint = x === s.x0 || z === s.z0 || x === s.x1 - 1 || z === s.z1 - 1 || x % 14 === 0 || z % 14 === 0;
      if (joint) return rnd() < 0.7 ? M.concreteDark : M.concreteB;
      if (n > 0.68) return M.concreteB;
      if (n < 0.32) return M.concrete;
      return M.concrete;
    });
    // 板缝旁的崩角与污渍（两像素一撮，别撒单点）
    for (let i = 0; i < 34; i++) {
      const x = s.x0 + rnd() * (s.x1 - s.x0), z = s.z0 + rnd() * (s.z1 - s.z0);
      const m = rnd() < 0.5 ? M.concreteDark : M.oil;
      gp.set(x, z, m);
      if (rnd() < 0.8) gp.set(x + 1, z, m);
    }
  }

  // ── 4. 路：碎石与压实的土 ──
  const r = L.road;
  gp.rect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0, (x, z) => {
    const u = (x - r.x0) / (r.x1 - r.x0);
    const wheel = Math.abs(u - 0.26) < 0.08 || Math.abs(u - 0.74) < 0.08;
    const n = fbm(x * 0.17, z * 0.17, 9);
    if (wheel) return n > 0.62 ? M.dirt : M.earth;
    if (n > 0.58) return M.dust;
    return M.dirt;
  });
  const rb = L.roadB;
  gp.rect(rb.x0, rb.z0, rb.x1 - rb.x0, rb.z1 - rb.z0, (x, z) => {
    const c = Math.abs(z - (rb.z0 + rb.z1) / 2);
    return c < 3 ? M.earth : (fbm(x * 0.2, z * 0.2, 4) > 0.5 ? M.dust : M.dirt);
  });
  // 门口外延伸的土路 + 车辙
  gp.rect(-8, 160, 38, 60, (x, z) => (fbm(x * 0.13, z * 0.13, 4) > 0.5 ? M.dirt : M.earth));
  for (let z = 140; z < 220; z++) {
    gp.set(2 + Math.round(Math.sin(z * 0.2)), z, M.earth);
    gp.set(24 + Math.round(Math.sin(z * 0.2 + 1)), z, M.earth);
  }

  // ── 5. 铁轨碎石道床 ──
  const rail = L.rail;
  gp.rect(rail.x - 8, rail.z0, 16, rail.z1 - rail.z0, (x, z) => {
    const n = fbm(x * 0.3, z * 0.3, 15);
    if (n > 0.58) return M.stoneDark;
    return n > 0.4 ? M.gravel : M.stone;
  });
  // 道床边的煤渣
  for (let i = 0; i < 160; i++) gp.set(rail.x + (rnd() - 0.5) * 22, rail.z0 + rnd() * (rail.z1 - rail.z0), M.coal);

  // ── 6. 死水洼 ──
  for (const p of L.puddles) puddle(gp, p);

  // ── 7. 油污 / 煤灰 ──
  for (let i = 0; i < 30; i++) {
    const x = f.x0 + 20 + rnd() * (f.x1 - f.x0 - 40);
    const z = f.z0 + 20 + rnd() * (f.z1 - f.z0 - 40);
    const rr = 2 + rnd() * 7;
    for (let j = -rr; j <= rr; j++) for (let k = -Math.round(rr * 0.6); k <= Math.round(rr * 0.6); k++) {
      if ((j / rr) ** 2 + (k / (rr * 0.6)) ** 2 > 1) continue;
      if (rnd() < 0.78) gp.set(x + j, z + k, rnd() < 0.3 ? M.oil : M.soot);
    }
    if (rnd() < 0.5) for (let j = 0; j < 6; j++) gp.set(x + rnd() * 10 - 5, z + rnd() * 10 - 5, M.oil);
  }
  // 废料场的铁锈渗流
  for (let i = 0; i < 26; i++) {
    const x = 74 + rnd() * 76, z = 52 + rnd() * 66;
    for (let j = 0; j < 4 + rnd() * 10; j++) gp.set(x + j * 0.5, z + (rnd() - 0.2) * j, M.rustDark);
  }

  // ── 8. 裂缝 ──
  const seeds = [11, 22, 33, 44, 55, 66, 77, 88];
  seeds.forEach((s, i) => {
    const x = -150 + rnd() * 300, z = -140 + rnd() * 280;
    crack(gp, x, z, 14 + rnd() * 34, rnd() * 6.28, M.asphaltB, s);
    if (i < 5) crack(gp, x + 4, z - 3, 10 + rnd() * 18, rnd() * 6.28, M.oil, s + 100);
  });

  // ── 9. 墙根积灰 ──
  const sootEdge = (s, pad = 3, m = M.soot) => {
    for (let x = s.x0 - pad; x <= s.x1 + pad; x++) { gp.set(x, s.z0 - pad, m); gp.set(x, s.z1 + pad, m); }
    for (let z = s.z0 - pad; z <= s.z1 + pad; z++) { gp.set(s.x0 - pad, z, m); gp.set(s.x1 + pad, z, m); }
  };
  sootEdge(L.hall, 4);
  sootEdge(L.warehouse, 3);
  sootEdge(L.boiler, 3);
  sootEdge(L.guard, 2);

  // ── 10. 碎石 / 煤渣 / 小垃圾 ──
  // 碎石：成撮、偏暗；亮石子只占少数，避免满屏芝麻点
  speckle(gp, {
    count: 380, x0: f.x0, z0: f.z0, x1: f.x1, z1: f.z1, rnd,
    pick: t => (t < 0.46 ? M.chips : t < 0.68 ? M.stoneDark : t < 0.86 ? M.coal : t < 0.96 ? M.concreteDark : M.gravel),
  });
  for (const [x, z] of L.debris) {
    for (let i = 0; i < 26; i++) {
      const px = Math.round(x + (rnd() - 0.5) * 16);
      const pz = Math.round(z + (rnd() - 0.5) * 10);
      const m = rnd() < 0.5 ? M.stoneDark : M.concreteDark;
      gp.set(px, pz, m); gp.set(px + 1, pz, m);
    }
  }

  // ── 11. 杂草：沿墙根、围栏、裂缝 ──
  for (const [x, z] of L.weeds) {
    const n = 10 + Math.floor(rnd() * 20);
    for (let i = 0; i < n; i++) {
      const px = Math.round(x + (rnd() - 0.5) * 22);
      const pz = Math.round(z + (rnd() - 0.5) * 12);
      if (rnd() < 0.5) gp.set(px, pz, M.dryWeed); else gp.set(px, pz, M.dryGrass);
      if (rnd() < 0.4) gp.set(px + 1, pz, M.dryGrass);
    }
  }
  for (let x = f.x0; x < f.x1; x += 2) {
    if (rnd() < 0.6) gp.set(x + Math.round(rnd()), f.z1 + 1 + Math.round(rnd() * 3), M.dryWeed);
    if (rnd() < 0.4) gp.set(x + Math.round(rnd()), f.z0 - 1 - Math.round(rnd() * 2), M.dryGrass);
  }
  for (let z = f.z0; z < f.z1; z += 2) {
    if (rnd() < 0.5) gp.set(f.x0 - 1 - Math.round(rnd() * 2), z, M.dryWeed);
    if (rnd() < 0.45) gp.set(f.x1 + 1 + Math.round(rnd() * 2), z, M.dryGrass);
  }

  // ── 12. 轮胎印 / 刹车痕 ──
  for (let i = 0; i < 8; i++) {
    const x = -10 + rnd() * 120, z = 60 + rnd() * 80;
    const a = rnd() * Math.PI, len = 14 + rnd() * 26;
    for (let j = 0; j < len; j++) {
      const px = x + Math.cos(a) * j, pz = z + Math.sin(a) * j;
      gp.set(px, pz, M.oil); gp.set(px + Math.cos(a + 1.57) * 3, pz + Math.sin(a + 1.57) * 3, M.oil);
    }
  }

  // ── 13. 褪色的标线 ──
  for (let z = 96; z < 126; z += 9) {
    for (const [x, y] of [[6, 0], [7, 0], [16, 0], [17, 0]]) {
      gp.set(x, z + y, M.roadMark); gp.set(x, z + y + 1, M.roadMark);
    }
  }
  for (let z = 64; z < 132; z += 12) for (let i = 0; i < 5; i++) gp.set(11, z + i, M.roadMark);
  // 仓库前的装卸区边线（断得很厉害）
  for (let x = 54; x < 136; x += 2) if (rnd() < 0.55) { gp.set(x, 24, M.roadMark); gp.set(x, 25, M.roadMark); }

  // 清掉单像素孤岛（碎片、石子、污点），留下一撮一撮的质感而不是芝麻点
  denoise(gp, 2);
}
