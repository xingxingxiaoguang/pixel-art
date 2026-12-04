// 建筑：民居生成器（马头墙 / 硬山）、石拱桥、水阁、宝塔、亭子
import { BRIDGE, WATER_Y } from './config.js';
import { M } from './palette.js';
import { L } from './layout.js';
import { Kit, F_EMIT, F_NOLINE } from './kit.js';

const LIFT = 2.5;   // 与 kit.roof 的翼角起翘一致

// 四面墙（无顶无底）
function walls4(k, x, z, w, d, y0, y1, m) {
  k.m(m);
  k.quad([x, y0, z + d], [x + w, y0, z + d], [x + w, y1, z + d], [x, y1, z + d], [x + w / 2, (y0 + y1) / 2, z + d - 1]);
  k.quad([x + w, y0, z], [x + w, y0, z + d], [x + w, y1, z + d], [x + w, y1, z], [x + w - 1, (y0 + y1) / 2, z + d / 2]);
  k.quad([x, y0, z], [x, y0, z + d], [x, y1, z + d], [x, y1, z], [x + 1, (y0 + y1) / 2, z + d / 2]);
  k.quad([x, y0, z], [x + w, y0, z], [x + w, y1, z], [x, y1, z], [x + w / 2, (y0 + y1) / 2, z + 1]);
}

// 腰檐：贴墙一圈薄薄的斜瓦，外缘挑出 out、低 1 px
function skirt(k, x, z, w, d, y, out, m, mB, mE) {
  const xo = x - out, zo = z - out, X1 = x + w, Z1 = z + d, XO = X1 + out, ZO = Z1 + out;
  const inside = [x + w / 2, y - 3, z + d / 2];
  const col = i => (i % 2 ? mB : m);
  const nx = Math.round((XO - xo) / 2), nz = Math.round((ZO - zo) / 2);
  k.grid((i, j) => [xo + (XO - xo) * i / nx, j ? y - 1 : y, j ? ZO : Z1], nx, 1, col, inside);
  k.grid((i, j) => [xo + (XO - xo) * i / nx, j ? y - 1 : y, j ? zo : z], nx, 1, col, inside);
  k.grid((i, j) => [j ? XO : X1, j ? y - 1 : y, zo + (ZO - zo) * i / nz], nz, 1, col, inside);
  k.grid((i, j) => [j ? x : xo, j ? y - 1 : y, zo + (ZO - zo) * i / nz], nz, 1, col, inside);
  k.m(mE).box(xo, zo, XO - xo, ZO - zo, y - 2, 1);
}

// ── 马头墙：x = xf 的平面（踏步沿 z）──
function steppedGableX(k, xf, z0, d, wallH, roofH, dir, mW, mL) {
  const zm = z0 + d / 2;
  const H = roofH + LIFT;
  const tops = [wallH + roofH + 1.2, wallH + 0.62 * H + 1, wallH + 0.28 * H + 1];
  const heightFn = zz => { const v = Math.abs(zz + 0.5 - zm) / (d / 2); const s = Math.min(2, Math.floor(v * 3)); return [wallH - 0.5, Math.round(tops[s])]; };
  const segs = k.profileX(xf, z0, z0 + d, heightFn, mW, dir);
  for (const s of segs) {
    k.m(mL).box(dir > 0 ? xf - 0.5 : xf - 1.0, s.z0 - 0.3, 1.5, s.z1 - s.z0 + 0.6, s.y1, 1);
    if (s.y1 < tops[0]) {
      const end = (s.z0 + s.z1) / 2 < zm ? s.z0 - 0.3 : s.z1 - 1.2;
      k.m(mL).box(dir > 0 ? xf - 0.7 : xf - 0.8, end, 1.5, 1.5, s.y1 + 1, 0.8);
    }
  }
}
// ── 马头墙：z = zf 的平面（踏步沿 x）──
function steppedGableZ(k, zf, x0, w, wallH, roofH, dir, mW, mL) {
  const xm = x0 + w / 2;
  const H = roofH + LIFT;
  const tops = [wallH + roofH + 1.2, wallH + 0.62 * H + 1, wallH + 0.28 * H + 1];
  const heightFn = xx => { const v = Math.abs(xx + 0.5 - xm) / (w / 2); const s = Math.min(2, Math.floor(v * 3)); return [wallH - 0.5, Math.round(tops[s])]; };
  const segs = k.profileZ(zf, x0, x0 + w, heightFn, mW, dir);
  for (const s of segs) {
    k.m(mL).box(s.x0 - 0.3, dir > 0 ? zf - 0.5 : zf - 1.0, s.x1 - s.x0 + 0.6, 1.5, s.y1, 1);
    if (s.y1 < tops[0]) {
      const end = (s.x0 + s.x1) / 2 < xm ? s.x0 - 0.3 : s.x1 - 1.2;
      k.m(mL).box(end, dir > 0 ? zf - 0.7 : zf - 0.8, 1.5, 1.5, s.y1 + 1, 0.8);
    }
  }
}

