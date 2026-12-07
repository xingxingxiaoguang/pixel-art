// 建筑：主屋、工坊、水塔、瞭望塔、巴士屋、风车塔、帐篷、集市摊位、村口拱门
import { M } from './palette.js';
import { F_NOLINE, F_EMIT } from './kit.js';

// 墙面窗：框 + 玻璃（亮窗自发光）+ 十字窗棂
const GLASS_LIFT = 0.16;

export function winZ(k, z, x, y, w, h, lit, lights) {
  k.wallZ(z, x - 1, x + w + 1, y - 1, y + h + 1, M.woodDark, 1, 0.1);
  if (lit) {
    k.f(F_EMIT);
    lights?.push([x + w / 2, y + h / 2, z + GLASS_LIFT, 'z']);
  }
  k.wallZ(z, x, x + w, y, y + h, lit ? M.windowLit : M.glass, 1, GLASS_LIFT);
  k.f(0);
  k.wallZ(z, x + (w >> 1), x + (w >> 1) + 1, y, y + h, M.woodDark, 1, 0.22);
  k.wallZ(z, x, x + w, y + (h >> 1), y + (h >> 1) + 1, M.woodDark, 1, 0.22);
}
export function winX(k, x, z, y, w, h, lit, lights) {
  k.wallX(x, z - 1, z + w + 1, y - 1, y + h + 1, M.woodDark, 1, 0.1);
  if (lit) {
    k.f(F_EMIT);
    lights?.push([x + GLASS_LIFT, y + h / 2, z + w / 2, 'x']);
  }
  k.wallX(x, z, z + w, y, y + h, lit ? M.windowLit : M.glass, 1, GLASS_LIFT);
  k.f(0);
  k.wallX(x, z + (w >> 1), z + (w >> 1) + 1, y, y + h, M.woodDark, 1, 0.22);
  k.wallX(x, z, z + w, y + (h >> 1), y + (h >> 1) + 1, M.woodDark, 1, 0.22);
}

// 坡面四边形（配合 gable 使用）：u 沿屋檐，v 从檐口到屋脊；front 为朝向相机/受光的一面
export function slopeQuad(x, z, w, d, y, h, axis) {
  const x1 = x + w, z1 = z + d, yr = y + h;
  if (axis === 'x') {
    const zm = z + d / 2;
    return { front: [[x, y, z1], [x1, y, z1], [x1, yr, zm], [x, yr, zm]], back: [[x1, y, z], [x, y, z], [x, yr, zm], [x1, yr, zm]] };
  }
  const xm = x + w / 2;
  return { front: [[x1, y, z1], [x1, y, z], [xm, yr, z], [xm, yr, z1]], back: null };
}

export function crate(k, x, z, w, d, h, m = M.woodPale) {
  k.box(x, z, w, d, 0, h, m);
  k.wallZ(z + d, x, x + w, h - 1, h, M.woodDark, 1, 0.08);
  k.wallX(x + w, z, z + d, h - 1, h, M.woodDark, 1, 0.08);
  k.wallZ(z + d, x, x + 1, 0, h, M.woodDark, 1, 0.08);
  k.wallX(x + w, z + d - 1, z + d, 0, h, M.woodDark, 1, 0.08);
}
export function barrel(k, x, z, m = M.rust, y = 0) {
  k.cyl(x, z, 2, y, 4, 8, m);
  k.cyl(x, z, 2.2, y + 1.5, 0.7, 8, M.rustDark);
  k.cyl(x, z, 1.5, y + 4, 0.12, 8, M.iron);
}
export function tires(k, x, z, n) {
  for (let i = 0; i < n; i++) k.cyl(x + (i % 2), z, 2.6, i * 1.5, 1.5, 8, M.rubber);
  k.cyl(x + ((n - 1) % 2), z, 1.2, n * 1.5, 0.08, 8, M.dark);
}
export function ladder(k, x, z, y0, y1, w = 4, m = M.iron) {
  k.ladder(x, z, y0, y1, w, m, { rung: M.ironDark });
}

