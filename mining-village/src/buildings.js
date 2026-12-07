// 建筑：木屋生成器 + 矿村建筑（矿工宿舍 / 杂货铺 / 选矿楼 / 卷扬机房 / 井架 / 水塔 / 锻铁房 / 敞棚 / 火药库 / 坑口房）
// 约定：门开在 +z 面（朝镜头左下），房子沿 x 或 z 放坡顶；所有坐标为像素。
import { M } from './palette.js';
import { L } from './layout.js';
import { F_NOLINE, F_EMIT, mulberry32 } from './kit.js';
import { drum } from './props.js';

// ── 小部件 ──
// 窗：框 → 玻璃（亮窗自发光）→ 十字棂
export function winZ(k, z, x, y, w, h, lit, frame = M.woodDark) {
  k.m(frame).wallZ(z, x - 0.5, x + w + 0.5, y - 0.5, y + h + 0.5, frame, 1, 0.06);
  const g = lit ? M.windowLit : M.glass;
  k.f(lit ? F_EMIT | F_NOLINE : F_NOLINE).m(g).wallZ(z, x, x + w, y, y + h, g, 1, 0.12);
  k.f(F_NOLINE).m(frame).wallZ(z, x, x + w, y + h / 2 - 0.25, y + h / 2 + 0.25, frame, 1, 0.18);
  k.f(F_NOLINE).m(frame).wallZ(z, x + w / 2 - 0.25, x + w / 2 + 0.25, y, y + h, frame, 1, 0.18);
  k.f(0).d(1);
}
export function winX(k, x, z, y, w, h, lit, frame = M.woodDark) {
  k.m(frame).wallX(x, z - 0.5, z + w + 0.5, y - 0.5, y + h + 0.5, frame, 1, 0.06);
  const g = lit ? M.windowLit : M.glass;
  k.f(lit ? F_EMIT | F_NOLINE : F_NOLINE).m(g).wallX(x, z, z + w, y, y + h, g, 1, 0.12);
  k.f(F_NOLINE).m(frame).wallX(x, z, z + w, y + h / 2 - 0.25, y + h / 2 + 0.25, frame, 1, 0.18);
  k.f(F_NOLINE).m(frame).wallX(x, z + w / 2 - 0.25, z + w / 2 + 0.25, y, y + h, frame, 1, 0.18);
  k.f(0).d(1);
}
// 门：框 + 门板 + 把手 + 门槛石
export function doorZ(k, z, x, y, w, h, m = M.plankDark) {
  k.m(M.woodDark).wallZ(z, x - 0.5, x + w + 0.5, y - 0.3, y + h + 0.5, M.woodDark, 1, 0.06);
  k.m(m).wallZ(z, x, x + w, y, y + h, m, 1, 0.12);
  k.f(F_NOLINE).m(M.wood).wallZ(z, x + w - 1.2, x + w - 0.6, y + h / 2 - 0.3, y + h / 2 + 0.3, M.wood, 1, 0.2);
  k.m(M.stone).box(x - 0.8, z, w + 1.6, 1.4, 0, 0.6);
  k.f(0).d(1);
}
// 石烟囱：井字箱体 + 顶帽 + 黑洞
export function chimney(k, x, z, w, y0, top, m = M.stone, cap = M.stoneDark) {
  k.m(m).box(x, z, w, w, y0, top - y0);
  k.m(cap).box(x - 0.4, z - 0.4, w + 0.8, w + 0.8, top, 0.9);
  k.f(F_NOLINE).m(M.dark).flat(x + 0.5, z + 0.5, w - 1, w - 1, top + 0.9, M.dark, 0.02);
  k.f(0).d(1);
}
// 铁皮火炉烟管
export function stovepipe(k, x, z, y0, top) {
  k.m(M.iron).box(x, z, 1, 1, y0, top - y0);
  k.m(M.ironDark).box(x - 0.3, z - 0.3, 1.6, 1.6, top, 0.5);
  k.f(F_NOLINE).m(M.dark).flat(x + 0.2, z + 0.2, 0.6, 0.6, top + 0.5, M.dark, 0.02);
  k.f(0).d(1);
}
// 门廊：沿 +z 面的单坡雨棚 + 柱子
export function porchZ(k, x, z1, w, depth, y, drop = 2) {
  const zf = z1 + depth;
  k.m(M.woodDark);
  k.shed(x - 0.5, z1 - 0.5, w + 1, depth + 1, y, 0, 0, -drop, -drop, M.tin);
  const c = [x + w / 2, y - 5, z1 + depth / 2];
  // 雨棚前缘的横梁
  k.m(M.woodDark).box(x - 0.5, zf - 0.2, w + 1, 0.7, y - drop - 0.8, 0.8);
  const n = Math.max(2, Math.round(w / 10) + 1);
  for (let i = 0; i < n; i++) {
    const px = x + 0.2 + (w - 1.4) * i / (n - 1);
    k.m(M.wood).box(px, zf - 0.6, 1, 1, 0, y - drop - 0.8);
  }
  // 地台
  k.m(M.plankDark).box(x - 0.5, z1, w + 1, depth, 0, 0.8);
  k.f(0).d(1);
}
// 竖板墙缝：每 2 px 一道深线
function seamsZ(k, z, x0, x1, y0, y1, m, lift = 0.05) {
  for (let x = x0 + 2; x < x1 - 0.5; x += 2) k.f(F_NOLINE).m(m).wallZ(z, x - 0.15, x + 0.15, y0, y1, m, 1, lift);
  k.f(0).d(1);
}
function seamsX(k, x, z0, z1, y0, y1, m, lift = 0.05) {
  for (let z = z0 + 2; z < z1 - 0.5; z += 2) k.f(F_NOLINE).m(m).wallX(x, z - 0.15, z + 0.15, y0, y1, m, 1, lift);
  k.f(0).d(1);
}
// 交叉撑（两条面向相机的带子）
export function xbrace(k, a, b, c, d, w = 0.7, m = M.woodDark) {
  k.f(F_NOLINE).m(m).ribbon(a, c, w, m).ribbon(b, d, w, m);
  k.f(0).d(1);
}