// ── 门 / 窗 / 灯笼 / 布篷 / 旗杆 ──
function door(k, x, zf, y, w = 6, h = 9) {
  k.wallZ(zf, x, x + w, y, y + h, M.woodDark, 1, 0.06);
  k.wallZ(zf, x + 1, x + w - 1, y, y + h - 1, M.wood, 1, 0.12);
  k.wallZ(zf, x + w / 2, x + w / 2 + 1, y, y + h - 1, M.woodDark, 1, 0.18);   // 门缝
  k.wallZ(zf, x + 1, x + w - 1, y + h - 2, y + h - 1, M.woodPale, 1, 0.18);    // 门楣
}
function window_(k, x, zf, y, w = 6, h = 5) {
  k.wallZ(zf, x, x + w, y, y + h, M.woodDark, 1, 0.06);
  k.wallZ(zf, x + 1, x + w - 1, y + 1, y + h - 1, M.paper, 1, 0.12);
  k.wallZ(zf, x + 1, x + w - 1, y + Math.floor(h / 2), y + Math.floor(h / 2) + 1, M.woodDark, 1, 0.18);   // 横棂
  k.wallZ(zf, x + Math.floor(w / 2), x + Math.floor(w / 2) + 1, y + 1, y + h - 1, M.woodDark, 1, 0.18);   // 竖棂
}
const LANTERN = ['.k.', 'RRR', 'RRR', '.r.', '.k.', '.w.'];
const LANTERN_MAP = { k: M.woodDark, R: M.lantern, r: M.lacquer, w: M.woodPale };
export function lantern(k, x, z, yTop) { k.sprite(x, z, yTop - 6, LANTERN, LANTERN_MAP, { bias: 0.25 }); }

// 布篷：从墙面斜挑出去的条纹布
function awning(k, x, zf, w, out, yWall, yEdge) {
  const inside = [x + w / 2, yEdge - 3, zf];
  const n = Math.max(2, Math.round(w / 2));
  k.grid((i, j) => [x + w * i / n, j ? yEdge : yWall, j ? zf + out : zf], n, 1, i => (i % 4 < 2 ? M.cloth : M.indigo), inside);
  k.wallZ(zf + out, x, x + w, yEdge - 1, yEdge, M.indigo, 1, 0);
  k.m(M.wood).box(x, zf + out - 1, 1, 1, 0, yEdge - 1);
  k.m(M.wood).box(x + w - 1, zf + out - 1, 1, 1, 0, yEdge - 1);
}
function flagPole(k, x, z, h) {
  k.m(M.woodDark).box(x, z, 1, 1, 0, h);
  k.m(M.woodDark).box(x, z, 2, 1, h - 1, 0.6);
}
export const flagPos = [];   // 每面旗的位置（旗面是动画，fx 用）

