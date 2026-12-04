// 摆件与角色：树、摊、石灯笼、灯笼串、乌篷船、人物、晒布架、鸭、飞鸟
import { M } from './palette.js';
import { L } from './layout.js';
import { CANAL, WATER_Y } from './config.js';
import { Kit, F_EMIT, F_NOLINE, mulberry32 } from './kit.js';
import { lantern } from './buildings.js';

// ── 垂柳：圆形树冠（顶部受光亮、下缘一圈暗）+ 从冠底下垂的枝帘，整帘同相位随风摆 ──
export function willowSprite(seed, f, frames = 4, small = false) {
  const rnd = mulberry32(seed);
  const r = small ? 6.5 : 10;                      // 冠半径
  const W = Math.ceil(r * 2) + 4, H = Math.ceil(r * 2) + (small ? 8 : 11);
  const cx = W / 2, cy = r + 1;                    // 圆心：冠顶贴 sprite 顶边
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  // 1. 圆冠：按到圆心的距离判定，边缘随机啃掉几个像素避免太“圆规”
  const rim = [];
  for (let i = 0; i < W; i++) {
    const u = (i + 0.5 - cx) / r;
    rim.push(cy + r * Math.sqrt(Math.max(0, 1 - u * u)));   // 该列圆的下缘
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const dx = (i + 0.5 - cx) / r, dy = (j + 0.5 - cy) / r, e = dx * dx + dy * dy;
    if (e >= 1) { rnd(); continue; }
    const rr = rnd();
    if (e > 0.86 && rr < 0.28) continue;
    let c = 'w';
    if (dy < -0.25 && dx < 0.45) c = rr < 0.72 ? 'l' : 'w';             // 左上受光
    else if (e > 0.62 && dy > 0.15) c = 'd';                              // 下缘一圈暗
    else if (dx > 0.55 && e > 0.55) c = rr < 0.5 ? 'd' : 'w';             // 右侧背光
    else if (rr < 0.16) c = 'l';
    g[j][i] = c;
  }
  // 2. 枝帘：从圆的下缘往下垂，中间长两侧短；隔列一条亮枝，缝里一条短暗枝
  const swing = Math.sin(f * 2 * Math.PI / frames);
  const Lmax = small ? 6 : 9;
  for (let i = 1; i < W - 1; i++) {
    const u = (i + 0.5 - cx) / r;
    if (Math.abs(u) > 0.96) continue;
    const yTop = Math.round(rim[i]);
    const len = Math.round(Lmax * (1 - 0.55 * u * u) + rnd() * 2);
    const dark = (i & 1) === 0;
    const yEnd = Math.min(H - 1, yTop + (dark ? Math.round(len * 0.55) : len));
    for (let j = yTop; j <= yEnd; j++) {
      const p = (j - yTop) / Math.max(1, len);
      const ii = i + Math.round(swing * 1.8 * p * p);
      if (ii < 0 || ii >= W) break;
      if (dark && rnd() < 0.25) continue;
      g[j][ii] = dark ? 'd' : (j === yEnd ? 'l' : (rnd() < 0.3 ? 'l' : 'w'));
    }
  }
  return { rows: g.map(q => q.join('')), map: { w: M.willow, l: M.willowLight, d: M.willowDark } };
}

export function willowTrunk(k, x, z, small) {
  const h = small ? 6 : 8;
  k.m(M.trunk).cyl(x, z, 1.3, 0, h, 5, M.trunk, 0.9);
  k.m(M.trunk).cyl(x + 1, z, 0.7, h - 1, 2.5, 4, M.trunk, 0.4);
}

// ── 桃树：粉色椭圆冠 ──
export function peachSprite(seed) {
  const rnd = mulberry32(seed);
  const W = 18, H = 14, cx = W / 2, cy = 6.5, rx = 8.5, ry = 5.5;
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = (i + 0.5 - cx) / rx, v = (j + 0.5 - cy) / ry, e = u * u + v * v;
    if (e < 1) { const r = rnd(); g[j][i] = e > 0.8 ? 'p' : r < 0.35 ? 'l' : r > 0.9 ? 'd' : 'p'; }
  }
  return { rows: g.map(r => r.join('')), map: { p: M.peach, l: [M.peachLight, 0.8], d: [M.peach, 0.55] } };
}
export function peachTrunk(k, x, z) {
  k.m(M.trunk).cyl(x, z, 1.3, 0, 6, 5, M.trunk, 0.9);
  k.m(M.trunk).cyl(x + 2, z - 1, 0.5, 4, 3, 4, M.trunk, 0.3);
}