// ── 木屋生成器 ──
export function cabin(k, o) {
  const { x, z, w, d, wallH, roofH } = o;
  const x1 = x + w, z1 = z + d, cx = x + w / 2, cz = z + d / 2;
  const wall = o.wall ?? M.plank, found = o.found ?? 1.5, y0 = found, y1 = wallH;
  const axis = o.axis ?? 'x';
  let out = { smoke: null, door: null };
  k.group(kk => {
    kk.m(o.foundMat ?? M.stoneDark).box(x - 0.5, z - 0.5, w + 1, d + 1, 0, found);
    const ref = [cx, (y0 + y1) / 2, cz];
    kk.m(wall);
    kk.quad([x, y0, z1], [x1, y0, z1], [x1, y1, z1], [x, y1, z1], ref);
    kk.quad([x1, y0, z1], [x1, y0, z], [x1, y1, z], [x1, y1, z1], ref);
    kk.quad([x, y0, z], [x1, y0, z], [x1, y1, z], [x, y1, z], ref);
    kk.quad([x, y0, z], [x, y0, z1], [x, y1, z1], [x, y1, z], ref);
    // 檐口横板
    kk.m(M.woodDark).box(x - 0.3, z - 0.3, w + 0.6, d + 0.6, y1 - 0.6, 0.6);
    // 墙面纹理
    if (o.logs) {
      for (let y = y0 + 2; y < y1 - 0.8; y += 2) {
        kk.f(F_NOLINE).m(M.plankDark).wallZ(z1, x, x1, y - 0.2, y + 0.2, M.plankDark, 1, 0.05);
        kk.f(F_NOLINE).m(M.plankDark).wallX(x1, z, z1, y - 0.2, y + 0.2, M.plankDark, 1, 0.05);
      }
    } else {
      seamsZ(kk, z1, x, x1, y0, y1 - 0.6, M.plankDark);
      seamsX(kk, x1, z, z1, y0, y1 - 0.6, M.plankDark);
    }
    // 角柱
    for (const [px, pz] of [[x, z1 - 1], [x1 - 1, z1 - 1], [x1 - 1, z], [x, z]]) kk.m(M.woodDark).box(px, pz, 1, 1, y0, y1 - y0);
    // 屋顶
    kk.gable(x - 1.5, z - 1.5, w + 3, d + 3, y1, roofH, axis, o.roof ?? M.tin, o.roofB ?? M.tinB, o.gableEnd ?? wall);
    // 铁皮纵向接缝（+z 坡 / +x 坡）
    if (o.seams !== false) {
      const hd = (d + 3) / 2, hw = (w + 3) / 2;
      if (axis === 'x') {
        for (let s = x - 1.5 + 2.5; s < x1 + 1.5; s += 3.5) {
          kk.f(F_NOLINE).m(M.tinB);
          kk.quad([s - 0.15, y1, z1 + 1.5], [s + 0.15, y1, z1 + 1.5], [s + 0.15, y1 + roofH, cz], [s - 0.15, y1 + roofH, cz], [s, y1 + 1, cz + 4]);
        }
      } else {
        for (let s = z - 1.5 + 2.5; s < z1 + 1.5; s += 3.5) {
          kk.f(F_NOLINE).m(M.tinB);
          kk.quad([x1 + 1.5, y1, s - 0.15], [x1 + 1.5, y1, s + 0.15], [cx, y1 + roofH, s + 0.15], [cx, y1 + roofH, s - 0.15], [cx + 4, y1 + 1, s]);
        }
      }
    }
    kk.f(0).d(1);
    // 门 / 窗
    const dr = o.door ?? { u: w / 2, w: 5, h: 8 };
    if (dr) doorZ(kk, z1, x + dr.u - dr.w / 2, y0, dr.w, Math.min(dr.h, y1 - y0 - 0.5), dr.m);
    for (const wn of o.windows ?? []) {
      if (wn.face === 'x') winX(kk, x1, z + wn.u, y0 + wn.y, wn.w, wn.h, wn.lit);
      else winZ(kk, z1, x + wn.u, y0 + wn.y, wn.w, wn.h, wn.lit);
    }
    // 烟囱 / 烟管
    if (o.chimney) { chimney(kk, o.chimney.x, o.chimney.z, o.chimney.w ?? 2.5, 0, o.chimney.top, o.chimney.m); out.smoke = [o.chimney.x + (o.chimney.w ?? 2.5) / 2, o.chimney.top + 1, o.chimney.z + (o.chimney.w ?? 2.5) / 2]; }
    if (o.stovepipe) { stovepipe(kk, o.stovepipe.x, o.stovepipe.z, o.stovepipe.y0 ?? 0, o.stovepipe.top); out.smoke = [o.stovepipe.x + 0.5, o.stovepipe.top + 0.5, o.stovepipe.z + 0.5]; }
    if (o.porch) porchZ(kk, x + 0.5, z1 + 0.5, w - 1, o.porch, y1 - 0.3);
    out.door = [x + (dr ? dr.u : w / 2), y0, z1];
  });
  return out;
}

// ── 村子 ──
export function buildVillage(k) {
  const A = { smoke: [], doors: [] };
  const B = L.bunkhouse;
  let r = cabin(k, { ...B, logs: true, axis: 'x', door: { u: 22, w: 5, h: 8 }, windows: [{ u: 6, y: 4, w: 4, h: 4, lit: true }, { u: 14, y: 4, w: 4, h: 4 }, { u: 30, y: 4, w: 4, h: 4, lit: true }, { u: 38, y: 4, w: 4, h: 4 }, { face: 'x', u: 6, y: 4, w: 4, h: 4, lit: true }], stovepipe: { x: B.x + 37, z: B.z + 4, top: 22 }, porch: 3 });
  A.smoke.push(r.smoke); A.doors.push(r.door);
  const S = L.store;
  r = cabin(k, { ...S, wall: M.plankB, axis: 'x', door: { u: 13, w: 5, h: 8 }, windows: [{ u: 4, y: 4, w: 5, h: 4, lit: true }, { u: 19, y: 4, w: 5, h: 4, lit: true }], chimney: { x: S.x + 2, z: S.z + 2, w: 2.5, top: 20 }, porch: 4 });
  A.smoke.push(r.smoke); A.doors.push(r.door);
  // 杂货铺招牌（门廊上方）
  k.group(kk => {
    const sx = S.x + 7, sy = S.wallH - 2.2, sz = S.z + S.d + 4.2;
    kk.m(M.woodDark).box(sx - 0.4, sz - 0.3, 14.8, 0.6, sy - 0.4, 5.8);
    kk.m(M.woodPale).box(sx, sz, 14, 0.3, sy, 5);
    kk.f(F_EMIT | F_NOLINE).sprite(sx + 7, sz + 0.4, sy + 0.6, [
      '.##.#....#.###..',
      '.#..##...#.#..#.',
      '.#..#.#..#.###..',
      '.#..#..#.#.#....',
      '.#..#...##.#....',
      '.##.#....#.#....',
    ], { '#': M.dark });
  });
  const C1 = L.cabin1;
  r = cabin(k, { ...C1, axis: 'z', door: { u: 10, w: 4, h: 7 }, windows: [{ u: 4, y: 3.5, w: 3, h: 3.5, lit: true }], stovepipe: { x: C1.x + 4, z: C1.z + 4, top: 18 } });
  A.smoke.push(r.smoke); A.doors.push(r.door);
  const C2 = L.cabin2;
  r = cabin(k, { ...C2, wall: M.plankB, axis: 'x', door: { u: 6, w: 4, h: 7 }, windows: [{ u: 14, y: 3.5, w: 4, h: 3.5, lit: true }, { face: 'x', u: 5, y: 3.5, w: 3, h: 3.5 }], chimney: { x: C2.x + 16, z: C2.z + 1.5, w: 2.5, top: 17 } });
  A.smoke.push(r.smoke); A.doors.push(r.door);
  const CF = L.cabinFar;
  r = cabin(k, { ...CF, axis: 'x', door: { u: 6, w: 4, h: 7 }, windows: [{ u: 14, y: 3.5, w: 3, h: 3.5, lit: true }], stovepipe: { x: CF.x + 3, z: CF.z + 3, top: 17 } });
  A.smoke.push(r.smoke); A.doors.push(r.door);
  return A;
}