// ── 主屋 ──
function mainHall(k, windowLights) {
  k.tag('house');
  k.group(kk => {
    kk.box(95, 65, 50, 44, 0, 1, M.concreteB);
    kk.box(96, 66, 48, 42, 1, 17, M.sheet);
    // 南立面：墙板 + 竖向压型缝 + 门/窗，一次声明
    const face = kk.wallWithOpenings('z', 108, 96, 144, 1, 17, M.sheet, [
      { at: 116, w: 8, y: 0, h: 13, kind: 'door', fill: M.dark, frame: M.woodDark, knobMat: M.yellow, inner: M.wood },
      { at: 102, w: 7, y: 7, h: 6, kind: 'window', glass: M.windowLit, frame: M.woodDark },
      { at: 130, w: 7, y: 7, h: 6, kind: 'window', glass: M.windowLit, frame: M.woodDark },
    ], { seams: { step: 4, mat: M.sheetDark, from: 3 }, skirt: { h: 3, mat: M.rustDark } });
    for (const o of face) if (o.kind === 'window') windowLights.push([(o._px[0] + o._px[1]) / 2, (o._px[2] + o._px[3]) / 2, 108.3, 'z']);
    winX(kk, 144, 82, 8, 6, 6, true, windowLights);
    // 墙面招牌
    kk.wallZ(108, 125, 129, 5, 13, M.red, 1, 0.1);
    kk.wallZ(108, 126, 128, 8, 10, M.yellow, 1, 0.16);
    // 侧面：空调外机、管道
    kk.box(144, 94, 3, 5, 9, 4, M.sheetDark);
    kk.wallX(147, 95, 98, 10, 12, M.iron, 1, 0.08);
    kk.box(144, 70, 1, 1, 1, 17, M.iron);
    // 屋顶
    kk.gable(94, 64, 52, 46, 18, 15, 'x', M.rust, M.rustDark, M.sheet);
    const q = slopeQuad(94, 64, 52, 46, 18, 15, 'x');
    for (let i = 2; i < 52; i += 4) kk.patch(q.front, i / 52, 0, (i + 1) / 52, 1, M.rustDark);
    kk.patch(q.front, 8 / 52, 0.22, 21 / 52, 0.6, M.sheet, 0.12);
    kk.patch(q.front, 31 / 52, 0.08, 41 / 52, 0.4, M.teal, 0.12);
    kk.patch(q.front, 44 / 52, 0.5, 47 / 52, 0.7, M.dark, 0.12);
    kk.patch(q.front, 0, 0.93, 1, 1, M.rustDark, 0.12);
    kk.patch(q.back, 0, 0.9, 1, 1, M.rustDark, 0.12);
    kk.wallX(146, 84, 90, 22, 27, M.iron, 1, 0.1);          // 山墙通风口
    // 烟囱
    kk.box(130, 73, 5, 5, 20, 15, M.sheetDark);
    kk.box(129, 72, 7, 7, 35, 1, M.iron);
    // 天线
    kk.box(101, 86, 1, 1, 30, 18, M.iron);
    kk.f(F_NOLINE);
    kk.ribbon([98, 42, 89], [105, 42, 82], 1, M.iron);
    kk.ribbon([99, 45, 88], [104, 45, 83], 1, M.iron);
    kk.f(0);
    // 门廊
    kk.box(112, 108, 16, 7, 0, 1, M.wood);
    kk.stairs(112, 115, 16, 3, 0.6, 1.6, M.woodDark, { tread: M.wood });
    kk.box(113, 113, 1, 1, 1, 11, M.woodDark);
    kk.box(126, 113, 1, 1, 1, 11, M.woodDark);
    kk.shed(111, 108, 18, 7, 12, 3, 3, 0, 0, M.canvas);
    const pq = [[111, 12, 115], [129, 12, 115], [129, 15, 108], [111, 15, 108]];
    for (let i = 0; i < 18; i += 4) kk.patch(pq, i / 18, 0, (i + 2) / 18, 1, M.red, 0.1);
    kk.f(F_EMIT).box(119, 114, 2, 2, 8, 3, M.lamp).f(0);
    kk.ribbon([120, 12, 115], [120, 11, 115], 1, M.iron);
    // 墙边杂物
    crate(kk, 148, 103, 5, 5, 5);
    barrel(kk, 151, 95, M.teal);
    barrel(kk, 150, 88, M.rust);
    crate(kk, 149, 78, 4, 4, 3, M.wood);
  });
}

