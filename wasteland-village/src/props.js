// 摆件：灯、电线杆、围栏、作物、水井、篝火、复活水晶、废旧车、废料堆、路牌、公告板、枯树、仙人掌、骨头、灌木等
import { M } from './palette.js';
import { CAMPFIRE, CRYSTAL } from './config.js';
import { F_NOLINE, F_EMIT, mulberry32 } from './kit.js';
import { h2 } from './terrain.js';
import { crate, barrel, tires } from './buildings.js';

function hangStreetLamp(k, lights, x, z, dx, dz, y, arm) {
  const cx = x + 0.5, cz = z + 0.5;
  const lx = cx + dx * arm, lz = cz + dz * arm;
  k.box(Math.min(cx, lx) - 0.5, Math.min(cz, lz) - 0.5,
    Math.abs(lx - cx) + 1, Math.abs(lz - cz) + 1, y + 2.5, 1, M.iron);
  k.tbox(lx - 1.5, lz - 1.5, 3, 3, y + 1.5, 1.5, 0.5, 0.5, M.iron);
  k.f(F_EMIT | F_NOLINE).box(lx - 1, lz - 1, 2, 2, y, 1.5, M.streetLamp).f(0);
  lights.push([lx, y + 0.75, lz]);
}

function pole(k, lights, x, z, dx, dz) {
  const h = 22;
  k.group(kk => {
    kk.box(x, z, 1, 1, 0, h, M.woodDark);
    kk.box(x - 3, z, 7, 1, h - 4, 1, M.woodDark);
    kk.box(x - 3, z, 1, 1, h - 3, 2, M.sheet);
    kk.box(x + 3, z, 1, 1, h - 3, 2, M.sheet);
    hangStreetLamp(kk, lights, x, z, dx, dz, h - 8, 6);
  });
}
export function wire(k, a, b, sag = 3) {
  const n = 6;
  let prev = a;
  k.f(F_NOLINE);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t];
    k.ribbon(prev, p, 1, M.iron);
    prev = p;
  }
  k.f(0);
}

function fence(k, x0, z0, x1, z1) {
  const len = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0));
  const n = Math.max(1, Math.round(len / 6));
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + (x1 - x0) * i / n), z = Math.round(z0 + (z1 - z0) * i / n);
    k.box(x, z, 1, 1, 0, 5, M.woodDark);
  }
  for (const y of [2, 4]) k.ribbon([x0 + 0.5, y, z0 + 0.5], [x1 + 0.5, y, z1 + 0.5], 1, M.wood);
}

function crops(k, x0, z0, rows, cols, seed, sp = 5) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const r = rnd(), h0 = rnd(), m0 = rnd(), f0 = rnd(), w0 = rnd();
    if (r < 0.3) continue;
    const x = x0 + j * sp + Math.floor(rnd() * 2), z = z0 + i * sp + Math.floor(rnd() * 2);
    const h = 2 + Math.floor(h0 * 3);
    k.box(x, z, w0 < 0.3 ? 2 : 1, 1, 0, h, m0 < 0.55 ? M.cactusDark : M.bush);
    if (f0 < 0.22) k.box(x, z, 1, 1, h, 1, M.yellow);
  }
}

function cactus(k, x, z, h, seed) {
  k.group(kk => {
    kk.cyl(x, z, 1.7, 0, h, 6, M.cactus);
    kk.cyl(x, z, 1.3, h, 1.2, 6, M.cactus, 0.6);
    if (seed % 2 === 0) {
      kk.box(x + 1.5, z - 0.5, 3, 1, h * 0.45, 1, M.cactus);
      kk.cyl(x + 4, z, 1.1, h * 0.45, h * 0.35, 6, M.cactus);
      kk.f(F_NOLINE).box(x + 3.6, z - 0.4, 1, 1, h * 0.8 + 0.6, 1, M.red).f(0);
    } else {
      kk.box(x - 0.5, z + 1.5, 1, 3, h * 0.3, 1, M.cactus);
      kk.cyl(x, z + 4, 1.1, h * 0.3, h * 0.3, 6, M.cactus);
    }
    if (seed % 3 === 0) {
      kk.box(x - 0.5, z - 3.5, 1, 3, h * 0.55, 1, M.cactusDark);
      kk.cyl(x, z - 3.5, 1, h * 0.55, h * 0.25, 6, M.cactusDark);
    }
  });
}