// ── 选矿楼（破碎机 + 矿仓 + 焙烧炉烟囱）──
export function buildBreaker(k) {
  const o = L.breaker, x0 = o.x0, z0 = o.z0, x1 = o.x1, z1 = o.z1, w = x1 - x0, d = z1 - z0;
  const H = o.wallH, y0 = 2;
  const A = { smoke: [[o.chimney.x + o.chimney.w / 2, o.chimney.top + 1, o.chimney.z + o.chimney.w / 2]] };
  k.group(kk => {
    // 石基
    kk.m(M.stoneDark).box(x0 - 0.6, z0 - 0.6, w + 1.2, d + 1.2, 0, y0);
    seamsZ(kk, z1 + 0.6, x0 - 0.6, x1 + 0.6, 0, y0, M.stoneDark, 0.05);
    // 下层：木板墙（四面）
    const y1 = 11, cx = x0 + w / 2, cz = z0 + d / 2, ref = [cx, 7, cz];
    kk.m(M.plankB);
    kk.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], ref);
    kk.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], ref);
    kk.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], ref);
    kk.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], ref);
    seamsZ(kk, z1, x0, x1, y0, y1, M.plankDark);
    seamsX(kk, x1, z0, z1, y0, y1, M.plankDark);
    // 楼层横梁
    kk.m(M.woodDark).box(x0 - 0.3, z0 - 0.3, w + 0.6, d + 0.6, y1, 1);
    // 上层：开放木框架 + 背墙
    kk.m(M.plankB).quad([x0, y1 + 1, z0], [x1, y1 + 1, z0], [x1, H, z0], [x0, H, z0], [cx, 18, cz]);
    kk.m(M.plankB).quad([x0, y1 + 1, z0], [x0, y1 + 1, z1], [x0, H, z1], [x0, H, z0], [cx, 18, cz]);
    const posts = [[x0, z1 - 1], [x0 + 14, z1 - 1], [x1 - 1, z1 - 1], [x1 - 1, z0], [x0, z0]];
    for (const [px, pz] of posts) kk.m(M.woodDark).box(px, pz, 1, 1, y0, H - y0);
    // +z 面横梁
    kk.m(M.woodDark).box(x0, z1 - 1, w, 1, y1 + 1, 1);
    kk.m(M.woodDark).box(x0, z1 - 1, w, 1, H - 1, 1);
    // +x 面横梁
    kk.m(M.woodDark).box(x1 - 1, z0, 1, d, y1 + 1, 1);
    kk.m(M.woodDark).box(x1 - 1, z0, 1, d, H - 1, 1);
    // 矿仓：后部（轨道尽头下方到楼层）
    kk.m(M.plank).box(x0 + 9, z0 + 1, 12, 8, 4, y1 - 4 + 1);
    seamsZ(kk, z0 + 9, x0 + 9, x0 + 21, 4, y1 + 1, M.plankDark);
    kk.m(M.woodDark).box(x0 + 8.5, z0 + 0.5, 13, 0.6, 8, 0.8);
    kk.m(M.woodDark).box(x0 + 8.5, z0 + 0.5, 0.6, 8.6, 8, 0.8);
    // 矿仓 +z 面 X 撑
    xbrace(kk, [x0 + 9.3, y1 + 1.3, z0 + 9.1], [x0 + 20.7, y1 + 1.3, z0 + 9.1], [x0 + 20.7, H - 1.3, z0 + 9.1], [x0 + 9.3, H - 1.3, z0 + 9.1], 0.8);
    // 破碎齿轮（轴沿 z，装在 +z 面框架内）
    kk.m(M.steel).cylZ(z1 - 3.5, z1 - 0.8, x0 + 22, 16.5, 4.2, 10, M.steel);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3;
      kk.m(M.steel).box(x0 + 22 + Math.cos(a) * 4.6 - 0.6, z1 - 3.3, 1.2, 2.4, 16.5 + Math.sin(a) * 4.6 - 0.6, 1.2);
    }
    kk.m(M.ironDark).cylZ(z1 - 1.4, z1 - 0.5, x0 + 22, 16.5, 1.2, 8, M.ironDark);
    // +x 面飞轮（轴沿 x）+ 交叉撑
    kk.m(M.steel).cylX(x1 - 3, x1 + 0.6, 15.5, z0 + 15, 3.4, 10, M.steel);
    kk.m(M.ironDark).cylX(x1 + 0.4, x1 + 0.9, 15.5, z0 + 15, 1, 8, M.ironDark);
    xbrace(kk, [x1 - 0.5, y1 + 1.5, z0 + 1.5], [x1 - 0.5, y1 + 1.5, z1 - 1.5], [x1 - 0.5, H - 1.5, z1 - 1.5], [x1 - 0.5, H - 1.5, z0 + 1.5], 0.8);
    // 卸矿门（+z 面下部）+ 木溜槽
    kk.m(M.dark).wallZ(z1, x0 + 8, x0 + 16, y0, 9, M.dark, 1, 0.1);
    kk.m(M.woodDark).wallZ(z1, x0 + 7.5, x0 + 16.5, 9, 9.8, M.woodDark, 1, 0.1);
    kk.m(M.plank).quad([x0 + 8, y0 + 0.3, z1 + 0.05], [x0 + 16, y0 + 0.3, z1 + 0.05], [x0 + 16, 0.4, z1 + 7], [x0 + 8, 0.4, z1 + 7], [x0 + 12, -1, z1 + 3]);
    // 亮窗（+z 面）+ 门边灯
    winZ(kk, z1, x0 + 18, 5, 4, 3.5, true);
    winX(kk, x1, z0 + 4, 5, 4, 3.5, false);
    // 屋顶
    kk.gable(x0 - 1.5, z0 - 1.5, w + 3, d + 3, H, o.roofH, 'x', M.tin, M.tinB, M.plankDark);
    // 烟囱（砖）
    const C = o.chimney;
    kk.m(M.brick).box(C.x, C.z, C.w, C.w, 0, C.top);
    kk.m(M.stoneDark).box(C.x - 0.4, C.z - 0.4, C.w + 0.8, C.w + 0.8, C.top, 1.2);
    kk.f(F_NOLINE).m(M.dark).flat(C.x + 0.5, C.z + 0.5, C.w - 1, C.w - 1, C.top + 1.2, M.dark, 0.02);
    // 砖缝
    for (let y = 4; y < C.top - 1; y += 1.5) {
      kk.f(F_NOLINE).m(M.rustDark).wallZ(C.z + C.w, C.x, C.x + C.w, y - 0.15, y + 0.15, M.rustDark, 1, 0.05);
      kk.f(F_NOLINE).m(M.rustDark).wallX(C.x + C.w, C.z, C.z + C.w, y - 0.15, y + 0.15, M.rustDark, 1, 0.05);
    }
    kk.f(0).d(1);
    // +x 面梯子到二层
    ladder(kk, x1 + 0.6, z0 + 22, 0, y1 + 1, 'z');
  });
  return A;
}