// ── 民居 ──
// o: x z w d ridge('x'|'z') storeys gable('matou'|'plain') far lanterns shop wallH roofH y0
export function house(k, o) {
  const { x, z, w, d } = o;
  const ridge = o.ridge || 'x';
  const st = o.storeys || 1;
  const far = !!o.far;
  const y0 = o.y0 ?? 0;
  const base = y0 + 2;
  const wallH = y0 + (o.wallH ?? (st === 2 ? 22 : 12));
  const roofH = o.roofH ?? Math.max(5, Math.round(Math.min(ridge === 'x' ? d : w, 32) * 0.26));
  const matou = (o.gable || 'matou') === 'matou';
  const mW = M.wall, mT = M.tile, mTB = M.tileB;   // 远排不再用专门的淡色材质，空气透视交给雾
  const split = st === 2 ? y0 + Math.round((wallH - y0) * 0.45) : wallH;

  k.m(M.stoneDark).box(x, z, w, d, y0, 2);
  walls4(k, x, z, w, d, base, split, mW);
  let ux = x, uz = z, uw = w, ud = d;
  if (st === 2) {
    skirt(k, x, z, w, d, split + 0.5, 1.5, mT, mTB, M.eave);
    ux = x - 1; uz = z - 1; uw = w + 2; ud = d + 2;
    walls4(k, ux, uz, uw, ud, split, wallH, mW);
    k.m(M.lacquer).box(ux + uw - 1, uz + ud - 1, 1, 1, split, wallH - split);
  }
  k.roof({ x: ux, z: uz, w: uw, d: ud, y: wallH, h: roofH, axis: ridge, m: mT, mB: mTB, endOverhang: matou ? -0.3 : 2 });
  if (ridge === 'x') {
    if (matou) { steppedGableX(k, ux + uw, uz, ud, wallH, roofH, 1, mW, M.ridge); steppedGableX(k, ux, uz, ud, wallH, roofH, -1, mW, M.ridge); }
    else {
      const zm = uz + ud / 2, X1 = ux + uw;
      k.m(mW).tri([X1, wallH, uz], [X1, wallH, uz + ud], [X1, wallH + roofH, zm], [X1 - 1, wallH, zm]);
      k.tri([ux, wallH, uz], [ux, wallH, uz + ud], [ux, wallH + roofH, zm], [ux + 1, wallH, zm]);
    }
  } else {
    if (matou) { steppedGableZ(k, uz + ud, ux, uw, wallH, roofH, 1, mW, M.ridge); steppedGableZ(k, uz, ux, uw, wallH, roofH, -1, mW, M.ridge); }
    else {
      const xm = ux + uw / 2, Z1 = uz + ud;
      k.m(mW).tri([ux, wallH, Z1], [ux + uw, wallH, Z1], [xm, wallH + roofH, Z1], [xm, wallH, Z1 - 1]);
      k.tri([ux, wallH, uz], [ux + uw, wallH, uz], [xm, wallH + roofH, uz], [xm, wallH, uz + 1]);
    }
  }
  if (far) return;

  // 立面：门 + 窗（+z 面）；山墙一个小高窗（+x 面）
  const zf = uz + ud;
  door(k, ux + Math.round(uw * 0.2), zf, base);
  window_(k, ux + Math.round(uw * 0.6), zf, base + 4, 6, 5);
  if (st === 2) {
    window_(k, ux + Math.round(uw * 0.2), zf, split + 3, 6, 5);
    window_(k, ux + Math.round(uw * 0.62), zf, split + 3, 7, 5);
  }
  if (ridge === 'z') k.wallX(ux + uw, uz + Math.round(ud * 0.35), uz + Math.round(ud * 0.35) + 4, wallH - 5, wallH - 1, M.woodDark, 1, 0.06);
  if (o.lanterns) { lantern(k, ux + 2, zf + 1, wallH - 1); lantern(k, ux + uw - 2, zf + 1, wallH - 1); }
  if (o.shop) {
    awning(k, ux + 1, zf + 0.5, uw - 2, 4, split - 1, split - 4);
    const h = Math.min(wallH + roofH + 6, y0 + 30);
    flagPole(k, ux + uw - 1, zf + 2, h);
    if (!o.silent) flagPos.push({ x: ux + uw - 1 + 1.5, z: zf + 2, y: h - 1 });
  }
}

