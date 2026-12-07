// 摆件：废料场的压扁汽车、油桶、集装箱、电缆盘、死树、电线杆、卡车、叉车、碎石
import { M } from './palette.js';
import { L } from './layout.js';
import { F_NOLINE, mulberry32 } from './kit.js';

export function buildProps(k, deco) {
  const out = { glows: [], fire: null };
  const rnd = mulberry32(7788);

  // ── 油桶 ──
  for (const [x, z] of L.barrels) {
    const m = [M.rust, M.rustB, M.copper, M.tarp][Math.floor(rnd() * 4)];
    k.group(g => {
      g.m(m).cyl(x, z, 1.9, 0, 4.6, 8, m);
      g.m(M.ironDark).cyl(x, z, 2.0, 1.2, 0.5, 8, M.ironDark);
      g.m(M.ironDark).cyl(x, z, 2.0, 3.1, 0.5, 8, M.ironDark);
      g.m(m).cyl(x, z, 1.9, 4.6, 0.5, 8, m, 1.6);
    });
  }

  // ── 木箱 / 托盘 ──
  for (const [x, z] of L.crates) {
    k.m(M.plank).box(x, z, 5, 5, 0, 4.5, M.plank);
    k.m(M.plankDark).box(x, z + 2.1, 5.1, 0.5, 0.5, 3.5, M.plankDark);
    k.m(M.plankB).box(x, z, 5, 0.4, 4.5, 0.5, M.plankB);
  }
  k.m(M.plankDark).box(88, 34, 9, 7, 0, 1, M.plankDark);       // 托盘
  k.m(M.plankDark).box(88.5, 35, 1, 5, 1, 0.6, M.plankDark);

  // ── 轮胎堆 ──
  for (const [x, z] of L.tires) {
    const y = Math.floor(rnd() * 3) * 1.4;
    k.m(M.rubber).cylX(x - 1.5, x + 1.5, y + 2.2, z, 2.4, 8, M.rubber);
    k.m(M.ironDark).cylX(x - 1.6, x + 1.6, y + 2.2, z, 1.0, 6, M.ironDark);
  }

  // ── 电缆盘 ──
  for (const [x, z, r] of [[78, 46, 4.5], [128, 78, 3.5]]) {
    k.group(g => {
      g.m(M.wood).cylX(x - 2, x + 2, r, z, r, 10, M.wood);
      g.m(M.ironDark).cylX(x - 2.6, x - 1.8, r, z, r + 1, 10, M.ironDark);
      g.m(M.ironDark).cylX(x + 1.8, x + 2.6, r, z, r + 1, 10, M.ironDark);
      g.m(M.coal).cylX(x - 1.8, x + 1.8, r, z, r - 1.4, 10, M.coal);
    });
  }

  // ── 废料场：压扁的汽车、废钢堆 ──
  for (const p of L.scrapPiles) {
    k.m(rnd() < 0.5 ? M.ore : M.rock).rock(p.x, 0, p.z, p.r, p.r * 0.42, p.r * 0.8, rnd() < 0.5 ? M.ore : M.rock, Math.floor(rnd() * 99));
  }
  // 压扁车壳（两辆叠着）
  const shell = (x, z, ry, m) => {
    k.group(g => {
      g.m(m).box(x - 6, z - 2.5, 12, 5, 1.2, 3, m);
      g.m(m).box(x - 4, z - 2, 6, 4, 4.2, 2.4, m);
      g.m(M.glassDark).box(x - 3.4, z - 1.9, 4.8, 3.8, 4.6, 1.6, M.glassDark);
      g.m(M.rubber).cylX(x - 6.5, x - 5.2, 1.6, z - 1.6, 1.8, 6, M.rubber);
      g.m(M.rubber).cylX(x + 5.2, x + 6.5, 1.6, z + 1.6, 1.8, 6, M.rubber);
    });
  };
  shell(88, 86, 0.3, M.rustB);
  shell(90, 84, -0.2, M.rustDark);
  // 发动机缸体 / 钢梁
  k.m(M.ironDark).box(126, 66, 6, 4, 0, 3.4, M.ironDark);
  k.m(M.rust).box(122, 62, 12, 1.6, 3.4, 1.2, M.rust);
  k.m(M.steelB).box(110, 112, 9, 1.4, 0, 1.4, M.steelB);
  k.m(M.steelB).box(110, 112, 9, 1.4, 1.4, 1.4, M.steelB);

  // ── 集装箱 ──
  for (const c of L.containers) {
    k.group(g => {
      const m = c.m === 'tarp' ? M.tarp : M.rustPanel;
      g.m(m).box(c.x, c.z, c.w, c.d, 0, c.h, m);
      for (let x = c.x + 1.5; x < c.x + c.w; x += 2.6) g.m(M.rustDark).box(x, c.z + c.d - 0.4, 1, 0.5, 0.6, c.h - 1.2, M.rustDark);
      g.m(M.ironDark).box(c.x + c.w * 0.5, c.z + c.d, 0.6, 0.5, 0, c.h, M.ironDark);
    });
  }

  // ── 死树 ──
  for (const t of L.deadTrees) {
    const r = mulberry32(t.seed * 131 + 7);
    let px = t.x, pz = t.z, py = 0;
    k.group(g => {
      g.m(M.deadwood);
      // 主干：两三段，带弯曲
      for (let i = 0; i < 3; i++) {
        const nx = px + (r() - 0.5) * 4, nz = pz + (r() - 0.5) * 4, ny = py + t.h / 3;
        g.strut([px, py, pz], [nx, ny, nz], 2.4 - i * 0.5, M.deadwood);
        px = nx; pz = nz; py = ny;
      }
      // 枝
      for (let i = 0; i < 5; i++) {
        const t0 = 0.45 + r() * 0.5;
        const bx = t.x + (px - t.x) * t0, bz = t.z + (pz - t.z) * t0, by = py * t0 + 4;
        const ang = r() * Math.PI * 2, len = 4 + r() * 8;
        g.strut([bx, by, bz], [bx + Math.cos(ang) * len, by + 4 + r() * 7, bz + Math.sin(ang) * len], 1.1, M.deadwood);
      }
      g.f(F_NOLINE).m(M.deadwood);
      for (let i = 0; i < 4; i++) {
        const bx = px + (r() - 0.5) * 10, bz = pz + (r() - 0.5) * 10;
        g.strut([bx, py - 2, bz], [bx + (r() - 0.5) * 6, py + 4, bz + (r() - 0.5) * 6], 0.5, M.deadwood);
      }
      g.f(0);
    });
  }

  // ── 场院里的枯灌木 ──
  for (const [bx, bz, br] of [[-64, 62, 3.4], [-58, 70, 2.6], [148, 96, 3.0], [30, 118, 2.4]]) {
    const r2 = mulberry32(Math.floor(bx * 13 + bz));
    for (let i = 0; i < 5; i++) {
      const px = bx + (r2() - 0.5) * br * 2, pz = bz + (r2() - 0.5) * br;
      k.m(r2() < 0.5 ? M.deadwood : M.dryWeed).rock(px, 0.2, pz, 0.7 + r2() * 1.1, 0.8 + r2() * 1.2, 0.7 + r2(), r2() < 0.5 ? M.deadwood : M.dryWeed, Math.floor(r2() * 99));
    }
  }

  // ── 碎石 / 瓦砾堆 ──
  for (const [x, z] of L.debris) {
    const n = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const px = x + (rnd() - 0.5) * 10, pz = z + (rnd() - 0.5) * 7;
      k.m(rnd() < 0.5 ? M.concreteDark : M.rock).rock(px, 0.4, pz, 1.4 + rnd() * 2.2, 0.9 + rnd() * 1.2, 1.2 + rnd() * 1.6, rnd() < 0.5 ? M.concreteDark : M.rockDark, Math.floor(rnd() * 99));
    }
  }

  // ── 卡车残骸（路边）──
  {
    const x = 44, z = 66;
    k.group(g => {
      g.m(M.rustB).box(x - 4, z - 3, 9, 6, 1.6, 6, M.rustB);          // 车头
      g.m(M.rustDark).box(x + 5, z - 3, 12, 6, 1.6, 7, M.rustDark);   // 货箱
      g.m(M.glassDark).box(x - 4.2, z - 2.4, 1.2, 4.8, 5.2, 2.4, M.glassDark);
      g.m(M.rubber).cylX(x - 3, x - 1.4, 1.6, z - 3, 1.8, 6, M.rubber);
      g.m(M.rubber).cylX(x + 4, x + 5.6, 1.6, z + 3, 1.8, 6, M.rubber);
      g.m(M.ironDark).box(x - 4.4, z + 3, 1.2, 1, 1, 4, M.ironDark);
    });
  }

  // ── 叉车（月台上）──
  {
    const x = 76, z = 12;
    k.group(g => {
      g.m(M.hazard).box(x - 4, z - 2, 8, 4.5, 1.2, 3.6, M.hazard);
      g.m(M.hazardDark).box(x + 1, z - 2.6, 3, 5.6, 2, 3, M.hazardDark);
      g.m(M.ironDark).box(x - 5.5, z - 0.4, 1.2, 1.2, 4.6, 8, M.ironDark);
      g.m(M.ironDark).box(x - 7.6, z - 0.6, 2.4, 0.6, 0.4, 0.6, M.ironDark);
      g.m(M.rubber).cylX(x - 4, x - 2.6, 1.3, z - 2.2, 1.6, 6, M.rubber);
      g.m(M.rubber).cylX(x + 1, x + 2.4, 1.3, z + 2.2, 1.6, 6, M.rubber);
    });
  }

  // ── 电线杆 + 下垂的电线（厂外，前景）──
  const poles = [[-166, 172], [-108, 178], [-46, 182], [18, 186]];
  for (const [x, z] of poles) {
    k.m(M.woodDark).box(x - 1.1, z - 1.1, 2.2, 2.2, 0, 32, M.woodDark);
    k.m(M.wood).box(x - 5, z - 0.8, 10, 1.6, 28, 1.4, M.wood);
  }
  deco.f(F_NOLINE).m(M.ironDark);
  for (let i = 0; i < poles.length - 1; i++) {
    const [x0, z0] = poles[i], [x1, z1] = poles[i + 1];
    for (const off of [-4, 0, 4]) {
      let prev = null;
      for (let s = 0; s <= 8; s++) {
        const t = s / 8;
        const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
        const py = 28.5 - Math.sin(Math.PI * t) * 3.5;
        const wz = pz + off;
        if (prev) deco.strut([prev[0], prev[1], prev[2]], [px, py, wz], 0.35, M.ironDark);
        prev = [px, py, wz];
      }
    }
  }
  deco.f(0);

  // ── 燃烧的油桶（火点）──
  {
    const x = 62, z = 96;
    k.m(M.rustDark).cyl(x, z, 2, 0, 4.6, 8, M.rustDark);
    out.fire = [x, z];
    out.glows.push([x, 5.2, z]);
  }

  return out;
}