// 梯子：两根立柱 + 横档（ribbon），沿面朝向 face='z'（贴在 +z 面）或 'x'
export function ladder(k, x, z, y0, y1, face = 'z', w = 3) {
  const m = M.wood;
  if (face === 'z') {
    k.m(m).box(x - w / 2, z, 0.6, 0.6, y0, y1 - y0);
    k.m(m).box(x + w / 2 - 0.6, z, 0.6, 0.6, y0, y1 - y0);
    for (let y = y0 + 1.2; y < y1 - 0.5; y += 2.2) k.f(F_NOLINE).ribbon([x - w / 2 + 0.3, y, z + 0.3], [x + w / 2 - 0.3, y, z + 0.3], 0.6, m);
  } else {
    k.m(m).box(x, z - w / 2, 0.6, 0.6, y0, y1 - y0);
    k.m(m).box(x, z + w / 2 - 0.6, 0.6, 0.6, y0, y1 - y0);
    for (let y = y0 + 1.2; y < y1 - 0.5; y += 2.2) k.f(F_NOLINE).ribbon([x + 0.3, y, z - w / 2 + 0.3], [x + 0.3, y, z + w / 2 - 0.3], 0.6, m);
  }
  k.f(0).d(1);
}

// ── 卷扬机房 ──
export function buildWinch(k) {
  const o = L.winch, x0 = o.x0, z0 = o.z0, x1 = o.x1, z1 = o.z1, w = x1 - x0, d = z1 - z0;
  const H = o.wallH, y0 = 1.5, cx = x0 + w / 2, cz = z0 + d / 2;
  k.group(kk => {
    kk.m(M.stoneDark).box(x0 - 0.5, z0 - 0.5, w + 1, d + 1, 0, y0);
    // 墙：+z / −z / −x 实心；+x 面开口（卷扬机房的大开间）
    const ref = [cx, 7, cz];
    kk.m(M.plankB);
    kk.quad([x0, y0, z1], [x1, y0, z1], [x1, H, z1], [x0, H, z1], ref);
    kk.quad([x0, y0, z0], [x1, y0, z0], [x1, H, z0], [x0, H, z0], ref);
    kk.quad([x0, y0, z0], [x0, y0, z1], [x0, H, z1], [x0, H, z0], ref);
    // +x 面两侧的墙垛 + 顶梁
    kk.m(M.plankB).quad([x1, y0, z1], [x1, y0, z1 - 5], [x1, H, z1 - 5], [x1, H, z1], ref);
    kk.m(M.plankB).quad([x1, y0, z0 + 5], [x1, y0, z0], [x1, H, z0], [x1, H, z0 + 5], ref);
    kk.m(M.plankB).quad([x1, H - 3, z1 - 5], [x1, H - 3, z0 + 5], [x1, H, z0 + 5], [x1, H, z1 - 5], ref);
    seamsZ(kk, z1, x0, x1, y0, H, M.plankDark);
    seamsX(kk, x1, z1 - 5, z1, y0, H, M.plankDark);
    seamsX(kk, x1, z0, z0 + 5, y0, H, M.plankDark);
    for (const [px, pz] of [[x0, z1 - 1], [x1 - 1, z1 - 1], [x1 - 1, z0], [x0, z0]]) kk.m(M.woodDark).box(px, pz, 1, 1, y0, H - y0);
    kk.m(M.woodDark).box(x0 - 0.3, z0 - 0.3, w + 0.6, d + 0.6, H - 0.6, 0.6);
    // 室内地面 + 卷筒（轴沿 x）
    kk.m(M.dark).flat(x0 + 1, z0 + 1, w - 2, d - 2, y0, M.dark, 0.02);
    kk.m(M.iron).cylX(x0 + 12, x0 + 20, y0 + 4.5, cz, 3, 12, M.iron);
    kk.m(M.ironDark).cylX(x0 + 11.5, x0 + 12.2, y0 + 4.5, cz, 3.6, 12, M.ironDark);
    kk.m(M.ironDark).cylX(x0 + 19.8, x0 + 20.5, y0 + 4.5, cz, 3.6, 12, M.ironDark);
    // 卷筒轴两端的轴承座
    kk.m(M.woodDark).box(x0 + 11, cz - 4, 1.2, 1, y0, 4.5);
    kk.m(M.woodDark).box(x0 + 20, cz + 3, 1.2, 1, y0, 4.5);
    kk.m(M.woodDark).box(x0 + 11, cz + 3, 1.2, 1, y0, 4.5);
    kk.m(M.woodDark).box(x0 + 20, cz - 4, 1.2, 1, y0, 4.5);
    // 大手轮（+x 面外侧，轴沿 x）+ 辐条
    kk.m(M.steel).cylX(x1 + 0.2, x1 + 1, y0 + 4.5, cz, 3.2, 12, M.steel);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 4 + Math.PI / 8;
      kk.f(F_NOLINE).ribbon([x1 + 1.1, y0 + 4.5 - Math.sin(a) * 3, cz - Math.cos(a) * 3], [x1 + 1.1, y0 + 4.5 + Math.sin(a) * 3, cz + Math.cos(a) * 3], 0.5, M.ironDark);
    }
    // 钢索：卷筒 → 井架天轮
    kk.f(F_NOLINE).m(M.ironDark).ribbon([x0 + 20, y0 + 7.2, cz - 2], [L.shaft.cx, L.shaft.sheaveY - 3, L.shaft.cz], 0.7, M.ironDark);
    // 顶
    kk.gable(x0 - 1.5, z0 - 1.5, w + 3, d + 3, H, o.roofH, 'x', M.tin, M.tinB, M.plankB);
    // 门（+z 面）+ 亮窗 + 烟管
    doorZ(kk, z1, x0 + 5, y0, 5, 8);
    winZ(kk, z1, x0 + 13, 5, 4, 3.5, true);
    stovepipe(kk, x0 + 2, z0 + 2, H + 1, H + 5);
  });
  return { smoke: [[x0 + 2.5, H + 5.5, z0 + 2.5]] };
}