// ── 石拱桥 ──
export function archBridge(k) {
  const { x0, w, z0, z1, zc } = BRIDGE;
  const r = BRIDGE.r, ys = WATER_Y - 1;
  const X1 = x0 + w, half = (z1 - z0) / 2 - 1;
  const deck = z => Math.round(4 + 10 * (1 - ((z + 0.5 - zc) / half) ** 2));
  const archY = z => { const dz = z + 0.5 - zc; return Math.abs(dz) < r ? Math.round((ys + Math.sqrt(r * r - dz * dz)) * 2) / 2 : null; };
  const heightFn = z => { const a = archY(z); return a === null ? [0, deck(z)] : [a, deck(z)]; };
  k.profileX(X1, z0, z1, heightFn, M.stone, 1);              // 近侧墙（可见）
  k.profileX(x0, z0, z1, heightFn, M.stone, -1);             // 远侧墙外表面（投影）
  k.profileX(x0 + 0.02, z0, z1, heightFn, M.stoneDark, 1);   // 远侧墙内表面（透过拱看到）
  // 拱腹：台阶状的弧形顶，朝下
  const segs = [];
  for (let z = Math.floor(zc - r); z < zc + r; z++) { const a = archY(z); if (a === null) continue; if (segs.length && segs[segs.length - 1].y === a) segs[segs.length - 1].z1++; else segs.push({ z0: z, z1: z + 1, y: a }); }
  for (const s of segs) k.m(M.stoneDark).quad([x0, s.y, s.z0], [X1, s.y, s.z0], [X1, s.y, s.z1], [x0, s.y, s.z1], [x0 + w / 2, s.y + 3, zc]);
  for (let i = 0; i + 1 < segs.length; i++) {
    const a = segs[i], b = segs[i + 1]; const zz = a.z1, lo = Math.min(a.y, b.y), hi = Math.max(a.y, b.y);
    if (a.y === b.y) continue;
    const ref = [x0 + w / 2, (lo + hi) / 2, a.y > b.y ? a.z0 : b.z1];   // 朝向低的一侧
    k.m(M.stoneDark).quad([x0, lo, zz], [X1, lo, zz], [X1, hi, zz], [x0, hi, zz], ref);
  }
  // 桥面：踏步 + 起拱；每级踏步的鼻端压一条深色线，从上方也能看出是台阶
  for (let z = z0; z < z1; z++) {
    const y = deck(z);
    k.m(M.stoneB).quad([x0 + 1, y, z], [X1 - 1, y, z], [X1 - 1, y, z + 1], [x0 + 1, y, z + 1], [x0 + w / 2, y - 1, z + 0.5]);
    k.m(M.stone).wallX(X1, z, z + 1, y - 1, y, M.stone, 1, 0.05);
    if (z + 1 < z1) {
      const yn = deck(z + 1);
      if (yn !== y) {
        const lo = Math.min(y, yn), hi = Math.max(y, yn), ref = [x0 + w / 2, (lo + hi) / 2, y > yn ? z + 1.5 : z - 0.5];
        k.m(M.stone).quad([x0 + 1, lo, z + 1], [X1 - 1, lo, z + 1], [X1 - 1, hi, z + 1], [x0 + 1, hi, z + 1], ref);
        const za = y > yn ? z + 0.6 : z + 1, zb = za + 0.4;   // 落在高一级的踏面上，贴着边界
        k.m(M.slabJoint).quad([x0 + 1, hi + 0.03, za], [X1 - 1, hi + 0.03, za], [X1 - 1, hi + 0.03, zb], [x0 + 1, hi + 0.03, zb], [x0 + w / 2, hi - 1, z + 0.5]);
      }
    }
  }
  // 拱券：沿拱弧一圈略亮的券石 + 拱心石
  for (let z = Math.floor(zc - r); z < zc + r; z++) {
    const a = archY(z); if (a === null) continue;
    k.m(M.stoneB).quad([X1 + 0.02, a, z], [X1 + 0.02, a + 1.5, z], [X1 + 0.02, a + 1.5, z + 1], [X1 + 0.02, a, z + 1], [X1 + 2, a, z + 0.5]);
  }
  k.m(M.stoneB).box(X1 - 0.5, zc - 1, 1, 2, archY(zc) + 1.5, 2);
  // 石栏（两面）+ 压顶
  for (const [xx, dir] of [[x0 + 1, 1], [X1 - 1, 1], [x0 + 1, -1], [X1 - 1, -1]]) k.profileX(xx, z0, z1, z => [deck(z), deck(z) + 2], M.stone, dir);
  for (let z = z0; z < z1; z++) { const y = deck(z) + 2; k.m(M.stoneB).box(x0 + 0.5, z, 2, 1, y, 0.6); k.m(M.stoneB).box(X1 - 2.5, z, 2, 1, y, 0.6); }
  // 引桥台阶
  for (let i = 0; i < 3; i++) {
    k.m(M.stone).box(x0, z0 - 6 + i * 2, w, 2, 0, 1 + i);
    k.m(M.stone).box(x0, z1 + i * 2, w, 2, 0, 3 - i);
  }
  // 望柱
  for (const zz of [z0 + 1, zc, z1 - 1]) for (const xx of [x0 + 0.5, X1 - 1.5]) k.m(M.stoneB).box(xx, zz, 1, 1, deck(Math.round(zz)) + 2, 1.5);
}