// ── 工坊 ──
function workshop(k) {
  k.tag('workshop');
  k.group(kk => {
    kk.box(55, 151, 46, 40, 0, 1, M.concreteB);
    kk.box(56, 152, 44, 38, 1, 12, M.sheetDark);
    // 卷帘门（+x 面）
    kk.wallX(100, 160, 176, 1, 11, M.teal, 1, 0.1);
    for (const y of [3, 5, 7, 9]) kk.wallX(100, 160, 176, y, y + 1, M.tealDark, 1, 0.16);
    kk.wallX(100, 159, 160, 1, 12, M.iron, 1, 0.16);
    kk.wallX(100, 176, 177, 1, 12, M.iron, 1, 0.16);
    kk.wallX(100, 159, 177, 11, 12, M.iron, 1, 0.16);
    kk.wallX(100, 167, 169, 2, 3, M.yellow, 1, 0.22);
    winX(kk, 100, 181, 6, 5, 4, false);
    // +z 面：侧门、窗、警示条
    kk.wallWithOpenings('z', 190, 56, 100, 1, 11, M.sheetDark, [
      { at: 62, w: 6, y: 0, h: 9, kind: 'door', fill: M.wood, frame: M.woodDark, knobMat: M.yellow },
      { at: 78, w: 10, y: 5, h: 5, kind: 'window', glass: M.glass, frame: M.woodDark },
    ]);
    for (let x = 56; x < 100; x += 4) kk.wallZ(190, x, x + 2, 11, 12, M.yellow, 1, 0.1);
    kk.box(58, 190, 1, 1, 1, 12, M.iron);
    for (let z = 156; z < 190; z += 5) kk.wallX(100, z, z + 1, 1, 13, M.iron, 1, 0.08);
    // 屋顶
    kk.box(54, 150, 48, 42, 13, 1, M.concrete);
    kk.box(54, 191, 48, 1, 14, 1, M.concreteB);
    kk.box(101, 150, 1, 42, 14, 1, M.concreteB);
    kk.cyl(64, 160, 4, 14, 5, 8, M.rust);
    kk.cyl(64, 160, 4.3, 16, 0.7, 8, M.rustDark);
    kk.cyl(64, 160, 4.2, 19, 1.2, 8, M.sheet, 1.2);
    kk.box(84, 156, 7, 5, 14, 3, M.sheetDark);
    kk.wallZ(161, 85, 90, 15, 16, M.iron, 1, 0.08);
    kk.cyl(92, 182, 1, 14, 4, 6, M.iron);
    kk.cyl(92, 182, 1.8, 18, 0.6, 6, M.iron);
    kk.cyl(74, 178, 3, 14, 1, 8, M.sheet, 0.5);
    kk.box(70, 168, 5, 5, 14, 1, M.wood);
    // 屋顶招牌
    kk.box(100, 157, 1, 1, 14, 7, M.iron);
    kk.box(100, 178, 1, 1, 14, 7, M.iron);
    kk.box(100, 157, 1, 22, 20, 7, M.woodPale);
    kk.wallX(101, 158, 178, 21, 26, M.red, 1, 0.1);
    kk.wallX(101, 160, 176, 22, 23, M.yellow, 1, 0.16);
    kk.wallX(101, 163, 173, 24, 25, M.yellow, 1, 0.16);
    // 室外工作台与杂物
    kk.box(101, 180, 5, 8, 0, 3, M.wood);
    kk.box(102, 182, 2, 2, 3, 1.5, M.iron);
    kk.box(102, 185, 3, 1, 3, 0.6, M.rust);
    tires(kk, 103, 149, 3);
    barrel(kk, 96, 195, M.rust);
    barrel(kk, 90, 196, M.teal);
    crate(kk, 74, 193, 5, 5, 4, M.wood);
  });
}