// ── 井架 ──
export function buildHeadframe(k) {
  const S = L.shaft, cx = S.cx, cz = S.cz, H = S.h, sp = S.spread, tp = S.top;
  const A = { flag: [cx, 46.5, cz] };
  const leg = (sx, sz, y) => { const t = y / H; const s = sp + (tp - sp) * t; return [cx + sx * s, y, cz + sz * s]; };
  k.group(kk => {
    // 井口石圈 + 黑洞
    kk.m(M.stoneB).box(cx - 5.5, cz - 5.5, 11, 11, 0, 1.6);
    kk.f(F_NOLINE).m(M.dark).flat(cx - 2.6, cz - 2.6, 5.2, 5.2, 1.6, M.dark, 0.03);
    kk.f(0).d(1);
    // 四腿
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kk.m(M.woodDark).strut(leg(sx, sz, 0), leg(sx, sz, H - 2), 1.5, M.woodDark);
    // 横撑 + 交叉撑（三层）
    const levels = [0, 12, 24, 34];
    for (let i = 0; i < levels.length; i++) {
      const y = levels[i];
      if (i > 0) for (const [a, b] of [[[1, 1], [1, -1]], [[1, 1], [-1, 1]], [[-1, -1], [1, -1]], [[-1, -1], [-1, 1]]]) {
        kk.m(M.wood).strut(leg(a[0], a[1], y), leg(b[0], b[1], y), 1, M.wood);
      }
      if (i < levels.length - 1) {
        const y2 = levels[i + 1] === 34 ? 34 : levels[i + 1];
        // +z 面 / +x 面
        xbrace(kk, leg(1, 1, y + 0.5), leg(-1, 1, y + 0.5), leg(-1, 1, y2 - 0.5), leg(1, 1, y2 - 0.5), 0.8);
        xbrace(kk, leg(1, 1, y + 0.5), leg(1, -1, y + 0.5), leg(1, -1, y2 - 0.5), leg(1, 1, y2 - 0.5), 0.8);
      }
    }
    // 顶平台 + 栏杆
    kk.m(M.woodDark).box(cx - 3.8, cz - 3.8, 7.6, 7.6, H - 2, 1.2);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kk.m(M.woodDark).box(cx + sx * 3.5 - 0.4, cz + sz * 3.5 - 0.4, 0.8, 0.8, H - 0.8, 3);
    kk.f(F_NOLINE).m(M.wood).ribbon([cx - 3.5, H + 2, cz + 3.5], [cx + 3.5, H + 2, cz + 3.5], 0.6, M.wood);
    kk.f(F_NOLINE).m(M.wood).ribbon([cx + 3.5, H + 2, cz - 3.5], [cx + 3.5, H + 2, cz + 3.5], 0.6, M.wood);
    kk.f(0).d(1);
    // 天轮（轴沿 x）+ 木护架 + 小顶
    kk.m(M.iron).cylX(cx - 2.6, cx + 2.6, S.sheaveY, cz, 3.5, 14, M.iron);
    kk.m(M.ironDark).cylX(cx + 2.5, cx + 3.1, S.sheaveY, cz, 1, 8, M.ironDark);
    for (const sx of [-1, 1]) {
      kk.m(M.wood).strut([cx + sx * 3.3, H - 0.8, cz - 3.6], [cx + sx * 3.3, S.sheaveY + 4, cz], 1, M.wood);
      kk.m(M.wood).strut([cx + sx * 3.3, H - 0.8, cz + 3.6], [cx + sx * 3.3, S.sheaveY + 4, cz], 1, M.wood);
    }
    kk.gable(cx - 4.3, cz - 4.6, 8.6, 9.2, S.sheaveY + 3.6, 2.6, 'x', M.tin, M.tinB, M.woodDark);
    // 钢索：天轮 → 罐笼
    kk.f(F_NOLINE).m(M.ironDark).ribbon([cx, S.sheaveY - 3.3, cz], [cx, 6.2, cz], 0.7, M.ironDark);
    // 罐笼（井口）
    const g = 2;
    kk.m(M.ironDark).box(cx - g - 0.3, cz - g - 0.3, 2 * g + 0.6, 2 * g + 0.6, 5.5, 0.8);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kk.m(M.ironDark).box(cx + sx * g - 0.35, cz + sz * g - 0.35, 0.7, 0.7, 1.6, 4.2);
    kk.m(M.ironDark).box(cx - g, cz - g, 2 * g, 2 * g, 1.6, 0.5);
    for (let i = -1; i <= 1; i++) {
      kk.f(F_NOLINE).m(M.iron).ribbon([cx + i * 1.2, 2.1, cz + g], [cx + i * 1.2, 5.5, cz + g], 0.35, M.iron);
      kk.f(F_NOLINE).m(M.iron).ribbon([cx + g, 2.1, cz + i * 1.2], [cx + g, 5.5, cz + i * 1.2], 0.35, M.iron);
    }
    // 爬梯（+z 面右侧腿旁）
    const la = leg(1, 1, 0), lb = leg(1, 1, 30);
    kk.m(M.wood).strut([la[0] - 1.2, 0, la[2] + 0.9], [lb[0] - 1.2, 30, lb[2] + 0.9], 0.5, M.wood);
    kk.m(M.wood).strut([la[0] + 1.2, 0, la[2] + 0.9], [lb[0] + 1.2, 30, lb[2] + 0.9], 0.5, M.wood);
    for (let y = 1.5; y < 29; y += 2.4) { const t = y / 30; const p0 = [la[0] + (lb[0] - la[0]) * t, y, la[2] + (lb[2] - la[2]) * t + 0.9]; kk.f(F_NOLINE).ribbon([p0[0] - 1.2, y, p0[2]], [p0[0] + 1.2, y, p0[2]], 0.5, M.wood); }
    // 井口围栏（三面）
    for (let i = -1; i <= 1; i++) {
      kk.m(M.woodDark).box(cx + i * 7 - 0.4, cz + 8.5, 0.8, 0.8, 0, 3.5);
      kk.m(M.woodDark).box(cx + 8.5, cz + i * 7 - 0.4, 0.8, 0.8, 0, 3.5);
    }
    kk.f(F_NOLINE).m(M.wood).ribbon([cx - 7, 3, cz + 8.9], [cx + 7, 3, cz + 8.9], 0.5, M.wood);
    kk.f(F_NOLINE).m(M.wood).ribbon([cx + 8.9, 3, cz - 7], [cx + 8.9, 3, cz + 7], 0.5, M.wood);
    kk.f(0).d(1);
    // 井口牌子
    kk.m(M.woodDark).box(cx + 9.5, cz + 7.5, 0.8, 0.8, 0, 6);
    kk.m(M.woodPale).box(cx + 9.3, cz + 7.6, 1.2, 4.5, 4.5, 2.6);
  });
  return A;
}