// ── 水阁：一半架在水上 ──
export function waterHouse(k) {
  const { x, z, w, d } = L.waterHouse;
  for (const [px, pz] of [[x + 2, z + 16], [x + 2, z + d - 2], [x + w - 2, z + 16], [x + w - 2, z + d - 2], [x + w / 2, z + d - 2]]) k.m(M.woodDark).box(px, pz, 1, 1, -6, 7);
  k.m(M.wood).box(x - 1, z, w + 2, d + 1, 0, 1);
  for (let i = 0; i <= w + 1; i += 5) k.m(M.lacquer).box(x - 1 + i, z + d, 1, 1, 1, 3);
  k.m(M.lacquer).box(x - 1, z + d, w + 2, 1, 3, 0.7);
  house(k, { x, z, w, d: d - 4, ridge: 'x', storeys: 1, gable: 'matou', wallH: 11, roofH: 6, y0: 1, lanterns: true });
  const zf = z + d - 4;
  window_(k, x + 3, zf, 6, 7, 6);
  window_(k, x + w - 11, zf, 6, 7, 6);
}

// ── 四坡顶（宝塔 / 亭子）：方锥，四角起翘 ──
function pyramidRoof(k, cx, cz, w, y, h, lift, m, mB, mE) {
  const x0 = cx - w / 2, z0 = cz - w / 2, n = 8;
  const inside = [cx, y - 1, cz];
  const c = t => { const a = Math.abs(t); const s = Math.max(0, (a - 0.55) / 0.45); return s * s * (3 - 2 * s); };
  k.grid((i, j) => {
    const u = (i / n - 0.5) * 2, v = (j / n - 0.5) * 2;
    return [x0 + (i / n) * w, y + h * (1 - Math.max(Math.abs(u), Math.abs(v))) + lift * c(u) * c(v), z0 + (j / n) * w];
  }, n, n, (i, j) => ((i + j) % 2 ? mB : m), inside);
  k.m(mE).box(x0, z0, w, 1, y - 1, 1); k.m(mE).box(x0, z0 + w - 1, w, 1, y - 1, 1);
  k.m(mE).box(x0, z0, 1, w, y - 1, 1); k.m(mE).box(x0 + w - 1, z0, 1, w, y - 1, 1);
}