// ── 竹：5 根竹竿（带节）+ 一片稀疏叶 ──
export function bamboo(k, x, z, seed) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < 5; i++) {
    const bx = x + Math.round(rnd() * 6), bz = z + Math.round(rnd() * 3), h = 14 + Math.round(rnd() * 8);
    k.m(M.bamboo).box(bx, bz, 0.8, 0.8, 0, h);
    k.m(M.bamboo).f(F_EMIT | F_NOLINE).box(bx - 0.3, bz - 0.3, 1.4, 1.4, h * 0.5, 0.5).f(0);
  }
  const W = 14, H = 12, g = Array.from({ length: H }, () => Array(W).fill('.'));
  for (let i = 0; i < 26; i++) { const c = Math.floor(rnd() * W), r = Math.floor(rnd() * H); g[r][c] = rnd() < 0.5 ? 'b' : 'l'; }
  k.sprite(x + 3, z + 1, 16, g.map(r => r.join('')), { b: M.bamboo, l: [M.willowLight, 0.7] }, { bias: 0.3 });
}

// ── 人物精灵：无斗笠 / 斗笠 / 蹲 ──
const PERSON_A = ['.hhhh.', '.ssss.', '..ss..', '.rrrr.', 'rrrrrr', 'rrrrrr', '.rrrr.', '.rrrr.', '.d..d.'];
const PERSON_HAT = ['.aaaa.', 'aaaaaa', '.ssss.', '..ss..', '.rrrr.', 'rrrrrr', 'rrrrrr', '.rrrr.', '.rrrr.', '.d..d.'];
const PERSON_SQUAT = ['.hhhh.', '.ssss.', '.rrrr.', 'rrrrrr', 'rrrrrr', '.dd.d.'];
const personMap = robe => ({ h: M.hair, a: M.hat, s: M.skin, r: robe, d: M.hair });
export function person(k, x, z, o) {
  const robe = { robeBlue: M.robeBlue, robeWhite: M.robeWhite, robeBrown: M.robeBrown, robeRed: M.robeRed }[o.robe] || M.robeBlue;
  k.sprite(x, z, o.y ?? 0, o.squat ? PERSON_SQUAT : o.hat ? PERSON_HAT : PERSON_A, personMap(robe), { bias: 0.35 });
}

// ── 鸭子（2 帧）与飞鸟（2 帧）──
const DUCK_A = ['.dd..', 'ddddW', '.WWWW', '..W.W'], DUCK_B = ['.dd..', 'ddddW', '.WWWW', '.W.W.'];
export function ducks(k, f) {
  L.ducks.forEach((d, i) => k.sprite(d.x + (f === 1 && i === 1 ? 0.5 : 0), d.z, -3.2, i === 2 ? DUCK_B : DUCK_A, { d: M.duckDark, W: M.duck }, { bias: 0.3 }));
}
const BIRD_A = ['v.v', '.v.'], BIRD_B = ['...', 'v.v'];
export function birds(k, f) {
  for (const b of L.birds) k.sprite(b.x, b.z, b.y, f ? BIRD_B : BIRD_A, { v: M.bird }, { bias: 0.5 });
}