// ── 水塔 ──
export function buildWaterTower(k) {
  const W = L.waterTower, x = W.x, z = W.z, H = W.legH, R = W.tankR;
  const leg = (sx, sz, y) => { const t = y / H; const s = 5.5 - 1.2 * t; return [x + sx * s, y, z + sz * s]; };
  k.group(kk => {
    kk.m(M.stoneDark).box(x - 6.5, z - 6.5, 13, 13, 0, 1);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kk.m(M.woodDark).strut(leg(sx, sz, 0), leg(sx, sz, H), 1.2, M.woodDark);
    for (const [y, y2] of [[0, 8], [8, 15], [15, 21]]) {
      if (y > 0) for (const [a, b] of [[[1, 1], [1, -1]], [[1, 1], [-1, 1]], [[-1, -1], [1, -1]], [[-1, -1], [-1, 1]]]) kk.m(M.wood).strut(leg(a[0], a[1], y), leg(b[0], b[1], y), 0.9, M.wood);
      xbrace(kk, leg(1, 1, y + 0.4), leg(-1, 1, y + 0.4), leg(-1, 1, y2 - 0.4), leg(1, 1, y2 - 0.4), 0.7);
      xbrace(kk, leg(1, 1, y + 0.4), leg(1, -1, y + 0.4), leg(1, -1, y2 - 0.4), leg(1, 1, y2 - 0.4), 0.7);
    }
    kk.m(M.woodDark).box(x - 5, z - 5, 10, 10, H, 0.8);
    // 罐体 + 铁箍 + 锥顶
    kk.m(M.plankB).cyl(x, z, R, H + 0.8, W.tankH, 12, M.plankB);
    kk.m(M.ironDark).cyl(x, z, R + 0.15, H + 2.5, 0.7, 12, M.ironDark);
    kk.m(M.ironDark).cyl(x, z, R + 0.15, H + 6, 0.7, 12, M.ironDark);
    kk.m(M.tin).cyl(x, z, R + 0.9, H + 0.8 + W.tankH, 3.5, 12, M.tin, 0.6);
    kk.m(M.ironDark).box(x - 0.3, z - 0.3, 0.6, 0.6, H + 0.8 + W.tankH + 3.5, 1.2);
    // 罐梯（+x 侧）
    kk.m(M.wood).box(x + R + 0.3, z - 1.3, 0.5, 0.5, 0, H + W.tankH + 1);
    kk.m(M.wood).box(x + R + 0.3, z + 0.8, 0.5, 0.5, 0, H + W.tankH + 1);
    for (let y = 1.5; y < H + W.tankH; y += 2.2) kk.f(F_NOLINE).ribbon([x + R + 0.5, y, z - 1.2], [x + R + 0.5, y, z + 1.2], 0.5, M.wood);
    // 出水管 + 水槽
    kk.m(M.iron).box(x - 0.4, z + R - 0.5, 0.8, 0.8, 3, H - 3 + 0.8);
    kk.m(M.iron).box(x - 0.4, z + R - 0.5, 0.8, 6, 3, 0.8);
    kk.m(M.woodDark).box(x - 3.5, z + R + 4, 7, 3.5, 0, 2.2);
    kk.m(M.wood).box(x - 3, z + R + 4.5, 6, 2.5, 0.5, 1.6);
    kk.f(F_EMIT | F_NOLINE).m(M.water).flat(x - 2.8, z + R + 4.7, 5.6, 2.1, 2.2, M.water, 0.02);
    kk.f(0).d(1);
  });
}