// ── 宝塔：五层，预混雾色 ──
export function pagoda(k) {
  const { x, z, w, d } = L.pagoda;
  const cx = x + w / 2, cz = z + d / 2;
  k.m(M.stoneB).box(x - 3, z - 3, w + 6, d + 6, 0, 2);
  let y = 2, bw = w;
  for (let t = 0; t < 5; t++) {
    walls4(k, cx - bw / 2, cz - bw / 2, bw, bw, y, y + 6, M.wallFar);
    pyramidRoof(k, cx, cz, bw + 8, y + 6, 4, 2, M.tileFar, M.tileFar, M.eave);
    y += 9; bw = Math.max(8, bw - 2);
  }
  const apex = y - 9 + 10;    // 顶层屋面最高点 ≈ 檐口 + h + lift
  k.m(M.ridge).box(cx - 1, cz - 1, 2, 2, apex - 1, 1.5);
  k.m(M.iron).box(cx - 0.4, cz - 0.4, 0.8, 0.8, apex + 0.5, 6);
  k.m(M.glow).f(F_EMIT | F_NOLINE).box(cx - 0.7, cz - 0.7, 1.4, 1.4, apex + 6.5, 1.2).f(0);
}

// ── 亭子 ──
export function pavilion(k) {
  const { x, z, w, d } = L.pavilion;
  k.m(M.stoneDark).box(x - 1, z - 1, w + 2, d + 2, 0, 0.5);
  k.m(M.stone).box(x, z, w, d, 0.5, 0.5);
  for (const [px, pz] of [[x + 1, z + 1], [x + w - 2, z + 1], [x + 1, z + d - 2], [x + w - 2, z + d - 2]]) k.m(M.lacquer).box(px, pz, 1, 1, 1, 12);
  // 坐凳栏杆：三面，+z 面中间留口
  k.m(M.lacquer).box(x + 1, z + 1, w - 2, 1, 3, 1);
  k.m(M.lacquer).box(x + 1, z + 1, 1, d - 2, 3, 1);
  k.m(M.lacquer).box(x + w - 2, z + 1, 1, d - 2, 3, 1);
  k.m(M.lacquer).box(x + 1, z + d - 2, 4, 1, 3, 1);
  k.m(M.lacquer).box(x + w - 5, z + d - 2, 4, 1, 3, 1);
  // 梁枋
  k.m(M.lacquer).box(x + 1, z + 1, w - 2, 1, 11, 1); k.m(M.lacquer).box(x + 1, z + d - 2, w - 2, 1, 11, 1);
  k.m(M.lacquer).box(x + 1, z + 1, 1, d - 2, 11, 1); k.m(M.lacquer).box(x + w - 2, z + 1, 1, d - 2, 11, 1);
  pyramidRoof(k, x + w / 2, z + d / 2, w + 10, 13, 6, 3, M.tile, M.tileB, M.eave);
  k.m(M.ridge).box(x + w / 2 - 1, z + d / 2 - 1, 2, 2, 19, 1.5);
  k.m(M.ridge).box(x + w / 2 - 0.5, z + d / 2 - 0.5, 1, 1, 20.5, 2);
}

export function buildBuildings(k, rk) {
  // 每栋建筑一个 group → 独立 id（后期按 id 差画轮廓）
  // both(fn, aboutY, push, ...args)：实体进 k；倒影 = 关于 aboutY 镜像再下推 push 像素，进 rk
  const both = (fn, aboutY, push, ...a) => { k.group(() => fn(k, ...a)); if (rk) { const t = new Kit(); t.group(() => fn(t, ...a)); rk.append(t.reflect(aboutY, push)); } };
  for (const o of L.row1) both(house, 0, 5, { ...o, silent: true });   // 临河一排：关于墙脚地面镜像，再下推 5 行到水边
  for (const o of L.row2) k.group(() => house(k, { ...o, far: true }));
  for (const o of L.row3) k.group(() => house(k, { ...o, far: true }));
  for (const o of L.near) k.group(() => house(k, o));
  both(archBridge, WATER_Y, 0);      // 临水建筑：关于水面真镜像
  both(waterHouse, WATER_Y, 0);
  k.group(() => pagoda(k));
  both(pavilion, WATER_Y, 0);
}
