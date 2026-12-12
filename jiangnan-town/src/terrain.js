// 地面图 + 驳岸 + 河埠头 + 院墙
import { WATER_Y, CANAL } from './config.js';
import { M } from './palette.js';
import { vnoise, fbm } from './ground.js';
import { L } from './layout.js';
import { Kit } from './kit.js';
import { denoise } from '../../tools/groundkit.mjs';

// ── 地面图：草地 / 夯土 / 石板街 / 河道 ──
export function paintGround(gp) {
  const x0 = gp.x0, z0 = gp.z0, n = gp.n;
  for (let z = z0; z < z0 + n; z++) for (let x = x0; x < x0 + n; x++) {
    const f = fbm(x * 0.05, z * 0.05, 3, 3);
    const g = vnoise(x * 0.11, z * 0.11, 7);
    let m;
    if (f < 0.40) m = M.earth;
    else if (g < 0.28) m = M.grassB;
    else if (g > 0.80) m = M.moss;
    else m = M.grass;
    gp.set(x, z, m);
  }
  for (const s of L.streets) (s.kind === 'cobble' ? paintCobble : paintSlabs)(gp, s);
  for (const p of L.plazas) paintCobble(gp, p);
  // 房屋脚下：夯土
  for (const h of [...L.row1, ...L.row2, ...L.row3, ...L.near]) gp.rect(h.x - 1, h.z - 1, h.w + 2, h.d + 2, M.dirt);
  // 圆洞门出来的小径
  gp.line(L.yardWall.gate, L.yardWall.z + 2, L.yardWall.gate + 14, L.yardWall.z + 2 + 20, M.dirt, 3);
  // 菜园：沿 x 向的菜垄（2 行土 + 2 行菜）
  const g = L.garden;
  for (let z = g.z0; z < g.z1; z++) for (let x = g.x0; x < g.x1; x++) {
    const r = ((z - g.z0) % 4 + 4) % 4;
    let m = r < 2 ? M.dirt : M.leaf;
    if (m === M.leaf && vnoise(x * 0.5, z * 0.5, 17) < 0.3) m = M.grassB;
    gp.set(x, z, m);
  }
  // 沿树冠下风侧留几团落英，把开阔草地留给白墙和树影。
  for (const {x,z} of L.peach) {
    for (const [dx,dz,w] of [[2,4,3],[5,2,2],[7,5,2],[-3,2,2]]) {
      const a=x+dx, b=z+dz;
      if (gp.get(a,b)===M.grass && gp.get(a+w-1,b)===M.grass) gp.rect(a,b,w,1,M.peach);
    }
  }
  // 近岸每栋房子门前：一条土路从街边通到篱笆口
  for (const h of L.near) {
    const cx = h.x + Math.round(h.w / 2);
    gp.line(cx, 160, cx, h.z, M.dirt, 3);
  }
  // 河道 = 水面索引（地面着色器挖空）
  gp.rect(CANAL.x0, CANAL.z0, CANAL.x1 - CANAL.x0, CANAL.z1 - CANAL.z0, M.water);
  denoise(gp, 2);
}

// 青石板：6×4 的板，缝在 x%6 / z%4；偶尔一块偏色
function paintSlabs(gp, s) {
  for (let z = s.z0; z < s.z1; z++) for (let x = s.x0; x < s.x1; x++) {
    if (x < gp.x0 || z < gp.z0 || x >= gp.x0 + gp.n || z >= gp.z0 + gp.n) continue;
    const jx = ((x % 6) + 6) % 6, jz = ((z % 4) + 4) % 4;
    let m = (jx === 0 || jz === 0) ? M.slabJoint : M.slab;
    if (m === M.slab && vnoise(x * 0.37, z * 0.37, 11) < 0.28) m = M.slabB;
    gp.set(x, z, m);
  }
}
// 桥头错缝小石，按整块石面换色，成排留出接缝
function paintCobble(gp, p) {
  for (let z = p.z0; z < p.z1; z++) for (let x = p.x0; x < p.x1; x++) {
    if (x < gp.x0 || z < gp.z0 || x >= gp.x0 + gp.n || z >= gp.z0 + gp.n) continue;
    const row = Math.floor(z / 3), u = x + (row & 1) * 2;
    const r = vnoise(Math.floor(u / 4) * 0.9, row * 0.9, 13);
    let m = r < 0.33 ? M.cobble : r < 0.66 ? M.slabB : M.stoneB;
    if (z % 3 === 0 && u % 4 !== 0) m = M.slabJoint;
    gp.set(x, z, m);
  }
}