// ── 锻铁房 ──
export function buildForge(k) {
  const F = L.forge, x0 = F.x, z0 = F.z, w = F.w, d = F.d, x1 = x0 + w, z1 = z0 + d, H = F.wallH, y0 = 1;
  const cx = x0 + w / 2, cz = z0 + d / 2;
  k.group(kk => {
    kk.m(M.stoneDark).box(x0 - 0.5, z0 - 0.5, w + 1, d + 1, 0, y0);
    const ref = [cx, 6, cz];
    kk.m(M.stone);
    kk.quad([x0, y0, z1], [x1, y0, z1], [x1, H, z1], [x0, H, z1], ref);
    kk.quad([x1, y0, z1], [x1, y0, z0], [x1, H, z0], [x1, H, z1], ref);
    kk.quad([x0, y0, z0], [x1, y0, z0], [x1, H, z0], [x0, H, z0], ref);
    kk.quad([x0, y0, z0], [x0, y0, z1], [x0, H, z1], [x0, H, z0], ref);
    // 石块缝：错缝横线 + 竖线
    for (let y = y0 + 1.6; y < H - 0.5; y += 1.6) {
      kk.f(F_NOLINE).m(M.stoneDark).wallZ(z1, x0, x1, y - 0.15, y + 0.15, M.stoneDark, 1, 0.05);
      kk.f(F_NOLINE).m(M.stoneDark).wallX(x1, z0, z1, y - 0.15, y + 0.15, M.stoneDark, 1, 0.05);
      for (let x = x0 + ((Math.round(y / 1.6) % 2) ? 1.5 : 3); x < x1 - 0.5; x += 3) kk.f(F_NOLINE).m(M.stoneDark).wallZ(z1, x - 0.15, x + 0.15, y - 1.6, y, M.stoneDark, 1, 0.05);
      for (let z = z0 + ((Math.round(y / 1.6) % 2) ? 2 : 4); z < z1 - 0.5; z += 4) kk.f(F_NOLINE).m(M.stoneDark).wallX(x1, z - 0.15, z + 0.15, y - 1.6, y, M.stoneDark, 1, 0.05);
    }
    kk.f(0).d(1);
    kk.gable(x0 - 1.5, z0 - 1.5, w + 3, d + 3, H, 5, 'x', M.tin, M.tinB, M.stone);
    // 炉火门：砖拱 + 内部发红
    kk.m(M.brick).wallZ(z1, x0 + 3.5, x0 + 9.5, y0 - 0.2, 7.5, M.brick, 1, 0.08);
    kk.f(F_EMIT | F_NOLINE).m(M.forge).wallZ(z1, x0 + 4.5, x0 + 8.5, y0, 6.5, M.forge, 1, 0.16);
    kk.f(F_NOLINE).m(M.dark).wallZ(z1, x0 + 5, x0 + 8, y0, 4.2, M.dark, 1, 0.22);
    kk.f(F_EMIT | F_NOLINE).m(M.forge).wallZ(z1, x0 + 5.5, x0 + 7.5, y0, 2.4, M.forge, 1, 0.28);
    kk.f(0).d(1);
    // 炉火窗（+z 面右侧，橙光）
    winZ(kk, z1, x0 + 12, 4, 4, 3.5, true, M.brick);
    kk.f(F_EMIT | F_NOLINE).m(M.forge).wallZ(z1, x0 + 12, x0 + 16, 4, 7.5, M.forge, 1, 0.14);
    kk.f(0).d(1);
    // 砖烟囱
    chimney(kk, x0 + 1.5, z0 + 1, 2.6, 0, H + 7, M.brick, M.stoneDark);
    for (let y = 3; y < H + 6; y += 1.4) kk.f(F_NOLINE).m(M.rustDark).wallZ(z0 + 3.6, x0 + 1.5, x0 + 4.1, y - 0.15, y + 0.15, M.rustDark, 1, 0.05);
    kk.f(0).d(1);
    // 门外：铁砧（树桩上）/ 淬火桶 / 工作台 / 铁料
    kk.m(M.trunk).cyl(x0 + 11, z1 + 3, 1.4, 0, 2.4, 8, M.trunk);
    kk.m(M.ironDark).box(x0 + 9.6, z1 + 2.2, 2.8, 1.6, 2.4, 1);
    kk.m(M.ironDark).box(x0 + 12.2, z1 + 2.5, 1.4, 1, 2.6, 0.7);
    kk.m(M.plankB).cyl(x0 + 2, z1 + 3.5, 1.5, 0, 3, 8, M.plankB);
    kk.f(F_EMIT | F_NOLINE).m(M.water).flat(x0 + 0.8, z1 + 2.3, 2.4, 2.4, 3, M.water, 0.02);
    kk.m(M.wood).box(x1 + 0.5, z1 - 6, 3, 6, 0, 2.6);
    kk.m(M.woodPale).box(x1 + 0.3, z1 - 6.2, 3.4, 6.4, 2.6, 0.5);
    kk.m(M.iron).box(x1 + 0.8, z1 - 5, 2, 0.8, 3.1, 0.8);
  });
  return { smoke: [[x0 + 2.8, H + 8, z0 + 2.3]], glow: [x0 + 6.5, z1 + 3] };
}

// ── 敞棚 ──
export function buildShed(k) {
  const S = L.shed, x0 = S.x, z0 = S.z, w = S.w, d = S.d, x1 = x0 + w, z1 = z0 + d;
  k.group(kk => {
    // 6 根柱：后高前低
    const posts = [[x0, z0], [x0 + w / 2, z0], [x1 - 1, z0], [x0, z1 - 1], [x0 + w / 2, z1 - 1], [x1 - 1, z1 - 1]];
    for (const [px, pz] of posts) {
      const h = pz === z0 ? 13 : 10.5;
      kk.m(M.stoneDark).box(px - 0.3, pz - 0.3, 1.6, 1.6, 0, 0.6);
      kk.m(M.woodDark).box(px, pz, 1, 1, 0.6, h - 0.6);
    }
    kk.m(M.woodDark).box(x0, z0, w, 0.8, 12.1, 0.8);
    kk.m(M.woodDark).box(x0, z1 - 0.8, w, 0.8, 9.6, 0.8);
    kk.m(M.woodDark).box(x0, z0, 0.8, d, 11.2, 0.8);
    kk.m(M.woodDark).box(x1 - 0.8, z0, 0.8, d, 11.2, 0.8);
    // 后墙 + 两侧半高木板墙
    kk.m(M.plankDark).box(x0 + 0.2, z0, w - 0.4, 0.6, 0.6, 11.5);
    kk.m(M.plankDark).box(x0, z0 + 2, 0.6, d - 4, 0.6, 6);
    // 斜撑
    xbrace(kk, [x0 + 0.5, 7, z1 - 0.5], [x0 + w / 2 + 0.5, 7, z1 - 0.5], [x0 + w / 2 + 0.5, 9.6, z1 - 0.5], [x0 + 0.5, 9.6, z1 - 0.5], 0.7);
    xbrace(kk, [x1 - 0.5, 7, z0 + 0.5], [x1 - 0.5, 7, z1 - 0.5], [x1 - 0.5, 9.6, z1 - 0.5], [x1 - 0.5, 12.1, z0 + 0.5], 0.7);
    // 棚顶（铁皮，向 +z 倾斜）+ 接缝
    kk.m(M.tin).shed(x0 - 1.2, z0 - 1.2, w + 2.4, d + 2.4, 12.8, 0, 0, -2.5, -2.5, M.tin);
    for (let s = x0 + 1; s < x1 - 0.5; s += 3.5) kk.f(F_NOLINE).m(M.tinB).quad([s - 0.15, 10.35, z1 + 1.2], [s + 0.15, 10.35, z1 + 1.2], [s + 0.15, 12.85, z0 - 1.2], [s - 0.15, 12.85, z0 - 1.2], [s, 7, (z0 + z1) / 2]);
    // 地台：碎石
    kk.m(M.gravel).flat(x0 - 0.5, z0 - 0.5, w + 1, d + 1, 0, M.gravel, 0.05);
    kk.f(0).d(1);
    // 棚下：备用矿车箱（无轮）/ 工作台 / 铁料
    kk.m(M.rust).box(x0 + 3, z0 + 3, 6, 5, 0.5, 3.5);
    kk.m(M.rustDark).box(x0 + 2.7, z0 + 2.7, 6.6, 5.6, 4, 0.5);
    kk.m(M.wood).box(x0 + 14, z0 + 3, 7, 2.5, 0, 2.8);
    kk.m(M.woodPale).box(x0 + 13.8, z0 + 2.8, 7.4, 2.9, 2.8, 0.5);
    kk.m(M.iron).box(x0 + 16, z0 + 3.2, 1.2, 1.2, 3.3, 1.4);
    kk.m(M.iron).box(x0 + 18.5, z0 + 3.5, 2.5, 0.6, 3.3, 0.6);
    ladder(kk, x1 - 2.5, z1 - 2.2, 0, 10, 'z');
    // 棚边油桶
    for (let i = 0; i < 3; i++) drum(kk, x0 + 23 + (i % 2) * 2.6, z0 + 12 + Math.floor(i / 2) * 2.6, i === 1 ? M.rustB : M.tarp);
  });
}

