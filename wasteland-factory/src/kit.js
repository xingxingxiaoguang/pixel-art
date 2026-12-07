// 像素单位建模工具：所有坐标单位都是「像素」（xg, yg, zg），
// 输出的三角形顶点已换算为世界坐标，并带上 aInfo = (物体ID, 材质索引, 标志, 抖动阈值)。
import * as THREE from 'three';
import { G, V } from './config.js';
import { M } from './palette.js';

export const F_NOLINE = 2;   // 不参与任何描边（细线、烟、尘）
export const F_EMIT = 4;     // 自发光（直接取亮阶）
export const F_WATER = 8;    // 水面倒影像素：直接查 LUT 第 6 行，不受光（需与 F_NOLINE 同用）

export const R = [0.70710678, 0, -0.70710678];     // 屏幕 +x（世界单位/像素）
export const U = [-0.35355339, 0.8660254, -0.35355339];   // 屏幕 +y（向上）
const VIEW = [0.61237244, 0.5, 0.61237244];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// 确定性随机数
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Kit {
  // 每个 Kit 从全局计数器领一段 id（48 个），这样不同 Kit 里的物件 id 不会撞车；
  // id 0 = 地面，1 = 水底板/波光，由后期着色器特殊处理，物件 id 从 2 起。
  static autoId = 2;
  constructor() {
    this.pos = [];
    this.nor = [];
    this.info = [];
    this.nextId = Kit.autoId;
    this._id = Kit.autoId;
    Kit.autoId += 48;
    this.mat = 0;
    this.flags = 0;
    this.dither = 1;
    this.scale = [G, V, G];   // 像素 → 世界的缩放（默认地面像素系；等比屏幕系用 setScale(1,1,1)）
    this.xf = null;      // 可选刚体变换（世界空间 THREE.Matrix4）
    this._rot = null;    // xf 的 3x3 部分
    this._det = 1;       // xf 的行列式（<0 说明含镜像，要翻绕序）
  }

  // ── 状态 ──
  group(fn) { const p = this._id; this._id = this.nextId++; fn(this); this._id = p; return this; }
  id(n) { if (n !== undefined) this._id = n; return this; }
  m(mat) { this.mat = mat; return this; }
  f(flags) { this.flags = flags; return this; }
  d(dither) { this.dither = dither; return this; }
  setScale(sx, sy, sz) { this.scale = [sx, sy, sz]; return this; }
  setXf(matrix) {
    this.xf = matrix || null;
    if (matrix) {
      const e = matrix.elements;
      this._rot = [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]];
      const r = this._rot;
      this._det = r[0] * (r[4] * r[8] - r[5] * r[7]) - r[1] * (r[3] * r[8] - r[5] * r[6]) + r[2] * (r[3] * r[7] - r[4] * r[6]);
    } else { this._rot = null; this._det = 1; }
    return this;
  }

  // ── 核心：三角形 ──
  _tri(a, b, c, ref, da, db, dc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-9) return;
    nx /= len; ny /= len; nz /= len;
    if (ref) {
      const mx = (a[0] + b[0] + c[0]) / 3 - ref[0];
      const my = (a[1] + b[1] + c[1]) / 3 - ref[1];
      const mz = (a[2] + b[2] + c[2]) / 3 - ref[2];
      if (nx * mx + ny * my + nz * mz < 0) {
        const t = b; b = c; c = t;
        nx = -nx; ny = -ny; nz = -nz;
      }
    }
    // 镜像变换会把绕序翻回去，这里再翻一次，保证正面仍然朝外
    if (this.xf && this._det < 0) { const t = b; b = c; c = t; }
    const S = this.scale;
    let wx = nx / S[0], wy = ny / S[1], wz = nz / S[2];
    let wl = Math.hypot(wx, wy, wz);
    wx /= wl; wy /= wl; wz /= wl;
    const pts = [a, b, c];
    const ds = [da, db, dc];
    for (let i = 0; i < 3; i++) {
      const p = pts[i];
      let x = p[0] * S[0], y = p[1] * S[1], z = p[2] * S[2];
      let qx = wx, qy = wy, qz = wz;
      if (this.xf) {
        const e = this.xf.elements;
        const tx = e[0] * x + e[4] * y + e[8] * z + e[12];
        const ty = e[1] * x + e[5] * y + e[9] * z + e[13];
        const tz = e[2] * x + e[6] * y + e[10] * z + e[14];
        x = tx; y = ty; z = tz;
        const r = this._rot;
        const rx = r[0] * qx + r[1] * qy + r[2] * qz;
        const ry = r[3] * qx + r[4] * qy + r[5] * qz;
        const rz = r[6] * qx + r[7] * qy + r[8] * qz;
        const rl = Math.hypot(rx, ry, rz) || 1;
        qx = rx / rl; qy = ry / rl; qz = rz / rl;
      }
      this.pos.push(x, y, z);
      this.nor.push(qx, qy, qz);
      this.info.push(this._id, this.mat, this.flags, ds[i] === undefined ? this.dither : ds[i]);
    }
  }

  quad(a, b, c, d, ref) { this._tri(a, b, c, ref); this._tri(a, c, d, ref); return this; }
  tri(a, b, c, ref) { this._tri(a, b, c, ref); return this; }

  // ── 盒体 ──
  box(x, z, w, d, y, h, m) {
    if (m !== undefined) this.mat = m;
    const x1 = x + w, z1 = z + d, y1 = y + h;
    const c = [x + w / 2, y + h / 2, z + d / 2];
    this.quad([x, y1, z], [x1, y1, z], [x1, y1, z1], [x, y1, z1], c);
    this.quad([x, y, z], [x1, y, z], [x1, y1, z], [x, y1, z], c);
    this.quad([x1, y, z], [x1, y, z1], [x1, y1, z1], [x1, y1, z], c);
    this.quad([x1, y, z1], [x, y, z1], [x, y1, z1], [x1, y1, z1], c);
    this.quad([x, y, z1], [x, y, z], [x, y1, z], [x, y1, z1], c);
    return this;
  }

  // 收分盒体：顶面四边向内收 ix / iz
  tbox(x, z, w, d, y, h, ix, iz, m) {
    if (m !== undefined) this.mat = m;
    const x1 = x + w, z1 = z + d, y1 = y + h;
    const c = [x + w / 2, y + h / 2, z + d / 2];
    const t = (xx, zz) => [xx + (xx === x ? ix : -ix), y1, zz + (zz === z ? iz : -iz)];
    this.quad(t(x, z), t(x1, z), t(x1, z1), t(x, z1), c);
    this.quad([x, y, z], [x1, y, z], t(x1, z), t(x, z), c);
    this.quad([x1, y, z], [x1, y, z1], t(x1, z1), t(x1, z), c);
    this.quad([x1, y, z1], [x, y, z1], t(x, z1), t(x1, z1), c);
    this.quad([x, y, z1], [x, y, z], t(x, z), t(x, z1), c);
    return this;
  }

  // 双坡屋顶（薄壳）。axis='x' 屋脊沿 x，'z' 屋脊沿 z；h 为屋脊高出 y 的高度
  // mBack：背向镜头的那一坡用另一档材质（美术上的“暗面坡”，比靠光照切档更可控）
  gable(x, z, w, d, y, h, axis, m, mBack, mEnd) {
    if (m !== undefined) this.mat = m;
    const front = this.mat;
    const back = mBack === undefined ? front : mBack;
    const end = mEnd === undefined ? front : mEnd;
    const x1 = x + w, z1 = z + d, yr = y + h;
    const c = [x + w / 2, y, z + d / 2];
    if (axis === 'x') {
      const zm = z + d / 2;
      const A = [x, y, z], B = [x1, y, z], C = [x1, y, z1], D = [x, y, z1];
      const R0 = [x, yr, zm], R1 = [x1, yr, zm];
      this.mat = back;  this.quad(A, B, R1, R0, c);   // -z 坡：背向镜头
      this.mat = front; this.quad(D, C, R1, R0, c);   // +z 坡
      this.mat = end;
      this.tri(A, D, R0, c); this.tri(B, C, R1, c);   // 山墙三角：跟墙体一个材质，别读成“黑的屋顶面”
    } else {
      const xm = x + w / 2;
      const A = [x, y, z], B = [x1, y, z], C = [x1, y, z1], D = [x, y, z1];
      const R0 = [xm, yr, z], R1 = [xm, yr, z1];
      this.mat = back;  this.quad(A, D, R1, R0, c);   // -x 坡
      this.mat = front; this.quad(B, C, R1, R0, c);
      this.mat = end;
      this.tri(A, B, R0, c); this.tri(D, C, R1, c);
    }
    this.mat = front;
    return this;
  }

  // 单坡（棚顶）：四个角高度 h00 (x,z) h10 (x1,z) h11 (x1,z1) h01 (x,z1)
  shed(x, z, w, d, y, h00, h10, h11, h01, m) {
    if (m !== undefined) this.mat = m;
    const x1 = x + w, z1 = z + d;
    const c = [x + w / 2, y, z + d / 2];
    const p00 = [x, y + h00, z], p10 = [x1, y + h10, z], p11 = [x1, y + h11, z1], p01 = [x, y + h01, z1];
    const b00 = [x, y, z], b10 = [x1, y, z], b11 = [x1, y, z1], b01 = [x, y, z1];
    this.quad(p00, p10, p11, p01, c);
    this.quad(b00, b10, p10, p00, c);
    this.quad(b10, b11, p11, p10, c);
    this.quad(b11, b01, p01, p11, c);
    this.quad(b01, b00, p00, p01, c);
    return this;
  }

  // 斜撑：a 到 b 的方棱柱，截面边长 w（像素）。井架、栈桥支架、桁架用；竖直杆请用 box 以保持像素对齐
  strut(a, b, w, m, capEnd = true) {
    if (m !== undefined) this.mat = m;
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const up = Math.abs(d[1]) > Math.hypot(d[0], d[2]) ? [1, 0, 0] : [0, 1, 0];
    let r = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
    let l = Math.hypot(r[0], r[1], r[2]); r = r.map(v => v / l);
    let u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]];
    l = Math.hypot(u[0], u[1], u[2]); u = u.map(v => v / l);
    const h = w / 2;
    const P = (p, sr, su) => [p[0] + (r[0] * sr + u[0] * su) * h, p[1] + (r[1] * sr + u[1] * su) * h, p[2] + (r[2] * sr + u[2] * su) * h];
    const A = [P(a, 1, 1), P(a, -1, 1), P(a, -1, -1), P(a, 1, -1)];
    const B = [P(b, 1, 1), P(b, -1, 1), P(b, -1, -1), P(b, 1, -1)];
    const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(A[i], A[j], B[j], B[i], c); }
    if (capEnd) this.quad(B[0], B[1], B[2], B[3], c);
    return this;
  }

  // ── 柱体 / 圆台 ──
  cyl(cx, cz, r, y, h, n, m, r2, rot) {
    if (m !== undefined) this.mat = m;
    if (r2 === undefined) r2 = r;
    if (rot === undefined) rot = Math.PI / n;
    const y1 = y + h;
    const c = [cx, y + h / 2, cz];
    const top = [];
    for (let i = 0; i < n; i++) {
      const a0 = rot + (i / n) * Math.PI * 2, a1 = rot + ((i + 1) / n) * Math.PI * 2;
      const b0 = [cx + Math.cos(a0) * r, y, cz + Math.sin(a0) * r];
      const b1 = [cx + Math.cos(a1) * r, y, cz + Math.sin(a1) * r];
      const t0 = [cx + Math.cos(a0) * r2, y1, cz + Math.sin(a0) * r2];
      const t1 = [cx + Math.cos(a1) * r2, y1, cz + Math.sin(a1) * r2];
      top.push(t0);
      this.quad(b0, b1, t1, t0, c);
      if (r2 > 0.001) this.tri(t0, t1, [cx, y1, cz], c);
    }
    return this;
  }

  // 轴向沿 x 的柱体（管道、轮子、横木）
  cylX(x0, x1, cy, cz, r, n, m, rot) {
    if (m !== undefined) this.mat = m;
    if (rot === undefined) rot = Math.PI / n;
    const c = [(x0 + x1) / 2, cy, cz];
    for (let i = 0; i < n; i++) {
      const a0 = rot + (i / n) * Math.PI * 2, a1 = rot + ((i + 1) / n) * Math.PI * 2;
      const p = (x, a) => [x, cy + Math.sin(a) * r, cz + Math.cos(a) * r];
      const A = p(x0, a0), B = p(x0, a1), C = p(x1, a1), D = p(x1, a0);
      this.quad(A, B, C, D, c);
      this.tri(A, B, c, c); this.tri(C, D, c, c);
    }
    return this;
  }

  // 轴向沿 z 的柱体
  cylZ(z0, z1, cx, cy, r, n, m, rot) {
    if (m !== undefined) this.mat = m;
    if (rot === undefined) rot = Math.PI / n;
    const c = [cx, cy, (z0 + z1) / 2];
    for (let i = 0; i < n; i++) {
      const a0 = rot + (i / n) * Math.PI * 2, a1 = rot + ((i + 1) / n) * Math.PI * 2;
      const p = (z, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];
      const A = p(z0, a0), B = p(z0, a1), C = p(z1, a1), D = p(z1, a0);
      this.quad(A, B, C, D, c);
      this.tri(A, B, c, c); this.tri(C, D, c, c);
    }
    return this;
  }

  // ── 贴花 ──
  // 水平地面贴花（默认 0 平面，抬升 lift）
  flat(x, z, w, d, y, m, lift) {
    if (m !== undefined) this.mat = m;
    const yy = y + (lift === undefined ? 0.06 : lift);
    this.quad([x, yy, z], [x + w, yy, z], [x + w, yy, z + d], [x, yy, z + d], [x + w / 2, yy - 1, z + d / 2]);
    return this;
  }

  // 墙面贴花：x = 常数 的平面，朝 dir(+1/-1) 方向
  wallX(x, z0, z1, y0, y1, m, dir, lift) {
    if (m !== undefined) this.mat = m;
    const d = dir === undefined ? 1 : dir;
    const xx = x + d * (lift === undefined ? 0.06 : lift);
    this.quad([xx, y0, z0], [xx, y0, z1], [xx, y1, z1], [xx, y1, z0], [x - d, (y0 + y1) / 2, (z0 + z1) / 2]);
    return this;
  }

  // 墙面贴花：z = 常数 的平面
  wallZ(z, x0, x1, y0, y1, m, dir, lift) {
    if (m !== undefined) this.mat = m;
    const d = dir === undefined ? 1 : dir;
    const zz = z + d * (lift === undefined ? 0.06 : lift);
    this.quad([x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz], [(x0 + x1) / 2, (y0 + y1) / 2, z - d]);
    return this;
  }

  // 任意四边形上的贴花：q = [P00(u0,v0), P10(u1,v0), P11(u1,v1), P01(u0,v1)]，沿法线抬升 lift
  patch(q, u0, v0, u1, v1, m, lift) {
    if (m !== undefined) this.mat = m;
    const L = lift === undefined ? 0.06 : lift;
    const P = (u, v) => {
      const a = q[0], b = q[1], c = q[2], d = q[3];
      const r = [];
      for (let i = 0; i < 3; i++) {
        const top = a[i] + (b[i] - a[i]) * u;
        const bot = d[i] + (c[i] - d[i]) * u;
        r.push(top + (bot - top) * v);
      }
      return r;
    };
    const n = norm(cross([q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], [q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]]));
    // 世界空间法线 ∝ (n.x/G, n.y/V, n.z/G)；沿它抬升 L 个世界单位，再换回像素空间
    const sx = n[0] / G, sy = n[1] / V, sz = n[2] / G;
    const sl = Math.hypot(sx, sy, sz) || 1;
    const o = [sx / sl * L / G, sy / sl * L / V, sz / sl * L / G];
    const A = P(u0, v0), B = P(u1, v0), C = P(u1, v1), D = P(u0, v1);
    for (const p of [A, B, C, D]) { p[0] += o[0]; p[1] += o[1]; p[2] += o[2]; }
    const ref = [(A[0] + C[0]) / 2 - n[0], (A[1] + C[1]) / 2 - n[1], (A[2] + C[2]) / 2 - n[2]];
    this.quad(A, B, C, D, ref);
    return this;
  }

  // ── 面向相机的面片 / 带状面片 ──
  // 竖直面片：左缘落在屏幕 x = (x - z) + 240 的整数位置，宽 w 屏幕像素，高 h 像素
  vq(x, z, w, y, h, m, d0, d1, bias) {
    return this.ribbon([x + w / 4, y, z - w / 4], [x + w / 4, y + h, z - w / 4], w, m, d0, d1, bias);
  }

  // 地面光晕：两圈实色圆盘（外圈 m2 较暗、内圈 m 较亮），不用抖动，画面上不会出现点阵
  glow(cx, cz, r, y, m, m2, inner = 0.5, n = 16, lift = 0.1) {
    if (m !== undefined) this.mat = m;
    const ref = [cx, y - 1, cz];
    const disc = (rr, mat, l) => {
      const c = [cx, y + l, cz];
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        pts.push([cx + Math.cos(a) * rr, y + l, cz + Math.sin(a) * rr]);
      }
      const prev = this.mat;
      this.mat = mat;
      for (let i = 0; i < n; i++) this._tri(c, pts[i], pts[(i + 1) % n], ref);
      this.mat = prev;
    };
    const two = m2 !== undefined && m2 !== m;
    if (two) disc(r, m2, lift);
    disc(two ? r * inner : r, m, lift + (two ? 0.03 : 0));
    return this;
  }

  // 从 p0 到 p1 的带状面片，屏幕宽度 w 像素；d0/d1 为两端的抖动阈值
  ribbon(p0, p1, w, m, d0, d1, bias) {
    if (m !== undefined) this.mat = m;
    if (bias) {
      // 沿视线方向前移 bias 个世界单位：屏幕位置不变，只把面片拉到更靠近相机的一层，避免与实体 z-fight
      const bb = [VIEW[0] * bias / G, VIEW[1] * bias / V, VIEW[2] * bias / G];
      p0 = [p0[0] + bb[0], p0[1] + bb[1], p0[2] + bb[2]];
      p1 = [p1[0] + bb[0], p1[1] + bb[1], p1[2] + bb[2]];
    }
    const dw = [(p1[0] - p0[0]) * G, (p1[1] - p0[1]) * V, (p1[2] - p0[2]) * G];
    const perp = norm(cross(dw, VIEW));
    const o = [perp[0] * w / 2 / G, perp[1] * w / 2 / V, perp[2] * w / 2 / G];
    const A = [p0[0] - o[0], p0[1] - o[1], p0[2] - o[2]];
    const B = [p0[0] + o[0], p0[1] + o[1], p0[2] + o[2]];
    const C = [p1[0] + o[0], p1[1] + o[1], p1[2] + o[2]];
    const D = [p1[0] - o[0], p1[1] - o[1], p1[2] - o[2]];
    const ref = [(A[0] + C[0]) / 2 - 1, (A[1] + C[1]) / 2 - 1, (A[2] + C[2]) / 2 - 1];
    const a = d0 === undefined ? this.dither : d0, b = d1 === undefined ? a : d1;
    this._tri(A, B, C, ref, a, a, b);
    this._tri(A, C, D, ref, a, b, b);
    return this;
  }

  // 屏幕空间的水平尘幕：屏幕上近似 w×h 的四边形，平铺在离地 y 像素处（法线朝上）
  // d0 = 上沿抖动阈值（更松、更透），d1 = 下沿（更实）
  hband(sx, sy, w, h, y, m, d0, d1, bias = 0) {
    if (m !== undefined) this.mat = m;
    const g = (x, yy) => [yy + (x - 240) / 2, yy - (x - 240) / 2];
    const A = g(sx, sy), B = g(sx + w, sy), Cc = g(sx + w, sy - h), D = g(sx, sy - h);
    const yy = y + bias;
    const P = p => [p[0], yy, p[1]];
    const ref = [A[0] + Cc[0], yy - 2, A[1] + Cc[1]];
    const a = d0 === undefined ? this.dither : d0, b = d1 === undefined ? a : d1;
    this._tri(P(A), P(B), P(Cc), ref, a, a, b);
    this._tri(P(A), P(Cc), P(D), ref, a, b, b);
    return this;
  }

  // ── 岩石 / 晶体 ──
  rock(cx, cy, cz, rx, ry, rz, m, seed, squash) {
    if (m !== undefined) this.mat = m;
    const rnd = mulberry32(seed || 1);
    const T = (1 + Math.sqrt(5)) / 2;
    const base = [[-1, T, 0], [1, T, 0], [-1, -T, 0], [1, -T, 0], [0, -1, T], [0, 1, T], [0, -1, -T], [0, 1, -T], [T, 0, -1], [T, 0, 1], [-T, 0, -1], [-T, 0, 1]];
    const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const v = base.map(p => {
      const n = norm(p);
      const j = 0.78 + rnd() * 0.44;
      let y = cy + n[1] * ry * j;
      if (squash !== false) y = Math.max(y, 0);
      return [cx + n[0] * rx * j, y, cz + n[2] * rz * j];
    });
    const c = [cx, cy, cz];
    for (const f of faces) this._tri(v[f[0]], v[f[1]], v[f[2]], c);
    return this;
  }

  octa(cx, cy, cz, rx, ry, rz, m) {
    if (m !== undefined) this.mat = m;
    const c = [cx, cy, cz];
    const T = [cx, cy + ry, cz], B = [cx, cy - ry, cz];
    const p = [[cx + rx, cy, cz], [cx, cy, cz + rz], [cx - rx, cy, cz], [cx, cy, cz - rz]];
    for (let i = 0; i < 4; i++) {
      const a = p[i], b = p[(i + 1) % 4];
      this._tri(T, a, b, c); this._tri(B, a, b, c);
    }
    return this;
  }

  // 合并另一个 Kit（保持其 id）
  append(other) {
    for (let i = 0; i < other.pos.length; i++) this.pos.push(other.pos[i]);
    for (let i = 0; i < other.nor.length; i++) this.nor.push(other.nor[i]);
    for (let i = 0; i < other.info.length; i++) this.info.push(other.info[i]);
    if (other.nextId > this.nextId) this.nextId = other.nextId;
    return this;
  }


  // 按「物体平均深度」把三角形拆成若干 Kit：给每个物体整块套一个雾量（像素画里的 air perspective）
  splitByDepth(bucketOf, nBuckets) {
    const nt = this.pos.length / 9;
    const acc = new Map();                       // id -> [sumX,sumY,sumZ,count]
    const idOf = t => this.info[(t * 3) * 4 + 0];
    for (let t = 0; t < nt; t++) {
      const id = idOf(t);
      let a = acc.get(id);
      if (!a) { a = [0, 0, 0, 0]; acc.set(id, a); }
      for (let k = 0; k < 3; k++) {
        const b = (t * 3 + k) * 3;
        a[0] += this.pos[b]; a[1] += this.pos[b + 1]; a[2] += this.pos[b + 2]; a[3]++;
      }
    }
    const bucket = new Map();
    for (const [id, a] of acc) bucket.set(id, Math.max(0, Math.min(nBuckets - 1, bucketOf(a[0] / a[3], a[1] / a[3], a[2] / a[3]))));
    const out = new Map();
    for (let t = 0; t < nt; t++) {
      const b = bucket.get(idOf(t));
      let q = out.get(b);
      if (!q) { q = new Kit(); q.nextId = this.nextId; out.set(b, q); }
      for (let k = 0; k < 3; k++) {
        const v = t * 3 + k;
        q.pos.push(this.pos[v * 3], this.pos[v * 3 + 1], this.pos[v * 3 + 2]);
        q.nor.push(this.nor[v * 3], this.nor[v * 3 + 1], this.nor[v * 3 + 2]);
        q.info.push(this.info[v * 4], this.info[v * 4 + 1], this.info[v * 4 + 2], this.info[v * 4 + 3]);
      }
    }
    return out;
  }

  // ── 网格曲面 ──
  // fn(i, j) → [x,y,z]（i ∈ [0,nu]，j ∈ [0,nv]）；matFn(i,j) 可选；ref = 面要背离的点（屋顶传屋内一点）
  grid(fn, nu, nv, matFn, ref) {
    const P = [];
    for (let j = 0; j <= nv; j++) { const row = []; for (let i = 0; i <= nu; i++) row.push(fn(i, j)); P.push(row); }
    const prev = this.mat;
    let rf = ref;
    if (!rf) {
      const c = [0, 0, 0]; let n = 0;
      for (const row of P) for (const p of row) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; n++; }
      rf = c.map(v => v / n);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      if (matFn) this.mat = matFn(i, j);
      this.quad(P[j][i], P[j + 1][i], P[j + 1][i + 1], P[j][i + 1], rf);
    }
    this.mat = prev;
    return this;
  }

  // ── 中式两坡屋顶 ──
  // 墙体 x..x+w / z..z+d，y = 檐口高（墙顶），h = 屋脊高出；翼角起翘（飞檐）、瓦垄按列交替、屋脊压顶、檐口封板
  roof(o) {
    const x = o.x, z = o.z, w = o.w, d = o.d, y = o.y, h = o.h;
    const axis = o.axis || 'x';
    const ov = o.overhang ?? 2, eo = o.endOverhang ?? ov;
    const L = o.lift ?? 2.5;
    const m = o.m ?? M.tile, mB = o.mB ?? M.tileB, mR = o.mRidge ?? M.ridge, mE = o.mEave ?? M.eave;
    const col = i => (i % 2 ? mB : m);
    const corner = u => { const a = Math.abs(2 * u - 1); const t = Math.max(0, (a - 0.55) / 0.45); return t * t * (3 - 2 * t); };
    const ridgeCap = o.ridgeCap ?? true;
    if (axis === 'x') {
      const X0 = x - eo, X1 = x + w + eo, Z0 = z - ov, Z1 = z + d + ov, zm = z + d / 2, yr = y + h;
      const nu = o.nu ?? Math.max(4, Math.round((X1 - X0) / 2)), nv = o.nv ?? 4;
      const inside = [x + w / 2, y - 1, zm];
      this.grid((i, j) => { const u = i / nu, v = j / nv; return [X0 + u * (X1 - X0), yr - v * h + L * corner(u) * v * v, zm + v * (Z1 - zm)]; }, nu, nv, col, inside);
      this.grid((i, j) => { const u = i / nu, v = j / nv; return [X0 + u * (X1 - X0), yr - v * h + L * corner(u) * v * v, zm - v * (zm - Z0)]; }, nu, nv, col, inside);
      this.grid((i, j) => { const u = i / nu; const yy = y + L * corner(u); return [X0 + u * (X1 - X0), j ? yy : yy - 1, Z1]; }, nu, 1, () => mE, inside);
      this.grid((i, j) => { const u = i / nu; const yy = y + L * corner(u); return [X0 + u * (X1 - X0), j ? yy : yy - 1, Z0]; }, nu, 1, () => mE, inside);
      for (const X of [X0, X1]) {
        this.grid((i, j) => { const t = i / nu, v = Math.abs(2 * t - 1); const yy = yr - v * h + L * v * v; return [X, j ? yy : yy - 1, Z0 + t * (Z1 - Z0)]; }, nu, 1, () => mE, inside);
      }
      if (ridgeCap) {
        this.box(X0 - 0.5, zm - 0.75, X1 - X0 + 1, 1.5, yr - 0.5, 1.2, mR);
        this.box(X0 - 0.5, zm - 0.75, 1.5, 1.5, yr + 0.7, 1.0, mR);
        this.box(X1 - 1.0, zm - 0.75, 1.5, 1.5, yr + 0.7, 1.0, mR);
      }
    } else {
      const X0 = x - ov, X1 = x + w + ov, Z0 = z - eo, Z1 = z + d + eo, xm = x + w / 2, yr = y + h;
      const nu = o.nu ?? Math.max(4, Math.round((Z1 - Z0) / 2)), nv = o.nv ?? 4;
      const inside = [xm, y - 1, z + d / 2];
      this.grid((i, j) => { const u = i / nu, v = j / nv; return [xm + v * (X1 - xm), yr - v * h + L * corner(u) * v * v, Z0 + u * (Z1 - Z0)]; }, nu, nv, col, inside);
      this.grid((i, j) => { const u = i / nu, v = j / nv; return [xm - v * (xm - X0), yr - v * h + L * corner(u) * v * v, Z0 + u * (Z1 - Z0)]; }, nu, nv, col, inside);
      this.grid((i, j) => { const u = i / nu; const yy = y + L * corner(u); return [X1, j ? yy : yy - 1, Z0 + u * (Z1 - Z0)]; }, nu, 1, () => mE, inside);
      this.grid((i, j) => { const u = i / nu; const yy = y + L * corner(u); return [X0, j ? yy : yy - 1, Z0 + u * (Z1 - Z0)]; }, nu, 1, () => mE, inside);
      for (const Z of [Z0, Z1]) {
        this.grid((i, j) => { const t = i / nu, v = Math.abs(2 * t - 1); const yy = yr - v * h + L * v * v; return [X0 + t * (X1 - X0), j ? yy : yy - 1, Z]; }, nu, 1, () => mE, inside);
      }
      if (ridgeCap) {
        this.box(xm - 0.75, Z0 - 0.5, 1.5, Z1 - Z0 + 1, yr - 0.5, 1.2, mR);
        this.box(xm - 0.75, Z0 - 0.5, 1.5, 1.5, yr + 0.7, 1.0, mR);
        this.box(xm - 0.75, Z1 - 1.0, 1.5, 1.5, yr + 0.7, 1.0, mR);
      }
    }
    return this;
  }

  // ── 放样：rings = 环点数组（每环点数相同），相邻环连四边形；closed 时环闭合 ──
  loft(rings, m, closed) {
    if (m !== undefined) this.mat = m;
    const n = rings[0].length;
    const c = [0, 0, 0];
    for (const r of rings) for (const p of r) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }
    c[0] /= n * rings.length; c[1] /= n * rings.length; c[2] /= n * rings.length;
    for (let r = 0; r + 1 < rings.length; r++) {
      const A = rings[r], B = rings[r + 1];
      for (let i = 0; i < (closed ? n : n - 1); i++) {
        const j = (i + 1) % n;
        this.quad(A[i], A[j], B[j], B[i], c);
      }
    }
    return this;
  }

  // ── 沿 x 轴的部分圆柱（船篷、拱腹）：角度 a → (y = sin a, z = cos a)；inward 时朝轴心 ──
  arcX(x0, x1, cy, cz, r, a0, a1, n, m, inward, matFn) {
    const mid = (a0 + a1) / 2;
    const c = inward ? [(x0 + x1) / 2, cy + Math.sin(mid) * (r + 3), cz + Math.cos(mid) * (r + 3)] : [(x0 + x1) / 2, cy, cz];
    const p = (x, a) => [x, cy + Math.sin(a) * r, cz + Math.cos(a) * r];
    const prev = this.mat;
    for (let i = 0; i < n; i++) {
      const b0 = a0 + (a1 - a0) * i / n, b1 = a0 + (a1 - a0) * (i + 1) / n;
      if (matFn) this.mat = matFn(i);
      this.quad(p(x0, b0), p(x0, b1), p(x1, b1), p(x1, b0), c);
    }
    this.mat = prev;
    return this;
  }
  // 竖直方向的部分圆柱（亭柱、树干弯曲段）；a → (x = cos a, z = sin a)
  arcV(cx, cz, r, y0, y1, a0, a1, n, m, inward) {
    const mid = (a0 + a1) / 2;
    const c = inward ? [cx + Math.cos(mid) * (r + 3), (y0 + y1) / 2, cz + Math.sin(mid) * (r + 3)] : [cx, (y0 + y1) / 2, cz];
    const p = (a, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
    const prev = this.mat;
    for (let i = 0; i < n; i++) {
      const b0 = a0 + (a1 - a0) * i / n, b1 = a0 + (a1 - a0) * (i + 1) / n;
      this.quad(p(b0, y0), p(b1, y0), p(b1, y1), p(b0, y1), c);
    }
    this.mat = prev;
    return this;
  }

  // ── 条带立面：x = xf 的平面（朝 dir），每 1 px 宽一列，heightFn(z) → [y底, y顶] 或 null ──
  // 相邻同高列合并；返回段数组 [{z0, z1, y0, y1}]
  profileX(xf, z0, z1, heightFn, m, dir = 1) {
    const segs = [];
    let run = null;
    const flush = () => { if (run) { segs.push(run); run = null; } };
    for (let zz = z0; zz < z1; zz++) {
      const h = heightFn(zz);
      if (!h) { flush(); continue; }
      if (run && run.y0 === h[0] && run.y1 === h[1] && run.z1 === zz) run.z1++;
      else { flush(); run = { z0: zz, z1: zz + 1, y0: h[0], y1: h[1] }; }
    }
    flush();
    if (m !== undefined) this.mat = m;
    for (const s of segs) {
      this.quad([xf, s.y0, s.z0], [xf, s.y0, s.z1], [xf, s.y1, s.z1], [xf, s.y1, s.z0], [xf - dir, (s.y0 + s.y1) / 2, (s.z0 + s.z1) / 2]);
    }
    return segs;
  }
  // z = zf 的平面版本（朝 dir）
  profileZ(zf, x0, x1, heightFn, m, dir = 1) {
    const segs = [];
    let run = null;
    const flush = () => { if (run) { segs.push(run); run = null; } };
    for (let xx = x0; xx < x1; xx++) {
      const h = heightFn(xx);
      if (!h) { flush(); continue; }
      if (run && run.y0 === h[0] && run.y1 === h[1] && run.x1 === xx) run.x1++;
      else { flush(); run = { x0: xx, x1: xx + 1, y0: h[0], y1: h[1] }; }
    }
    flush();
    if (m !== undefined) this.mat = m;
    for (const s of segs) {
      this.quad([s.x0, s.y0, zf], [s.x1, s.y0, zf], [s.x1, s.y1, zf], [s.x0, s.y1, zf], [(s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, zf - dir]);
    }
    return segs;
  }

  // ── 像素精灵：面向相机的逐像素面片 ──
  // rows：字符串数组（'.' 透明）；map：字符 → 材质 或 [材质, 抖动]；锚点 = 底边中点的地面像素 (x,z) 与高度 y
  // 默认自发光（取亮阶，不受光照）且不描边；暗部由精灵自己用深色材质画
  sprite(x, z, y, rows, map, o = {}) {
    const S = this.scale, F = this.flags, MM = this.mat, D = this.dither;
    this.scale = [1, 1, 1];
    const flags = o.flags ?? (F_EMIT | F_NOLINE);
    const bias = o.bias ?? 0.15;
    const A = [x * G + VIEW[0] * bias, y * V + VIEW[1] * bias, z * G + VIEW[2] * bias];
    const P = (sx, sy) => [A[0] + R[0] * sx + U[0] * sy, A[1] + R[1] * sx + U[1] * sy, A[2] + R[2] * sx + U[2] * sy];
    const h = rows.length, w = rows[0].length;
    for (let j = 0; j < h; j++) {
      const row = rows[j];
      let i = 0;
      while (i < w) {
        const def = map[row[i]];
        if (def === undefined) { i++; continue; }
        const [mat, dith] = Array.isArray(def) ? def : [def, 1];
        let i1 = i + 1;
        while (i1 < w && row[i1] === row[i]) i1++;
        const x0 = i - w / 2 + (o.dx ?? 0), x1 = i1 - w / 2 + (o.dx ?? 0), yb = h - j - 1 + (o.dy ?? 0), yt = h - j + (o.dy ?? 0);
        const a = P(x0, yb), b = P(x1, yb), c = P(x1, yt), d = P(x0, yt);
        const ref = [(a[0] + c[0]) / 2 - VIEW[0], (a[1] + c[1]) / 2 - VIEW[1], (a[2] + c[2]) / 2 - VIEW[2]];
        this.mat = mat; this.flags = flags; this.dither = dith;
        this._tri(a, b, c, ref); this._tri(a, c, d, ref);
        i = i1;
      }
    }
    this.scale = S; this.flags = F; this.mat = MM; this.dither = D;
    return this;
  }

  // ── 水面倒影 ──
  // 关于水平面 y = aboutY 做镜像（竖向压缩 c），再沿屏幕向下平移 push 像素。返回新 Kit（原 Kit 不动）。
  //  · 离水有几 px 远的房子：aboutY = 0（关于自家墙脚的地面镜像），push = 墙脚到水边的屏幕行数，
  //    整面墙 + 屋檐都映进水面里；若关于水面镜像，屋后的高点会映到街后面去，只剩墙脚几行。
  //  · 紧贴水的物体（桥、水阁、船、岸边树）：aboutY = 水面高度，push = 0，就是真镜像。
  // 深度 = 镜像点自身深度：岸上的真实几何体（岸沿、岸墙水上部分）自然遮住倒影上缘，近岸物体挡住倒影下缘。
  reflect(aboutY = 0, push = 0, c = 0.7) {
    const o = new Kit();
    const n = this.pos.length / 3;
    const px = new Float32Array(n * 3);
    const ay = aboutY * V, bias = 0.3, ox = -U[0] * push, oy = -U[1] * push, oz = -U[2] * push;
    for (let v = 0; v < n; v++) {
      const X = this.pos[v * 3], Y = this.pos[v * 3 + 1], Z = this.pos[v * 3 + 2];
      px[v * 3] = X + VIEW[0] * bias + ox;
      px[v * 3 + 1] = ay - c * (Y - ay) + VIEW[1] * bias + oy;
      px[v * 3 + 2] = Z + VIEW[2] * bias + oz;
    }
    o.pos = Array.from(px);
    o.nor = this.nor.slice();
    o.info = this.info.slice();
    for (let v = 0; v < n; v++) {
      o.info[v * 4 + 2] = Math.floor(o.info[v * 4 + 2]) | F_WATER | F_NOLINE;
      o.info[v * 4 + 3] = 1.0;   // 不用 Bayer：着色器里按行隔行保留
    }
    o.nextId = this.nextId;
    return o;
  }

  clone() {
    const o = new Kit();
    o.pos = this.pos.slice(); o.nor = this.nor.slice(); o.info = this.info.slice();
    o.nextId = this.nextId; o._id = this._id; o.mat = this.mat; o.flags = this.flags; o.dither = this.dither;
    o.scale = this.scale.slice(); o.xf = this.xf; o._rot = this._rot; o._det = this._det;
    return o;
  }

  // 平移所有顶点（像素单位）
  translated(dx, dy, dz) {
    const o = this.clone();
    const wx = dx * G, wy = dy * V, wz = dz * G;
    for (let v = 0; v < o.pos.length / 3; v++) { o.pos[v * 3] += wx; o.pos[v * 3 + 1] += wy; o.pos[v * 3 + 2] += wz; }
    return o;
  }

  toGeometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('aInfo', new THREE.Float32BufferAttribute(this.info, 4));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

// 世界空间里沿屏幕方向移动 (sx, sy) 像素
export function screenOffset(v, sx, sy) {
  return [v[0] + R[0] * sx + U[0] * sy, v[1] + R[1] * sx + U[1] * sy, v[2] + R[2] * sx + U[2] * sy];
}
export { R as SCREEN_R, U as SCREEN_U };