// ── 驳岸、河埠头 ──
export function buildBanks(k) {
  const { z0, z1, x0, x1 } = CANAL;
  // 远岸：压顶条石 + 朝水面的石墙（只到水线；水下不留面，倒影要贴着岸墙下缘长出来）
  k.group(() => { k.m(M.stoneB).box(x0, z0 - 2, x1 - x0, 2, 0, 1); k.m(M.stoneDark).quad([x0, WATER_Y, z0], [x1, WATER_Y, z0], [x1, 0, z0], [x0, 0, z0], [x0, -3, z0 - 1]); });
  // 近岸：只看得到压顶的顶面和 +z 面
  k.group(() => { k.m(M.stoneB).box(x0, z1, x1 - x0, 2, 0, 1); });

  // 河埠头：平台 + 三级台阶伸进水里（石阶用浅色，只有最下一级贴水处有湿痕）
  k.group(() => {
    const s = L.steps;
    k.m(M.stoneB).box(s.x, s.z, s.w, 8, -7, 7);          // 平台，顶 y=0
    k.m(M.stone).box(s.x, s.z + 8, s.w, 2, -7, 6);        // 一级：顶 y=-1
    k.m(M.stoneB).box(s.x, s.z + 10, s.w, 2, -7, 5);      // 二级：顶 y=-2
    k.m(M.stone).box(s.x, s.z + 12, s.w, 2, -7, 4);       // 三级：顶 y=-3（贴水面）
    // 侧面湿痕
    k.wallX(s.x + s.w, s.z + 6, s.z + 12, WATER_Y, -2, M.stoneDark, 1, 0.04);
    // 系船桩
    k.m(M.stone).box(s.x + s.w - 1, s.z + 1, 1, 1, 0, 3);
    k.m(M.stoneB).box(s.x + s.w - 1, s.z + 1, 1, 1, 3, 0.6);
  });
}

// ── 院墙：白墙黛瓦压顶，中间一个圆洞门 ──
export function buildYardWall(k) {
  const { x0, x1, z, h, gate } = L.yardWall;
  const mW = M.wallB, mR = M.ridge;
  const zf = z + 2, r = 3, cy = 3.2;
  const inGate = x => Math.abs(x + 0.5 - gate) < r;
  const arch = x => { const dx = x + 0.5 - gate; return Math.sqrt(Math.max(0, r * r - dx * dx)); };
  const lower = x => inGate(x) ? [0, cy - arch(x)] : [0, h];
  const upper = x => inGate(x) ? [cy + arch(x), h] : null;
  // 前后两面都开洞（投影能从门洞里漏过去）
  k.profileZ(zf, x0, x1, lower, mW, 1);
  k.profileZ(zf, x0, x1, upper, mW, 1);
  k.profileZ(z, x0, x1, lower, mW, -1);
  k.profileZ(z, x0, x1, upper, mW, -1);
  // 洞内的台阶状弧顶 / 弧底（墙厚 2 px）
  for (let x = Math.floor(gate - r); x < gate + r; x++) {
    if (!inGate(x)) continue;
    const yT = cy + arch(x), yB = cy - arch(x);
    k.m(mW).quad([x, yT, z], [x + 1, yT, z], [x + 1, yT, zf], [x, yT, zf], [gate, h + 2, z + 1]);     // 顶：朝下
    if (yB > 0.3) k.m(mW).quad([x, yB, z], [x + 1, yB, z], [x + 1, yB, zf], [x, yB, zf], [gate, -2, z + 1]); // 底：朝上
    // 与右邻列的高差：竖直小面朝向低的一侧
    const x2 = x + 1;
    if (inGate(x2)) {
      const a = arch(x), b = arch(x2);
      if (a !== b) {
        const hi = a > b ? x : x2;   // hi = 更靠近门中心的列（顶更高、底更低）；小立面朝向低的一侧
        k.m(mW).quad([x2, cy - Math.max(a, b), z], [x2, cy - Math.max(a, b), zf], [x2, cy - Math.min(a, b), zf], [x2, cy - Math.min(a, b), z], [hi + 0.5, cy, z + 1]);
        k.m(mW).quad([x2, cy + Math.min(a, b), z], [x2, cy + Math.min(a, b), zf], [x2, cy + Math.max(a, b), zf], [x2, cy + Math.max(a, b), z], [hi + 0.5, cy, z + 1]);
      }
    }
  }
  // 压顶瓦
  k.m(mR).box(x0 - 0.5, z - 0.5, x1 - x0 + 1, 3, h, 1);
}

// ── 灌木丛：压扁的多面体，两种绿 ──
export function buildBushes(k) {
  L.bushes.forEach((b, i) => {
    if (b.x >= CANAL.x0 && b.x < CANAL.x1 && b.z >= CANAL.z0 && b.z < CANAL.z1) return;   // 不种在河里
    k.group(() => { k.m(i % 2 ? M.leaf : M.moss).rock(b.x, b.r * 0.55, b.z, b.r, b.r * 0.7, b.r * 0.9, i % 2 ? M.leaf : M.moss, 50 + i, true); });
  });
}

// ── 近岸房前的竹篱笆：每 8 px 一根木桩，两道竹横杆，每栋近岸房子门前留 6 px 的口 ──
export function buildFences(k) {
  const gates = L.near.map(h => [h.x + Math.round(h.w / 2) - 3, h.x + Math.round(h.w / 2) + 3]);
  const inGate = x => gates.some(([a, b]) => x >= a && x < b);
  for (const f of L.fences) {
    k.group(() => {
      for (let x = f.x0; x < f.x1; x++) {
        if (inGate(x)) continue;
        if ((x - f.x0) % 8 === 0) k.m(M.wood).box(x, f.z, 1, 1, 0, 4);
        k.m(M.bamboo).box(x, f.z, 1, 1, 1, 1);    // 下横杆
        k.m(M.bamboo).box(x, f.z, 1, 1, 3, 1);    // 上横杆
      }
    });
  }
}

export function buildTerrain(k) {
  buildBanks(k);
  buildYardWall(k);
  buildBushes(k);
  buildFences(k);
}