// ── 水塔 ──
function waterTower(k, cx, cz) {
  k.tag('waterTower');
  k.group(kk => {
    for (const [dx, dz] of [[-7, -7], [6, -7], [6, 6], [-7, 6]]) kk.box(cx + dx, cz + dz, 2, 2, 0, 26, M.iron);
    kk.f(F_NOLINE);
    const fz = cz + 7, fx = cx + 7;
    kk.ribbon([cx - 6, 2, fz], [cx + 6, 13, fz], 1, M.iron);
    kk.ribbon([cx + 6, 13, fz], [cx - 6, 24, fz], 1, M.iron);
    kk.ribbon([fx, 2, cz + 6], [fx, 13, cz - 6], 1, M.iron);
    kk.ribbon([fx, 13, cz - 6], [fx, 24, cz + 6], 1, M.iron);
    kk.f(0);
    kk.box(cx - 9, cz - 9, 18, 18, 26, 1, M.woodDark);
    kk.cyl(cx, cz, 8, 27, 13, 10, M.rust);
    kk.cyl(cx, cz, 8.35, 30, 1, 10, M.rustDark);
    kk.cyl(cx, cz, 8.35, 36, 1, 10, M.rustDark);
    kk.cyl(cx, cz, 9, 40, 5, 10, M.sheet, 0.8);
    kk.box(cx - 0.5, cz - 0.5, 1, 1, 45, 4, M.iron);
    ladder(kk, cx - 2, cz + 8, 0, 27, 4, M.iron);
    // 溢水管
    kk.box(cx + 9, cz - 1, 1, 2, 4, 24, M.iron);
  });
}

// ── 瞭望塔（立在岩石台上）──
function watchtower(k, cx, cz, base) {
  k.tag('lookout');
  k.group(kk => {
    const top = base + 26;
    for (const [dx, dz] of [[-7, -7], [6, -7], [6, 6], [-7, 6]]) kk.box(cx + dx, cz + dz, 2, 2, base, 26, M.woodDark);
    kk.f(F_NOLINE);
    const fz = cz + 7, fx = cx + 7;
    kk.ribbon([cx - 6, base + 2, fz], [cx + 6, base + 13, fz], 1, M.wood);
    kk.ribbon([cx + 6, base + 13, fz], [cx - 6, base + 24, fz], 1, M.wood);
    kk.ribbon([fx, base + 2, cz + 6], [fx, base + 13, cz - 6], 1, M.wood);
    kk.ribbon([fx, base + 13, cz - 6], [fx, base + 24, cz + 6], 1, M.wood);
    kk.f(0);
    kk.box(cx - 9, cz - 9, 18, 18, top, 1, M.wood);
    kk.railing([[cx - 9, cz + 9], [cx + 9, cz + 9], [cx + 9, cz - 9], [cx - 9, cz - 9], [cx - 9, cz + 9]], { h: 4, step: 6, m: M.woodDark, rails: [0.5, 1] });
    for (const [dx, dz] of [[-9, 8], [8, 8], [8, -9], [-9, -9]]) kk.box(cx + dx, cz + dz, 1, 1, top + 1, 9, M.woodDark);
    kk.cyl(cx, cz, 13, top + 10, 7, 4, M.rust, 0.5, Math.PI / 4);
    kk.box(cx + 3, cz + 3, 3, 3, top + 5, 3, M.iron);
    kk.f(F_EMIT).box(cx + 3.5, cz + 3.5, 2, 2, top + 5.5, 2, M.lamp).f(0);
    kk.box(cx - 0.5, cz - 0.5, 1, 1, top + 17, 4, M.iron);
    ladder(kk, cx - 2, cz + 8, base, top, 4, M.woodDark);
  });
}