// ── 乌篷船：船身 x 向，16 长，船篷在 x+4..x+12 ──
export function boat(k, x, z) {
  const rings = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8, xx = x + u * 16, hw = 2.5 * Math.sqrt(Math.max(0.05, 1 - (2 * u - 1) ** 2));
    rings.push([[xx, -1, z - hw], [xx, -2.5, z - hw * 0.85], [xx, -4.2, z - hw * 0.45], [xx, -5, z], [xx, -4.2, z + hw * 0.45], [xx, -2.5, z + hw * 0.85], [xx, -1, z + hw]]);
  }
  const top = rings.map(r => [r[0], r[6]]), body = rings.map(r => r.slice(1, 6));
  k.loft(top, M.hullLight);
  k.loft(body, M.hull);
  for (const [r, ref] of [[rings[0], [x - 2, -3, z]], [rings[8], [x + 18, -3, z]]]) {
    const c = [r[0][0], -3, z];
    for (let i = 0; i + 1 < r.length; i++) k.m(M.hull).tri(c, r[i], r[i + 1], ref);
  }
  // 船篷：半圆柱，竹席条纹交替
  k.arcX(x + 4, x + 12, -1, z, 2.6, 0.15, Math.PI - 0.15, 8, M.awning, false, a => a % 2 ? M.awningB : M.awning);
  for (const xx of [x + 4, x + 12]) {
    const ref = [xx + (xx < x + 8 ? -2 : 2), -1, z];
    const c = [xx, -1, z];
    for (let i = 0; i < 8; i++) {
      const a0 = 0.15 + (Math.PI - 0.3) * i / 8, a1 = 0.15 + (Math.PI - 0.3) * (i + 1) / 8;
      k.m(M.dark).tri(c, [xx, -1 + Math.sin(a0) * 2.6, z + Math.cos(a0) * 2.6], [xx, -1 + Math.sin(a1) * 2.6, z + Math.cos(a1) * 2.6], ref);
    }
  }
  person(k, x + 14, z, { robe: 'robeBrown', hat: true, y: -1 });
  k.m(M.bamboo).ribbon([x + 15.5, -5, z + 1], [x + 13.5, 9, z - 0.5], 0.4, M.bamboo, 1, 1, 0.4);
}

// ── 小摊：木台 + 条纹布棚 + 茶壶/糕点 ──
export function stall(k, s) {
  const { x, z, w, d, kind } = s, H = 11;
  k.m(M.wood).box(x + 3, z + 2, w - 6, 4, 3, 1);
  for (const [px, pz] of [[x + 3, z + 2], [x + w - 4, z + 2], [x + 3, z + 5], [x + w - 4, z + 5]]) k.m(M.woodDark).box(px, pz, 1, 1, 0, 3);
  k.m(M.woodDark).box(x + 1, z + 3, 1, 1, 0, 2);
  k.m(M.woodDark).box(x + w - 2, z + 3, 1, 1, 0, 2);
  for (const [px, pz] of [[x, z], [x + w - 1, z], [x, z + d - 1], [x + w - 1, z + d - 1]]) k.m(M.wood).box(px, pz, 1, 1, 0, H);
  const ref = [x + w / 2, H - 4, z + d / 2], nu = Math.round(w / 2);
  k.grid((i, j) => [x - 1 + (w + 2) * i / nu, j ? H - 1 : H + 1, j ? z + d : z - 1], nu, 1, i => i % 4 < 2 ? M.cloth : M.indigo, ref);
  k.m(M.indigo).box(x - 1, z + d, w + 2, 1, H - 2, 1);
  if (kind === 'tea') {
    for (let i = 0; i < 3; i++) k.m(M.jar).cyl(x + 5 + i * 3, z + 4, 1, 4, 2.2, 6, M.jar, 0.8);
    k.m(M.iron).box(x + w - 7, z + 3, 2, 2, 4, 1.5);
    k.m(M.iron).cyl(x + w - 6, z + 4, 0.3, 5.5, 1.2, 4, M.iron);
  } else {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2 + (i === 1 ? 1 : 0); j++) k.m(M.basket).cyl(x + 5 + i * 3.5, z + 4, 1.6, 4 + j * 1.4, 1.3, 7, M.basket, 1.5);
  }
}