function deadTree(k, x, z, h, seed) {
  const rnd = mulberry32(seed);
  k.group(kk => {
    kk.tbox(x - 1.5, z - 1.5, 3, 3, 0, h, 0.8, 0.8, M.woodDark);
    kk.f(F_NOLINE);
    let px = x, pz = z, py = h;
    for (let i = 0; i < 5; i++) {
      const len = 3 + rnd() * 5;
      const a = rnd() * 6.283;
      const nx = px + Math.cos(a) * len * 0.7, nz = pz - Math.cos(a) * len * 0.7 + (rnd() - 0.5) * 2, ny = py + len * 0.6;
      kk.ribbon([px, py, pz], [nx, ny, nz], 1, M.woodDark);
      if (rnd() < 0.7) kk.ribbon([nx, ny, nz], [nx + (rnd() - 0.5) * 5, ny + 2 + rnd() * 3, nz + (rnd() - 0.5) * 5], 1, M.woodDark);
      if (rnd() < 0.5) { px = nx; py = ny; pz = nz; }
    }
    kk.f(0);
  });
}

function bones(k, x, z) {
  k.group(kk => {
    kk.f(F_NOLINE);
    kk.ribbon([x, 0.5, z], [x + 9, 0.5, z + 3], 1, M.bone);
    for (let i = 0; i < 4; i++) {
      const bx = x + 1.5 + i * 2, bz = z + i * 0.6;
      kk.ribbon([bx, 0.5, bz + 1.5], [bx + 0.5, 3.5, bz], 1, M.bone);
      kk.ribbon([bx + 0.5, 3.5, bz], [bx, 0.5, bz - 1.5], 1, M.bone);
    }
    kk.ribbon([x + 12, 2, z + 3.5], [x + 14.5, 3.5, z + 2], 1, M.bone);
    kk.f(0);
    kk.octa(x + 11, 1.5, z + 3.5, 1.6, 1.4, 1.3, M.bone);
  });
}

function signpost(k, x, z) {
  k.group(kk => {
    kk.box(x, z, 1, 1, 0, 11, M.woodDark);
    kk.box(x - 1, z - 3, 1, 7, 8, 2, M.woodPale);
    kk.box(x - 3, z - 1, 7, 1, 5, 2, M.wood);
    kk.wallX(x - 1, z - 2, z + 2, 8.5, 9.5, M.red, 1, 0.08);
  });
}

function noticeBoard(k, x, z) {
  k.group(kk => {
    kk.box(x, z, 1, 1, 0, 10, M.woodDark);
    kk.box(x + 9, z, 1, 1, 0, 10, M.woodDark);
    kk.box(x + 1, z, 8, 1, 3, 6, M.woodPale);
    kk.wallZ(z + 1, x + 2, x + 4, 5, 8, M.canvas, 1, 0.08);
    kk.wallZ(z + 1, x + 5, x + 7, 6, 8, M.canvas, 1, 0.08);
    kk.wallZ(z + 1, x + 3, x + 6, 3.5, 5, M.red, 1, 0.08);
    kk.wallZ(z + 1, x + 7, x + 8, 4, 5.5, M.yellow, 1, 0.08);
    kk.shed(x - 1, z - 1, 12, 3, 9, 1.5, 1.5, 0, 0, M.woodDark);
  });
}

function well(k, x, z) {
  k.group(kk => {
    kk.cyl(x, z, 7, 0, 4, 10, M.stone);
    kk.cyl(x, z, 7.3, 2, 0.8, 10, M.stone);
    kk.cyl(x, z, 5.2, 4, 0.06, 10, M.dark);
    kk.cyl(x, z, 4.4, 4.12, 0.06, 10, M.water);
    kk.box(x - 7, z - 0.5, 1, 1, 4, 9, M.woodDark);
    kk.box(x + 6, z - 0.5, 1, 1, 4, 9, M.woodDark);
    kk.box(x - 7, z - 0.5, 14, 1, 12, 1, M.woodDark);
    kk.gable(x - 9, z - 4, 18, 8, 13, 4, 'x', M.wood);
    const q = [[x - 9, 13, z + 4], [x + 9, 13, z + 4], [x + 9, 17, z], [x - 9, 17, z]];
    for (let i = 1; i < 18; i += 3) kk.patch(q, i / 18, 0, (i + 1) / 18, 1, M.woodDark);
    kk.f(F_NOLINE).ribbon([x, 12, z], [x, 5, z], 1, M.canvasDark).f(0);
    kk.cyl(x, z, 1.4, 4.2, 1.8, 6, M.rust);
  });
}