// ── 巴士屋 ──
function busHouse(k, x, z) {
  k.tag('bus');
  k.group(kk => {
    kk.box(x, z, 12, 30, 2, 5, M.teal);
    kk.box(x, z, 12, 30, 7, 5, M.sheet);
    kk.box(x - 1, z - 1, 14, 32, 12, 1, M.sheetDark);
    // 车窗带
    kk.wallX(x + 12, z + 2, z + 28, 7, 11, M.glass, 1, 0.1);
    for (let p = z + 2; p < z + 28; p += 5) kk.wallX(x + 12, p, p + 1, 7, 11, M.sheet, 1, 0.16);
    kk.wallZ(z + 30, x + 2, x + 10, 7, 11, M.glass, 1, 0.1);
    kk.wallZ(z + 30, x + 5, x + 7, 7, 11, M.sheet, 1, 0.16);
    kk.wallX(x + 12, z + 2, z + 28, 6, 7, M.yellow, 1, 0.1);
    kk.wallZ(z + 30, x, x + 12, 6, 7, M.yellow, 1, 0.1);
    kk.wallX(x + 12, z + 16, z + 20, 2, 7, M.dark, 1, 0.16);           // 车门
    kk.wallZ(z + 30, x + 1, x + 11, 2, 5, M.iron, 1, 0.1);             // 保险杠
    kk.f(F_EMIT).wallZ(z + 30, x + 1, x + 3, 4, 5, M.lamp, 1, 0.2).f(0);
    kk.f(F_EMIT).wallZ(z + 30, x + 9, x + 11, 4, 5, M.lamp, 1, 0.2).f(0);
    // 轮子
    for (const wz of [z + 5, z + 25]) {
      kk.cylX(x + 11, x + 13, 2.5, wz, 2.6, 8, M.rubber);
      kk.cylX(x + 13, x + 13.3, 2.5, wz, 1.1, 6, M.iron);
    }
    // 车顶行李架
    kk.box(x + 1, z + 2, 10, 22, 13, 0.6, M.iron);
    crate(kk, x + 3, z + 3, 5, 5, 3, M.woodPale);
    kk.cyl(x + 5, z + 13, 2, 13.6, 4, 8, M.rust);
    kk.box(x + 2, z + 17, 8, 6, 13.6, 2, M.canvasDark);
    kk.box(x + 2, z + 1, 1, 1, 13, 7, M.iron);                         // 烟囱
    // 遮阳棚与桌凳
    kk.shed(x + 12, z + 6, 9, 14, 9, 2, 0, 0, 2, M.red);
    const q = [[x + 12, 11, z + 20], [x + 21, 9, z + 20], [x + 21, 9, z + 6], [x + 12, 11, z + 6]];
    for (let i = 0; i < 14; i += 4) kk.patch(q, 0, i / 14, 1, (i + 2) / 14, M.canvas, 0.1);
    kk.box(x + 20, z + 7, 1, 1, 0, 9, M.woodDark);
    kk.box(x + 20, z + 18, 1, 1, 0, 9, M.woodDark);
    kk.box(x + 14, z + 9, 4, 7, 0, 3, M.wood);
    kk.box(x + 16, z + 17, 2, 2, 0, 2, M.woodDark);
    kk.f(F_EMIT).box(x + 18, z + 12, 2, 2, 7, 2, M.lamp).f(0);
  });
}