// ── 火药库（台地上的小石屋）──
export function buildPowderHouse(k) {
  const P = L.powderHouse, y = L.bench.y;
  const x0 = P.x, z0 = P.z, w = P.w, d = P.d, x1 = x0 + w, z1 = z0 + d, H = 7;
  const cx = x0 + w / 2, cz = z0 + d / 2;
  k.group(kk => {
    kk.m(M.stone).box(x0, z0, w, d, y, H);
    for (let yy = y + 1.5; yy < y + H - 0.5; yy += 1.5) {
      kk.f(F_NOLINE).m(M.stoneDark).wallZ(z1, x0, x1, yy - 0.15, yy + 0.15, M.stoneDark, 1, 0.05);
      kk.f(F_NOLINE).m(M.stoneDark).wallX(x1, z0, z1, yy - 0.15, yy + 0.15, M.stoneDark, 1, 0.05);
    }
    kk.f(0).d(1);
    kk.gable(x0 - 1.2, z0 - 1.2, w + 2.4, d + 2.4, y + H, 3.5, 'x', M.tin, M.tinB, M.stone);
    // 铁门 + 避雷针
    kk.m(M.ironDark).wallZ(z1, x0 + 3.5, x0 + 8.5, y, y + 5.5, M.ironDark, 1, 0.1);
    for (let xx = x0 + 4.5; xx < x0 + 8.4; xx += 1.3) kk.f(F_NOLINE).m(M.iron).wallZ(z1, xx - 0.15, xx + 0.15, y + 0.3, y + 5.2, M.iron, 1, 0.16);
    kk.f(0).d(1);
    kk.m(M.iron).box(cx - 0.25, cz - 0.25, 0.5, 0.5, y + H + 3, 7);
    kk.m(M.steel).octa(cx, y + H + 10.3, cz, 0.7, 0.7, 0.7, M.steel);
    // 门口的警示牌
    kk.m(M.woodDark).box(x1 + 2, z1 + 1, 0.7, 0.7, y, 4.5);
    kk.m(M.woodPale).box(x1 + 1.5, z1 + 1.1, 1.7, 0.4, y + 3, 2.2);
  });
}

// ── 坑口房：洞口木框 + 轨道上方的雨棚 ──
export function buildPortal(k) {
  const P = L.portal, y = L.bench.y, x0 = P.x, z = P.z, w = P.w, h = P.h;
  const cx = x0 + w / 2;
  k.group(kk => {
    // 洞口黑
    kk.f(F_NOLINE).m(M.dark).wallZ(z + 0.1, x0, x0 + w, y, y + h, M.dark, 1, 0);
    // 洞口里的一点微光（轨道延伸进去）
    kk.f(F_EMIT | F_NOLINE).m(M.lamp).wallZ(z + 0.1, cx - 0.8, cx + 0.8, y + h - 3, y + h - 1.6, M.lamp, 1, 0.04);
    kk.f(0).d(1);
    // 木框：两根立柱 + 顶梁 + 斜撑
    kk.m(M.woodDark).box(x0 - 1.2, z - 0.6, 1.4, 1.4, y, h + 1.2);
    kk.m(M.woodDark).box(x0 + w - 0.2, z - 0.6, 1.4, 1.4, y, h + 1.2);
    kk.m(M.woodDark).box(x0 - 1.6, z - 0.6, w + 3.2, 1.4, y + h + 1.2, 1.6);
    kk.m(M.wood).strut([x0 - 0.5, y + h - 3, z + 0.3], [x0 + 2.5, y + h + 1.2, z + 0.3], 0.8, M.wood);
    kk.m(M.wood).strut([x0 + w + 0.5, y + h - 3, z + 0.3], [x0 + w - 2.5, y + h + 1.2, z + 0.3], 0.8, M.wood);
    // 雨棚：双坡，后坡插进岩体，前坡伸出轨道上方
    kk.gable(cx - 11, z - 11, 22, 21, y + h + 2.8, 3.5, 'x', M.tin, M.tinB, M.woodDark);
    kk.m(M.woodDark).box(cx - 10.5, z + 8.5, 1.2, 1.2, y, h + 2.8);
    kk.m(M.woodDark).box(cx + 9.3, z + 8.5, 1.2, 1.2, y, h + 2.8);
    kk.m(M.woodDark).box(cx - 10.5, z + 8.5, 21, 0.8, y + h + 2, 0.8);
    // 洞口顶上的牌子
    kk.m(M.woodPale).box(cx - 4, z + 0.2, 8, 0.4, y + h + 1.4, 2.2);
    kk.f(F_EMIT | F_NOLINE).sprite(cx, z + 0.7, y + h + 1.5, ['.#.#.#..', '.#.#.##.', '.#.#..#.', '.#####..', '...#....', '...#....'], { '#': M.dark });
  });
}

export function buildBuildings(k) {
  const A = { smoke: [], doors: [], glows: [], flag: null };
  // A.smoke[0] 固定是选矿楼烟囱（world.js 给它最大的烟）
  A.smoke.push(...buildBreaker(k).smoke);
  const v = buildVillage(k);
  A.smoke.push(...v.smoke); A.doors.push(...v.doors);
  A.smoke.push(...buildWinch(k).smoke);
  A.flag = buildHeadframe(k).flag;
  buildWaterTower(k);
  const f = buildForge(k);
  A.smoke.push(...f.smoke); A.glows.push(f.glow);
  buildShed(k);
  buildPowderHouse(k);
  buildPortal(k);
  return A;
}