function campfire(k, x, z) {
  k.group(kk => {
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.283 + 0.3;
      kk.rock(x + Math.cos(a) * 5, 0.8, z + Math.sin(a) * 5, 1.4, 1.1, 1.4, M.stone, 300 + i);
    }
    kk.cylX(x - 4, x + 4, 1, z - 1, 1, 6, M.woodDark);
    kk.cylX(x - 3, x + 3, 1.7, z + 1.5, 1, 6, M.woodDark, 0.5);
    kk.cylZ(z - 9, z - 3, x - 10, 1.3, 1.3, 6, M.wood);
    kk.cylZ(z + 2, z + 8, x + 10, 1.3, 1.3, 6, M.wood);
    kk.f(F_NOLINE);
    kk.ribbon([x - 4, 0, z - 3], [x, 10, z], 1, M.iron);
    kk.ribbon([x + 4, 0, z - 3], [x, 10, z], 1, M.iron);
    kk.ribbon([x, 0, z + 5], [x, 10, z], 1, M.iron);
    kk.ribbon([x, 10, z], [x, 7, z], 1, M.iron);
    kk.f(0);
    kk.cyl(x, z, 1.6, 5, 2.2, 6, M.iron);
    crate(kk, x - 16, z - 4, 4, 4, 3, M.wood);
    barrel(kk, x + 14, z - 12, M.rust);
  });
}

function beacon(k, x, y, z) {
  k.group(kk => {
    kk.cyl(x, z, 5, 0, 1, 8, M.stone);
    kk.cyl(x, z, 3.6, 1, 1.5, 8, M.stone);
    kk.cyl(x, z, 2.6, 2.5, 1, 8, M.iron);
    kk.f(F_EMIT).octa(x, y, z, 2.4, 6, 2.4, M.crystal).f(0);
    kk.octa(x - 3.5, 2.5, z + 2.5, 1, 2.5, 1, M.crystal);
    kk.octa(x + 3.5, 2, z - 1.5, 0.9, 2, 0.9, M.crystal);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 6.283 + 0.5;
      const sx = Math.round(x + Math.cos(a) * 9), sz = Math.round(z + Math.sin(a) * 9);
      const h = 3 + (i % 3);
      kk.box(sx - 1, sz - 1, 2, 2, 0, h, M.stone);
      kk.wallZ(sz + 1, sx - 0.5, sx + 0.5, 1, h - 1, M.tealDark, 1, 0.08);
    }
  });
}

function carWreck(k, x, z, m = M.rust) {
  k.group(kk => {
    kk.box(x, z, 7, 14, 1.5, 3, m);
    kk.box(x + 0.5, z + 4, 6, 7, 4.5, 3, M.rustDark);
    kk.wallX(x + 6.5, z + 5, z + 10, 5.5, 7, M.glass, 1, 0.08);
    kk.wallZ(z + 11, x + 1.5, x + 5.5, 5.5, 7, M.glass, 1, 0.08);
    kk.wallZ(z + 4, x + 1.5, x + 5.5, 5.5, 7, M.dark, 1, 0.08);
    kk.box(x, z, 7, 4, 4.5, 0.4, m);
    kk.cylX(x + 6.5, x + 8, 2.2, z + 3, 2.2, 8, M.rubber);
    kk.cylX(x + 6.5, x + 8, 2.2, z + 11, 1.4, 8, M.iron);
    kk.wallZ(z + 14, x + 1, x + 2.5, 2.5, 3.5, M.lamp, 1, 0.08);
    kk.wallZ(z + 14, x + 1, x + 6, 1.5, 2.2, M.iron, 1, 0.08);
    kk.wallZ(z + 14, x + 4.5, x + 6, 2.5, 3.5, M.dark, 1, 0.08);
  });
}