// ── 风车塔（叶轮在 fx.js）──
function windmill(k, cx, cz) {
  k.tag('windmill');
  k.group(kk => {
    kk.box(cx - 5, cz - 5, 10, 10, 0, 2, M.concreteB);
    kk.tbox(cx - 4, cz - 4, 8, 8, 2, 27, 2.5, 2.5, M.sheetDark);
    for (let y = 6; y < 28; y += 6) {
      const i = (y - 2) / 27 * 2.5;
      kk.wallX(cx + 4 - i, cz - 4 + i, cz + 4 - i, y, y + 1, M.iron, 1, 0.08);
      kk.wallZ(cz + 4 - i, cx - 4 + i, cx + 4 - i, y, y + 1, M.iron, 1, 0.08);
    }
    kk.box(cx - 4, cz - 4, 8, 8, 29, 1, M.woodDark);
    kk.box(cx - 1, cz - 1, 2, 2, 30, 4, M.iron);
    kk.box(cx + 1, cz + 1, 2, 2, 32, 2, M.iron);
    ladder(kk, cx - 1, cz + 4.6, 2, 29, 3, M.iron);
    // 尾舵（迎风板）
    kk.ribbon([cx - 1, 35, cz + 1], [cx - 7, 35, cz + 7], 5, M.red);
    kk.ribbon([cx - 5, 35, cz + 5], [cx - 7, 35, cz + 7], 5, M.yellow);
    // 抽水泵
    kk.box(cx + 6, cz + 5, 3, 3, 0, 3, M.rust);
    kk.cyl(cx + 7.5, cz + 6.5, 1, 3, 3, 6, M.iron);
    kk.box(cx + 9, cz + 6, 4, 2, 0, 1.5, M.stone);
    kk.wallX(cx + 13, cz + 6, cz + 8, 0.3, 1.2, M.water, 1, 0.05);
  });
}

// ── 帐篷 ──
function tent(k, x, z, w, d, h, m, axis, m2) {
  k.tag('tents');
  k.group(kk => {
    kk.gable(x, z, w, d, 0, h, axis, m);
    const q = slopeQuad(x, z, w, d, 0, h, axis);
    if (m2) {
      if (axis === 'z') kk.patch(q.front, 0.3, 0, 0.7, 1, m2, 0.08);
      else kk.patch(q.front, 0.35, 0, 0.65, 1, m2, 0.08);
    }
    if (axis === 'z') {
      const xm = x + w / 2, z1 = z + d + 0.07;
      kk.f(F_NOLINE).tri([xm - w * 0.2, 0, z1], [xm + w * 0.2, 0, z1], [xm, h * 0.6, z1], [xm, 1, z - 5]).f(0);
      kk.tri([xm - w * 0.2, 0, z1 + 0.06], [xm - w * 0.04, 0, z1 + 0.06], [xm, h * 0.6, z1 + 0.06], [xm, 1, z - 5]);
    } else {
      const zm = z + d / 2, x1 = x + w + 0.07;
      kk.f(F_NOLINE).tri([x1, 0, zm - d * 0.2], [x1, 0, zm + d * 0.2], [x1, h * 0.6, zm], [x - 5, 1, zm]).f(0);
    }
    // 拉绳与地钉
    kk.f(F_NOLINE);
    if (axis === 'z') {
      kk.ribbon([x + w / 2, h, z + d], [x + w / 2 + 2, 0, z + d + 5], 1, M.canvasDark);
      kk.ribbon([x + w / 2, h, z], [x + w / 2 - 2, 0, z - 5], 1, M.canvasDark);
    } else {
      kk.ribbon([x + w, h, z + d / 2], [x + w + 5, 0, z + d / 2 + 2], 1, M.canvasDark);
      kk.ribbon([x, h, z + d / 2], [x - 5, 0, z + d / 2 - 2], 1, M.canvasDark);
    }
    kk.f(0);
  });
}