// ── 晒布架：横杆 + 三块蓝印花布（2 帧摆动）──
export function rack(k, r, f) {
  const { x, z, w } = r, H = 8;
  k.m(M.woodDark).box(x, z, 1, 1, 0, H);
  k.m(M.woodDark).box(x + w - 1, z, 1, 1, 0, H);
  k.m(M.wood).cylX(x, x + w, H - 0.5, z + 0.5, 0.35, 5, M.wood);
  for (let i = 0; i < 3; i++) {
    const x0 = x + 2 + i * 4.5, len = 6 - i % 2, sway = (f ? 0.8 : -0.8) * (i === 1 ? 1 : 0.6), zz = z + 0.5 + 0.3;
    k.m(M.indigo).quad([x0, H - 1, zz], [x0 + 3, H - 1, zz], [x0 + 3, H - 1 - len, zz + sway], [x0, H - 1 - len, zz + sway], [x0 + 1.5, H - 1 - len / 2, zz - 1]);
    k.m(M.indigo).quad([x0, H - 1, zz], [x0 + 3, H - 1, zz], [x0 + 3, H - 1 - len, zz + sway], [x0, H - 1 - len, zz + sway], [x0 + 1.5, H - 1 - len / 2, zz + 2]);
    for (let j = 0; j < len - 1; j += 2) for (let p = 0; p < 3; p += 2) {
      const yy = H - 2 - j, t = j / len, zq = zz + sway * t;
      k.m(M.cloth).quad([x0 + p + 0.5, yy, zq + 0.02], [x0 + p + 1.5, yy, zq + 0.02], [x0 + p + 1.5, yy + 1, zq + 0.02], [x0 + p + 0.5, yy + 1, zq + 0.02], [x0 + 1.5, yy, zq - 1]);
    }
  }
}

// ── 石灯笼 ──
export function stoneLantern(k, x, z) {
  k.m(M.stoneB).box(x, z, 3, 3, 0, 1);
  k.m(M.stone).box(x + 1, z + 1, 1, 1, 1, 2.5);
  k.m(M.stoneB).box(x + 0.5, z + 0.5, 2, 2, 3.5, 2);
  k.m(M.paper).f(F_EMIT | F_NOLINE).box(x + 0.45, z + 0.5, 0.1, 1, 4, 1).f(0);
  k.m(M.paper).f(F_EMIT | F_NOLINE).box(x + 0.5, z + 0.45, 1, 0.1, 4, 1).f(0);
  k.m(M.stoneDark).box(x - 0.5, z - 0.5, 4, 4, 5.5, 1);
  k.m(M.stoneDark).box(x + 1, z + 1, 1, 1, 6.5, 1);
}

// ── 灯笼串：一根铁线 + n 只灯笼，中间下垂 ──
export function lanternString(k) {
  const { x0, x1, z0, y, n } = L.lanternString;
  k.m(M.iron).ribbon([x0, y + 1, z0], [x1, y + 1, z0], 0.25, M.iron, 1, 1, 0.5);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, sag = Math.round(Math.sin(u * Math.PI) * 1.5);
    lantern(k, x, z0, y + 1 - sag);
  }
}

export function buildProps(k, deco, rk, rdeco) {
  // 每个物件一个 group → 独立 id（后期按 id 差画轮廓；id 0/1 由地面与水底板专用）
  // 只有紧邻对岸（z 56..92）的东西才进倒影；更远的树倒影落在岸上，没意义
  const nearWater = z => z >= 56 && z < CANAL.z0;
  // 倒影按物件各自生成（都紧邻水边，不推）；只有临河一排房屋在 buildings.js 里往下推
  const far = (fn, ...a) => { if (!rk) return; const t = new Kit(); t.group(() => fn(t, ...a)); rk.append(t.reflect(WATER_Y)); };
  for (const w of L.willows) { k.group(() => willowTrunk(k, w.x, w.z, w.small)); if (nearWater(w.z)) far(willowTrunk, w.x, w.z, w.small); }
  for (const p of L.peach) k.group(() => peachTrunk(k, p.x, p.z));
  for (const b of L.bamboo) k.group(() => bamboo(k, b.x, b.z, b.x));
  for (const s of L.stalls) { k.group(() => stall(k, s)); if (nearWater(s.z)) far(stall, s); }
  for (const s of L.stoneLanterns) { k.group(() => stoneLantern(k, s.x, s.z)); if (nearWater(s.z)) far(stoneLantern, s.x, s.z); }
  deco.group(() => lanternString(deco));
  if (rdeco) { const t = new Kit(); t.group(() => lanternString(t)); rdeco.append(t.reflect(WATER_Y)); }
  k.group(() => boat(k, L.mooredBoat.x, L.mooredBoat.z)); far(boat, L.mooredBoat.x, L.mooredBoat.z);
  for (const p of L.people) {
    deco.group(() => person(deco, p.x, p.z, p));
    if (nearWater(p.z) && rdeco) { const t = new Kit(); t.group(() => person(t, p.x, p.z, p)); rdeco.append(t.reflect(WATER_Y)); }
  }
}