function busWreck(k, x, z) {
  k.group(kk => {
    kk.box(x, z, 12, 28, 1, 5, M.rust);
    kk.box(x, z, 12, 28, 6, 5, M.rustDark);
    kk.box(x - 1, z - 1, 14, 30, 11, 1, M.sheetDark);
    kk.wallX(x + 12, z + 2, z + 26, 6, 10, M.dark, 1, 0.1);
    for (let p = z + 2; p < z + 26; p += 5) kk.wallX(x + 12, p, p + 1, 6, 10, M.sheetDark, 1, 0.16);
    kk.wallZ(z + 28, x + 2, x + 10, 6, 10, M.dark, 1, 0.1);
    kk.wallX(x + 12, z + 2, z + 26, 5, 6, M.yellow, 1, 0.1);
    kk.wallZ(z + 28, x, x + 12, 5, 6, M.yellow, 1, 0.1);
    kk.cylX(x + 11, x + 13, 2.4, z + 6, 2.4, 8, M.rubber);
    kk.cylX(x + 11, x + 12.6, 2.4, z + 22, 1.3, 8, M.iron);
    kk.flat(x + 3, z + 8, 6, 8, 12, M.dark, 0.08);
    kk.box(x + 2, z + 2, 4, 4, 12, 2, M.rust);
    kk.cyl(x + 7, z + 20, 2, 12, 3, 8, M.rustDark);
  });
}

function heap(k, x, z, r, h, seed) {
  const rnd = mulberry32(seed);
  const mats = [M.rust, M.rustDark, M.sheetDark, M.iron, M.wood, M.teal, M.rubber, M.sheet];
  k.group(kk => {
    const n = Math.round(r * 3.4);
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r;
      const s = 2 + Math.floor(rnd() * 3);
      const y = Math.max(0, Math.round((1 - d / r) * h - s * 0.5 + rnd() * 2));
      const px = Math.round(x + Math.cos(a) * d - s / 2), pz = Math.round(z + Math.sin(a) * d - s / 2);
      const m = mats[Math.floor(rnd() * mats.length)];
      if (rnd() < 0.3) kk.cyl(px + s / 2, pz + s / 2, s / 2, y, 2 + Math.floor(rnd() * 2), 6, m);
      else kk.box(px, pz, s, s, y, 1 + Math.floor(rnd() * 3), m);
    }
  });
}

function scarecrow(k, x, z) {
  k.group(kk => {
    kk.box(x, z, 1, 1, 0, 13, M.woodDark);
    kk.box(x - 4, z, 9, 1, 9, 1, M.woodDark);
    kk.box(x - 2, z - 0.5, 5, 2, 6, 5, M.red);
    kk.wallZ(z + 1.5, x - 1, x + 2, 7, 10, M.yellow, 1, 0.08);
    kk.box(x - 1, z - 0.5, 3, 2, 11, 3, M.canvas);
    kk.cyl(x + 0.5, z + 0.5, 3.2, 14, 0.4, 8, M.woodDark);
    kk.cyl(x + 0.5, z + 0.5, 1.6, 14.4, 2, 8, M.woodDark, 1.1);
    kk.f(F_NOLINE);
    kk.ribbon([x - 4, 9, z + 0.5], [x - 5, 6, z + 0.5], 1, M.canvasDark);
    kk.ribbon([x + 5, 9, z + 0.5], [x + 6, 6, z + 0.5], 1, M.canvasDark);
    kk.f(0);
  });
}

function bush(k, x, z, r, seed) {
  k.group(kk => {
    kk.rock(x, r * 0.5, z, r, r * 0.75, r, M.bush, seed);
    if (seed % 3 === 0) kk.rock(x + r, r * 0.3, z + 1, r * 0.6, r * 0.5, r * 0.6, M.cactusDark, seed + 1);
  });
}
function tuft(k, x, z, seed) {
  k.group(kk => {
    kk.f(F_NOLINE);
    kk.ribbon([x, 0, z], [x - 1, 2.5, z + 1], 1, M.bush);
    kk.ribbon([x + 0.5, 0, z], [x + 1, 3, z - 0.5], 1, seed % 2 ? M.bush : M.cactusDark);
    kk.ribbon([x + 1, 0, z + 0.5], [x + 2.5, 2, z + 1], 1, M.yellow);
    kk.f(0);
  });
}