// ── 集市摊位 ──
function stall(k, x, z, m1, m2, goods) {
  k.tag('market');
  k.group(kk => {
    kk.box(x, z, 6, 14, 0, 4, M.wood);
    kk.box(x - 1, z - 1, 8, 16, 4, 1, M.woodPale);
    for (const [px, pz] of [[x - 1, z - 1], [x + 9, z - 1], [x - 1, z + 14], [x + 9, z + 14]]) kk.box(px, pz, 1, 1, 0, 12, M.woodDark);
    kk.shed(x - 3, z - 3, 15, 20, 11, 3, 0, 0, 3, m1);
    const q = [[x + 12, 11, z + 17], [x + 12, 11, z - 3], [x - 3, 14, z - 3], [x - 3, 14, z + 17]];
    for (let i = 0; i < 20; i += 4) kk.patch(q, 0, i / 20, 1, (i + 2) / 20, m2, 0.1);
    for (const [gx, gz, gw, gd, gh, gm] of goods) kk.box(x + gx, z + gz, gw, gd, 5, gh, gm);
    kk.f(F_EMIT).box(x + 8, z + 6, 2, 2, 8, 2, M.lamp).f(0);
  });
}

// ── 村口拱门 ──
function gate(k, x) {
  k.tag('arch');
  k.group(kk => {
    kk.box(x, 124, 5, 5, 0, 22, M.rust);
    kk.box(x, 142, 5, 5, 0, 22, M.rust);
    for (const pz of [124, 142]) {
      kk.wallX(x + 5, pz, pz + 5, 0, 3, M.rustDark, 1, 0.08);
      kk.wallZ(pz + 5, x, x + 5, 0, 3, M.rustDark, 1, 0.08);
      for (let y = 5; y < 22; y += 6) kk.wallX(x + 5, pz, pz + 5, y, y + 1, M.rustDark, 1, 0.08);
    }
    kk.box(x, 124, 5, 23, 22, 3, M.rustDark);
    kk.box(x + 1, 131, 2, 10, 15, 6, M.woodPale);
    kk.wallX(x + 3, 132, 140, 16, 20, M.red, 1, 0.08);
    kk.wallX(x + 3, 134, 138, 17, 19, M.yellow, 1, 0.14);
    kk.f(F_NOLINE);
    kk.ribbon([x + 2, 22, 132], [x + 2, 21, 132], 1, M.iron);
    kk.ribbon([x + 2, 22, 140], [x + 2, 21, 140], 1, M.iron);
    kk.f(0);
    kk.f(F_EMIT).box(x + 5, 127, 2, 2, 18, 3, M.lamp).f(0);
    kk.f(F_EMIT).box(x + 5, 142, 2, 2, 18, 3, M.lamp).f(0);
    for (let pz = 125; pz < 147; pz += 3) kk.tbox(x + 1.5, pz, 2, 2, 25, 3, 0.8, 0.8, M.iron);
    // 沙袋工事
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) kk.box(x - 8 + c * 2 + (r % 2), 122, 2, 4, r * 1.5, 1.5, M.sandbag);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) kk.box(x - 8 + c * 2 + (r % 2), 145, 2, 4, r * 1.5, 1.5, M.sandbag);
  });
}

export function buildBuildings(k) {
  const windowLights = [];
  mainHall(k, windowLights);
  workshop(k);
  waterTower(k, 190, 70);
  watchtower(k, 215, 30, 17);
  busHouse(k, 24, 46);
  windmill(k, 20, 90);
  tent(k, 174, 210, 14, 16, 9, M.canvas, 'z', M.red);
  tent(k, 212, 176, 16, 12, 8, M.red, 'x', M.canvas);
  tent(k, 226, 226, 12, 14, 8, M.tealCloth, 'z', M.yellow);
  tent(k, 188, 236, 10, 12, 6, M.canvasDark, 'x', null);
  stall(k, 168, 112, M.red, M.canvas, [[1, 1, 3, 3, 2, M.yellow], [1, 5, 3, 2, 1.5, M.red], [1, 9, 3, 3, 2.5, M.cactus], [4, 12, 2, 2, 1, M.bone]]);
  stall(k, 168, 92, M.yellow, M.tealCloth, [[1, 1, 2, 2, 3, M.teal], [1, 4, 2, 2, 3, M.glass], [1, 8, 3, 3, 2, M.wood], [4, 11, 2, 2, 2, M.rust]]);
  gate(k, 260);
  return windowLights;
}