function clothesline(k, x, z, len) {
  k.group(kk => {
    kk.box(x, z, 1, 1, 0, 8, M.woodDark);
    kk.box(x + len, z, 1, 1, 0, 8, M.woodDark);
    kk.f(F_NOLINE).ribbon([x + 0.5, 7.5, z + 0.5], [x + len + 0.5, 7.5, z + 0.5], 1, M.iron).f(0);
    kk.vq(x + 2, z, 3, 4, 3.5, M.red);
    kk.vq(x + 6, z, 3, 4.5, 3, M.canvas);
    kk.vq(x + 9.5, z, 2, 5, 2.5, M.tealCloth);
  });
}

function cart(k, x, z) {
  k.group(kk => {
    kk.box(x, z, 4, 7, 1.5, 2, M.wood);
    kk.wallX(x + 4, z, z + 7, 2.5, 3.5, M.woodDark, 1, 0.08);
    kk.cylX(x + 4, x + 4.8, 1.6, z + 2, 1.6, 8, M.woodDark);
    kk.cylX(x + 4, x + 4.8, 1.6, z + 5.5, 1.6, 8, M.woodDark);
    kk.box(x + 1, z + 1, 2, 2, 3.5, 1.5, M.yellow);
    kk.box(x + 1, z + 4, 2, 2, 3.5, 1, M.bush);
    kk.f(F_NOLINE).ribbon([x + 2, 2.5, z + 7], [x + 2, 0.5, z + 11], 1, M.woodDark).f(0);
  });
}


// 前景摆件：半埋的车壳、大石堆、骨架、断墙——用来收住画面下缘，不让前景空掉
function halfBuriedCar(k, x, z, m) {
  k.group(kk => {
    kk.box(x, z, 16, 8, 0, 5, m);
    kk.tbox(x + 3, z + 1, 9, 6, 5, 4, 2, 1, m);
    kk.box(x + 4, z + 2, 3, 3, 9, 1, M.dark);
    kk.box(x + 10, z + 2, 3, 3, 9, 1, M.dark);
    for (const [wx, wz] of [[x + 2, z - 1], [x + 12, z - 1], [x + 2, z + 7], [x + 12, z + 7]]) {
      kk.cyl(wx + 2, wz + 1, 2, 0, 2, 6, M.rubber);
    }
    // 埋住下半截的沙堆：迎风面高、背风面平
    kk.tbox(x - 2, z - 2, 20, 12, 0, 3, 4, 3, M.sandLight);
    kk.tbox(x - 1, z - 1, 17, 10, 2, 2, 3, 2, M.sand);
    kk.box(x + 5, z + 2, 5, 3, 4, 1, M.rustDark);
  });
}

function rockCluster(k, x, z, n, seed) {
  const rnd = mulberry32(seed);
  k.group(kk => {
    for (let i = 0; i < n; i++) {
      const r = 2 + rnd() * 4;
      const ox = (rnd() - 0.5) * 10, oz = (rnd() - 0.5) * 8;
      kk.rock(x + ox, r * 0.55, z + oz, r, r * (0.7 + rnd() * 0.5), r * (0.7 + rnd() * 0.5),
        rnd() < 0.4 ? M.rockPale : (rnd() < 0.5 ? M.rock : M.rockB), seed + i * 13);
    }
  });
}

function boneStack(k, x, z) {
  k.group(kk => {
    kk.box(x, z, 11, 5, 0, 2, M.bone);
    for (let i = 0; i < 5; i++) {
      const bx = x + 1 + i * 2;
      kk.vq(bx, z + 1, 1, 3 + Math.round(Math.min(i, 4 - i) * 0.6), 6, M.bone, 0.7, 1.0, 0.5);
    }
    kk.box(x + 12, z + 1, 4, 1, 1, 1, M.bone);
    kk.box(x + 13, z + 1, 2, 1, 2, 1, M.bone);
    kk.box(x + 12, z + 2, 1, 1, 2, 1, M.bone);
    kk.box(x + 2, z + 5, 3, 1, 0, 1, M.bone);
  });
}

function brokenWall(k, x, z, len, seed) {
  const rnd = mulberry32(seed);
  k.group(kk => {
    for (let i = 0; i < len; i += 4) {
      const hh = 3 + Math.round(rnd() * 6) + (i > len * 0.6 ? -2 : 0);
      kk.box(x + i, z, Math.min(4, len - i), 4, 0, Math.max(2, hh), M.stone);
      for (let y = 1; y < hh; y += 2) {
        kk.wallZ(z + 4, x + i, x + i + Math.min(4, len - i), y, y + 1, M.joint, 1, 0.07);
      }
    }
    kk.rock(x - 1, 1, z + 1, 2.5, 2, 2.5, M.stone, seed);
    kk.rock(x + len - 1, 0.8, z + 3, 2, 1.6, 2, M.rockB, seed + 3);
  });
}


// 前景大件：半埋巨石与倒下的路牌架，用来压住画面下缘
function bigRock(k, x, z, r, seed) {
  const rnd = mulberry32(seed);
  k.group(kk => {
    kk.rock(x, r * 0.42, z, r, r * 0.75, r * (0.8 + rnd() * 0.4), M.rock, seed);
    kk.rock(x + r * 0.7, r * 0.22, z + r * 0.5, r * 0.55, r * 0.5, r * 0.6, M.rockB, seed + 1);
    kk.tbox(x - r * 1.2, z - r * 1.1, r * 2.6, r * 1.6, 0, 2, 3, 3, M.sand);
  });
}

function fallenSign(k, x, z) {
  k.group(kk => {
    kk.box(x, z, 3, 3, 0, 2, M.iron);
    kk.cylZ(z + 3, x + 1, 1, 2, 12, 6, M.rust);
    kk.cylZ(z + 13, x + 1 + 6, 1, 2, 10, 6, M.rust);
    kk.box(x + 5, z + 16, 12, 1, 1, 6, M.sheet);
    kk.box(x + 6, z + 16, 9, 1, 3, 1, M.rustDark);
  });
}

export function buildProps(k, gp) {
  const streetLamps = [];
  well(k, 135, 135);
  campfire(k, ...CAMPFIRE);
  beacon(k, ...CRYSTAL);

  // 路灯的挑臂朝向各自的路面。
  for (const [x, z, dx, dz] of [
    [184, 127, 0, 1], [204, 143, 0, -1], [236, 127, 0, 1], [292, 143, 0, -1],
    [127, 172, 1, 0], [143, 204, -1, 0], [127, 240, 1, 0], [143, 296, -1, 0],
  ]) {
    k.group(kk => {
      kk.box(x, z, 1, 1, 0, 13, M.iron);
      hangStreetLamp(kk, streetLamps, x, z, dx, dz, 9, 4);
    });
  }

  // 电线杆与电线
  const farmJunction = [146.5, 19, 190];
  for (const x of [176, 232, 288]) pole(k, streetLamps, x, 146, 0, -1);
  wire(k, [176, 19, 146.5], [232, 19, 146.5], 3);
  wire(k, [232, 19, 146.5], [288, 19, 146.5], 3);
  wire(k, [176, 19, 146.5], farmJunction, 2);
  for (const z of [190, 246]) pole(k, streetLamps, 146, z, -1, 0);
  wire(k, farmJunction, [146.5, 19, 246], 3);
  wire(k, farmJunction, [101, 22, 168], 2);

  // 农田：围栏、作物、稻草人、手推车
  k.group(kk => {
    fence(kk, 38, 203, 112, 203);
    fence(kk, 112, 203, 112, 227);
    fence(kk, 112, 237, 112, 262);
    fence(kk, 38, 203, 38, 262);
    fence(kk, 38, 262, 66, 262);
    fence(kk, 84, 262, 112, 262);
  });
  k.group(kk => crops(kk, 44, 209, 10, 13, 909));
  scarecrow(k, 75, 232);
  cart(k, 116, 240);

  // 集市杂物
  crate(k, 184, 118, 4, 4, 4);
  barrel(k, 187, 110, M.teal);
  crate(k, 184, 96, 5, 5, 3, M.wood);
  barrel(k, 188, 90, M.rust);

  // 路牌、公告板
  signpost(k, 163, 163);
  noticeBoard(k, 150, 116);

  // 废旧汽车、废料场
  carWreck(k, 6, 164);
  carWreck(k, 284, 98, M.teal);
  busWreck(k, 243, 68);
  tires(k, 228, 98, 3);
  tires(k, 232, 102, 2);
  tires(k, 270, 104, 4);
  heap(k, 262, 58, 8, 6, 11);
  heap(k, 292, 80, 7, 5, 12);
  heap(k, 304, 60, 8, 7, 13);
  heap(k, 234, 54, 6, 4, 14);
  heap(k, 274, 34, 5, 4, 15);
  // 废料场吊架
  k.group(kk => {
    kk.box(296, 96, 2, 2, 0, 20, M.iron);
    kk.box(296, 96, 14, 1, 19, 1, M.iron);
    kk.f(F_NOLINE).ribbon([308.5, 19, 96.5], [308.5, 11, 96.5], 1, M.iron).f(0);
    kk.box(307, 95, 3, 3, 9, 2.5, M.rust);
    kk.f(F_NOLINE).ribbon([297, 20, 96.5], [308, 20, 96.5], 1, M.iron).f(0);
  });

  // 晾衣绳、营地杂物
  clothesline(k, 198, 222, 13);
  crate(k, 196, 190, 4, 4, 4, M.wood);
  barrel(k, 222, 204, M.teal);
  bones(k, 172, 190);
  bones(k, 246, 160);

  // 仙人掌、枯树、大石
  for (const [x, z, h, s] of [[16, 232, 11, 2], [30, 268, 9, 3], [24, 128, 12, 4], [118, 268, 10, 5], [150, 292, 8, 6], [300, 160, 12, 7], [330, 196, 9, 8], [352, 150, 11, 9], [160, 20, 9, 10], [128, 28, 10, 11], [240, 10, 8, 12], [62, 112, 7, 13]]) cactus(k, x, z, h, s);
  for (const [x, z, h, s] of [[100, 198, 12, 1], [300, 130, 13, 2], [40, 140, 11, 3], [190, 40, 12, 4], [140, 300, 10, 5], [340, 96, 12, 6], [70, 60, 9, 7]]) deadTree(k, x, z, h, s);
  for (const [x, z, r, s] of [[70, 132, 5, 1], [100, 146, 4, 2], [172, 168, 5, 3], [240, 152, 6, 4], [282, 150, 5, 5], [350, 122, 7, 6], [20, 200, 5, 7], [55, 284, 5, 8], [180, 284, 6, 9], [120, 62, 5, 10], [170, 52, 4, 11], [62, 100, 4, 12], [34, 112, 5, 13], [310, 220, 6, 14], [268, 176, 5, 15]]) {
    k.group(kk => {
      kk.rock(x, r * 0.45, z, r, r * 0.8, r * 0.85, s % 2 ? M.rock : M.rockPale, 500 + s);
      kk.rock(x + r * 0.8, r * 0.25, z + r * 0.5, r * 0.5, r * 0.45, r * 0.5, M.rockB, 600 + s);
    });
  }

  // 荒漠散布：草丛 / 灌木 / 小石（避开道路、广场、建筑）
  const open = new Set([M.sand, M.sandLight, M.sandDark, M.sandFar, M.cracked, M.crackLine]);

  // 前景收边：车壳、石堆、骨架、断墙（位置按屏幕下缘留白挑的）
  halfBuriedCar(k, 164, 308, M.rust);
  rockCluster(k, 198, 318, 4, 511);
  boneStack(k, 232, 296);
  brokenWall(k, 140, 276, 14, 601);
  rockCluster(k, 118, 330, 3, 517);
  bigRock(k, 150, 330, 7, 701);
  bigRock(k, 255, 250, 6, 703);
  fallenSign(k, 228, 292);

  const keepOut = [[90, 60, 150, 120], [50, 146, 106, 196], [14, 40, 52, 100], [200, 14, 232, 46], [160, 86, 200, 132], [168, 170, 244, 252], [250, 120, 272, 150], [36, 200, 114, 264], [100, 270, 258, 352]];
  const rnd = mulberry32(4242);
  let placed = 0;
  for (let n = 0; n < 4000 && placed < 260; n++) {
    const x = Math.floor(rnd() * 520) - 60, z = Math.floor(rnd() * 520) - 60;
    if (x + z < 30) continue;
    if (keepOut.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d)) continue;
    if (!open.has(gp.get(x, z))) continue;
    const r = rnd();
    if (r < 0.62) tuft(k, x, z, n);
    else if (r < 0.87) bush(k, x + 0.5, z + 0.5, 1.5 + rnd() * 1.8, n);
    else k.group(kk => kk.rock(x + 0.5, 1, z + 0.5, 1.5 + rnd() * 2, 1 + rnd() * 1.6, 1.5 + rnd() * 2, rnd() < 0.5 ? M.rock : M.rockPale, n));
    placed++;
  }
  return streetLamps;
}
