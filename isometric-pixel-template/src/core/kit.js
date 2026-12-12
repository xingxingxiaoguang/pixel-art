// 像素单位建模工具箱：所有坐标都是「像素」（xg, yg, zg），不是米。
// Kit 直接用材质索引给面着色；带 UV 的模型由 world.addModel 接入。
// aInfo 四通道 = (物体ID, 材质索引, 标志, 抖动阈值)；F_NOLINE 跳过描边，F_EMIT 跳过光照。
// ribbon/vq 是屏幕系图元（旗、烟、沙粒）：顶点先在屏幕 R/U 平面排好，再乘像素尺度。
import * as THREE from 'three';
import { G, V, CAM_DIR as VIEW, SCREEN_R } from '../config.js';

export const F_NOLINE = 2;   // 不参与描边（细线、烟、尘）
export const F_EMIT = 4;     // 自发光
export const F_GROUND_CONTACT = 8;   // 仅在与承载面相接时免描边
export const F_GROUND_SURFACE = 16;  // 接地判定的承载面

// 索具与挂件共同取样同一条中心线。t 为两端之间的比例，返回 Kit 空间的三维点。
export function cablePoint(start, end, sag, t) {
  const [x, y, z] = start.map((v, i) => v + (end[i] - v) * t);
  return [x, y - 4 * sag * t * (1 - t), z];
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// 确定性随机数：同一个 seed 永远得到同一串值，画面才可复现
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
  constructor(defaultTag = null) {
    this.pos = []; this.nor = []; this.info = [];
    this.nextId = 2; this._id = 1;
    this.mat = 0; this.flags = 0; this.dither = 1;
    this.scale = [G, V, G];   // 像素→世界；等比屏幕系用 setScale(1,1,1)
    this._tag = defaultTag; this._tagNext = null;
    this.groupNames = {};      // id → 组名（描边色按组查）
  }
  group(fn) {
    const p = this._id, id = this.nextId++;
    this._id = id; this.groupNames[id] = this._tagNext ?? this._tag; this._tagNext = null;
    if (globalThis.__pixelTrace) (this.traces ??= {})[id] = globalThis.__pixelTrace();
    fn(this);
    this._id = p;
    return this;
  }
  // 只记录供取景诊断用的连续三角面范围。保持描边 ID、材质与绘制顺序。
  part(spec, draw) {
    const start = this.pos.length / 3;
    draw(this);
    const end = this.pos.length / 3;
    if (end > start) {
      const ranges = this.parts ??= [];
      const meta = typeof spec === 'string' ? {name: spec} : spec;
      ranges.push({ ...meta, start, end, trace: globalThis.__pixelTrace?.() });
    }
    return this;
  }
  tag(name) { this._tagNext = name; return this; }   // 只作用于下一个 group()
  m(mat) { this.mat = mat; return this; }
  f(flags) { this.flags = flags; return this; }
  setScale(sx, sy, sz) { this.scale = [sx, sy, sz]; return this; }

  // ── 核心：三角形 ──
  _tri(a, b, c, ref, da, db, dc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-9) return;
    nx /= len; ny /= len; nz /= len;
    if (ref) {
      const mx = (a[0] + b[0] + c[0]) / 3 - ref[0], my = (a[1] + b[1] + c[1]) / 3 - ref[1], mz = (a[2] + b[2] + c[2]) / 3 - ref[2];
      if (nx * mx + ny * my + nz * mz < 0) { const t = b; b = c; c = t; [db, dc] = [dc, db]; nx = -nx; ny = -ny; nz = -nz; }
    }
    const S = this.scale;
    let wx = nx / S[0], wy = ny / S[1], wz = nz / S[2];
    const wl = Math.hypot(wx, wy, wz); wx /= wl; wy /= wl; wz /= wl;
    const pts = [a, b, c], ds = [da, db, dc], I = this.info;
    for (let i = 0; i < 3; i++) {
      const p = pts[i];
      this.pos.push(p[0] * S[0], p[1] * S[1], p[2] * S[2]);
      this.nor.push(wx, wy, wz);
      I.push(this._id, this.mat, this.flags, ds[i] === undefined ? this.dither : ds[i]);
    }
  }
  quad(a, b, c, d, ref) { this._tri(a, b, c, ref); this._tri(a, c, d, ref); return this; }
  tri(a, b, c, ref) { this._tri(a, b, c, ref); return this; }

  // ── 体块 ──
  box(x, z, w, d, y, h, m) {
    return this.tbox(x, z, w, d, y, h, 0, 0, m);
  }
  // 收分盒体：顶面四边向内收 ix / iz
  tbox(x, z, w, d, y, h, ix, iz, m) {
    if (m !== undefined) this.mat = m;
    const x1 = x + w, z1 = z + d, y1 = y + h, c = [x + w / 2, y + h / 2, z + d / 2];
    const t = (xx, zz) => [xx + (xx === x ? ix : -ix), y1, zz + (zz === z ? iz : -iz)];
    this.quad(t(x, z), t(x1, z), t(x1, z1), t(x, z1), c);
    this.quad([x, y, z], [x1, y, z], t(x1, z), t(x, z), c);
    this.quad([x1, y, z], [x1, y, z1], t(x1, z1), t(x1, z), c);
    this.quad([x1, y, z1], [x, y, z1], t(x, z1), t(x1, z1), c);
    this.quad([x, y, z1], [x, y, z], t(x, z), t(x, z1), c);
    return this;
  }
  // 双坡屋顶薄壳：axis='x' 屋脊沿 x；mBack/mEnd 用于更可控的暗坡与山墙
  gable(x, z, w, d, y, h, axis, m, mBack, mEnd) {
    if (m !== undefined) this.mat = m;
    const front = this.mat, back = mBack === undefined ? front : mBack, end = mEnd === undefined ? front : mEnd;
    const x1 = x + w, z1 = z + d, yr = y + h, c = [x + w / 2, y, z + d / 2];
    const A = [x, y, z], B = [x1, y, z], C = [x1, y, z1], D = [x, y, z1];
    if (axis === 'x') {
      const R0 = [x, yr, z + d / 2], R1 = [x1, yr, z + d / 2];
      this.mat = back; this.quad(A, B, R1, R0, c);
      this.mat = front; this.quad(D, C, R1, R0, c);
      this.mat = end; this.tri(A, D, R0, c); this.tri(B, C, R1, c);
    } else {
      const R0 = [x + w / 2, yr, z], R1 = [x + w / 2, yr, z1];
      this.mat = back; this.quad(A, D, R1, R0, c);
      this.mat = front; this.quad(B, C, R1, R0, c);
      this.mat = end; this.tri(A, B, R0, c); this.tri(D, C, R1, c);
    }
    this.mat = front;
    return this;
  }
  // 单坡棚顶：四个角各自给出高度 h00/h10/h11/h01
  shed(x, z, w, d, y, h00, h10, h11, h01, m) {
    if (m !== undefined) this.mat = m;
    const x1 = x + w, z1 = z + d, c = [x + w / 2, y, z + d / 2];
    const p00 = [x, y + h00, z], p10 = [x1, y + h10, z], p11 = [x1, y + h11, z1], p01 = [x, y + h01, z1];
    const b00 = [x, y, z], b10 = [x1, y, z], b11 = [x1, y, z1], b01 = [x, y, z1];
    this.quad(p00, p10, p11, p01, c);
    this.quad(b00, b10, p10, p00, c); this.quad(b10, b11, p11, p10, c);
    this.quad(b11, b01, p01, p11, c); this.quad(b01, b00, p00, p01, c);
    return this;
  }

  // ── 柱体 ──
  cyl(cx, cz, r, y, h, n, m, r2, rot) {
    if (m !== undefined) this.mat = m;
    if (r2 === undefined) r2 = r;
    if (rot === undefined) rot = Math.PI / n;
    const y1 = y + h, c = [cx, y + h / 2, cz];
    for (let i = 0; i < n; i++) {
      const a0 = rot + (i / n) * Math.PI * 2, a1 = rot + ((i + 1) / n) * Math.PI * 2;
      const b0 = [cx + Math.cos(a0) * r, y, cz + Math.sin(a0) * r], b1 = [cx + Math.cos(a1) * r, y, cz + Math.sin(a1) * r];
      const t0 = [cx + Math.cos(a0) * r2, y1, cz + Math.sin(a0) * r2], t1 = [cx + Math.cos(a1) * r2, y1, cz + Math.sin(a1) * r2];
      this.quad(b0, b1, t1, t0, c);
      if (r2 > 0.001) this.tri(t0, t1, [cx, y1, cz], c);
    }
    return this;
  }
  cylX(x0, x1, cy, cz, r, n, m, rot) {
    if (m !== undefined) this.mat = m;
    if (rot === undefined) rot = Math.PI / n;
    const c = [(x0 + x1) / 2, cy, cz], p = (x, a) => [x, cy + Math.sin(a) * r, cz + Math.cos(a) * r];
    for (let i = 0; i < n; i++) {
      const a0 = rot + (i / n) * Math.PI * 2, a1 = rot + ((i + 1) / n) * Math.PI * 2;
      this.quad(p(x0, a0), p(x0, a1), p(x1, a1), p(x1, a0), c);
      this.tri(p(x0, a0), p(x0, a1), c, c); this.tri(p(x1, a1), p(x1, a0), c, c);
    }
    return this;
  }
  cylZ(z0, z1, cx, cy, r, n, m, rot) {
    if (m !== undefined) this.mat = m;
    if (rot === undefined) rot = Math.PI / n;
    const c = [cx, cy, (z0 + z1) / 2], p = (z, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];
    for (let i = 0; i < n; i++) {
      const a0 = rot + (i / n) * Math.PI * 2, a1 = rot + ((i + 1) / n) * Math.PI * 2;
      this.quad(p(z0, a0), p(z0, a1), p(z1, a1), p(z1, a0), c);
      this.tri(p(z0, a0), p(z0, a1), c, c); this.tri(p(z1, a1), p(z1, a0), c, c);
    }
    return this;
  }

  // ── 贴花 ──
  flat(x, z, w, d, y, m, lift) {
    if (m !== undefined) this.mat = m;
    const yy = y + (lift === undefined ? 0.06 : lift);
    this.quad([x, yy, z], [x + w, yy, z], [x + w, yy, z + d], [x, yy, z + d], [x + w / 2, yy - 1, z + d / 2]);
    return this;
  }
  wallX(x, z0, z1, y0, y1, m, dir, lift) {
    if (m !== undefined) this.mat = m;
    const d = dir === undefined ? 1 : dir, xx = x + d * (lift === undefined ? 0.06 : lift);
    this.quad([xx, y0, z0], [xx, y0, z1], [xx, y1, z1], [xx, y1, z0], [x - d, (y0 + y1) / 2, (z0 + z1) / 2]);
    return this;
  }
  wallZ(z, x0, x1, y0, y1, m, dir, lift) {
    if (m !== undefined) this.mat = m;
    const d = dir === undefined ? 1 : dir, zz = z + d * (lift === undefined ? 0.06 : lift);
    this.quad([x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz], [(x0 + x1) / 2, (y0 + y1) / 2, z - d]);
    return this;
  }
  // 任意四边形上的贴花：q = [P00, P10, P11, P01]，沿法线抬升 lift
  patch(q, u0, v0, u1, v1, m, lift) {
    if (m !== undefined) this.mat = m;
    const L = lift === undefined ? 0.06 : lift;
    const P = (u, v) => {
      const a = q[0], b = q[1], c = q[2], d = q[3], r = [];
      for (let i = 0; i < 3; i++) {
        const top = a[i] + (b[i] - a[i]) * u, bot = d[i] + (c[i] - d[i]) * u;
        r.push(top + (bot - top) * v);
      }
      return r;
    };
    const n = norm(cross([q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], [q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]]));
    const sx = n[0] / G, sy = n[1] / V, sz = n[2] / G, sl = Math.hypot(sx, sy, sz) || 1;
    const o = [sx / sl * L / G, sy / sl * L / V, sz / sl * L / G];
    const A = P(u0, v0), B = P(u1, v0), C = P(u1, v1), D = P(u0, v1), pts = [A, B, C, D];
    for (const p of pts) { p[0] += o[0]; p[1] += o[1]; p[2] += o[2]; }
    this.quad(A, B, C, D, [(A[0] + C[0]) / 2 - n[0], (A[1] + C[1]) / 2 - n[1], (A[2] + C[2]) / 2 - n[2]]);
    return this;
  }

  // ── 面向相机的面片：屏幕宽 w 像素、高 h 像素，左缘对齐整像素 ──
  vq(x, z, w, y, h, m, d0, d1, bias) {
    const cx = x + SCREEN_R[0] * w / (2 * this.scale[0]), cz = z + SCREEN_R[2] * w / (2 * this.scale[2]);
    return this.ribbon([cx, y, cz], [cx, y + h, cz], w, m, d0, d1, bias);
  }
  ribbon(p0, p1, w, m, d0, d1, bias) {
    if (m !== undefined) this.mat = m;
    // 先在世界空间构造垂直于视线和线段的宽，再换回作者的单位。
    const S = this.scale;
    if (bias) {
      const shift = VIEW.map((v, i) => v * bias / S[i]);
      p0 = p0.map((v, i) => v + shift[i]);
      p1 = p1.map((v, i) => v + shift[i]);
    }
    const direction = p1.map((v, i) => (v - p0[i]) * S[i]);
    const perpendicular = norm(cross(direction, VIEW));
    const o = perpendicular.map((v, i) => v * w / (2 * S[i]));
    const A = [p0[0] - o[0], p0[1] - o[1], p0[2] - o[2]], B = [p0[0] + o[0], p0[1] + o[1], p0[2] + o[2]];
    const C = [p1[0] + o[0], p1[1] + o[1], p1[2] + o[2]], D = [p1[0] - o[0], p1[1] - o[1], p1[2] - o[2]];
    const ref = A.map((v, i) => (v + C[i]) / 2 - VIEW[i] / S[i]);
    const a = d0 === undefined ? this.dither : d0, b = d1 === undefined ? a : d1;
    this._tri(A, B, C, ref, a, a, b);
    this._tri(A, C, D, ref, a, b, b);
    return this;
  }

  // 固定两端的下垂线。sag 是跨中低于弦的建模高度，width 是成品像素。
  // 每个采样点只算一次左右边，邻段共享这条边，弯处不会出现独立线段的接缝。
  cable(start, end, { sag, width = 1, material = this.mat }) {
    if (!Number.isFinite(sag) || sag < 0 || !Number.isFinite(width) || width <= 0)
      throw new RangeError('悬索需要非负下垂量和正线宽');
    if (!sag) return this.ribbon(start, end, width, material);
    this.m(material);
    const delta = end.map((v, i) => v - start[i]);
    const steps = Math.max(2, Math.ceil(Math.sqrt(4 * sag * this.scale[1])));
    let previous;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const center = cablePoint(start, end, sag, t);
      const tangent = [delta[0], delta[1] + 4 * sag * (2 * t - 1), delta[2]];
      const normal = norm(cross(tangent.map((v, i) => v * this.scale[i]), VIEW));
      const offset = normal.map((v, i) => v * width / (2 * this.scale[i]));
      const edges = [-1, 1].map(sign => center.map((v, i) => v + sign * offset[i]));
      if (previous) {
        const behind = center.map((v, i) => v - VIEW[i] / this.scale[i]);
        this.quad(previous[0], previous[1], edges[1], edges[0], behind);
      }
      previous = edges;
    }
    return this;
  }

  // ── 岩石 / 晶体 ──
  rock(cx, cy, cz, rx, ry, rz, m, seed, squash) {
    if (m !== undefined) this.mat = m;
    const rnd = mulberry32(seed || 1), T = (1 + Math.sqrt(5)) / 2;
    const base = [[-1, T, 0], [1, T, 0], [-1, -T, 0], [1, -T, 0], [0, -1, T], [0, 1, T], [0, -1, -T], [0, 1, -T], [T, 0, -1], [T, 0, 1], [-T, 0, -1], [-T, 0, 1]];
    const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const v = base.map(p => {
      const n = norm(p), j = 0.78 + rnd() * 0.44;
      let y = cy + n[1] * ry * j;
      if (squash) y = Math.max(y, 0);
      return [cx + n[0] * rx * j, y, cz + n[2] * rz * j];
    });
    const c = [cx, cy, cz];
    for (const f of faces) this._tri(v[f[0]], v[f[1]], v[f[2]], c);
    return this;
  }
  octa(cx, cy, cz, rx, ry, rz, m) {
    if (m !== undefined) this.mat = m;
    const c = [cx, cy, cz], T = [cx, cy + ry, cz], B = [cx, cy - ry, cz];
    const p = [[cx + rx, cy, cz], [cx, cy, cz + rz], [cx - rx, cy, cz], [cx, cy, cz - rz]];
    for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4]; this._tri(T, a, b, c); this._tri(B, a, b, c); }
    return this;
  }

  // 按物体平均深度拆成若干 Kit：每个物体整块套一个雾量（像素画的空气透视）
  splitByDepth(bucketOf, nBuckets) {
    const nt = this.pos.length / 9, acc = new Map(), idOf = t => this.info[(t * 3) * 4];
    for (let t = 0; t < nt; t++) {
      const id = idOf(t);
      let a = acc.get(id);
      if (!a) { a = [0, 0, 0, 0]; acc.set(id, a); }
      for (let k = 0; k < 3; k++) { const b = (t * 3 + k) * 3; a[0] += this.pos[b]; a[1] += this.pos[b + 1]; a[2] += this.pos[b + 2]; a[3]++; }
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

  // ── 参数化建筑原语 ──
  // 在已存在的体块立面上开洞：axis='z' 墙面 z=fixed，axis='x' 墙面 x=fixed
  wallWithOpenings(axis, fixed, from, to, y0, h, m, openings = [], opt = {}) {
    const lift = opt.lift ?? 0.14, dir = opt.dir ?? 1;
    const put = (a0, a1, y, hh, mm, lf = lift) => {
      if (a1 - a0 <= 0 || hh <= 0) return;
      if (axis === 'z') this.wallZ(fixed, a0, a1, y, y + hh, mm, dir, lf);
      else this.wallX(fixed, a0, a1, y, y + hh, mm, dir, lf);
    };
    put(from, to, y0, h, m);
    if (opt.skirt) put(from, to, y0, Math.min(opt.skirt.h, h), opt.skirt.mat ?? m, lift + 0.03);
    if (opt.seams) {
      const st = opt.seams.step, inset = opt.seams.inset ?? 4, f0 = opt.seams.from ?? 0;
      for (let a = from + inset; a < to - inset; a += st) put(a, a + 1, y0 + f0, h - f0, opt.seams.mat ?? m, lift + 0.05);
    }
    for (const o of openings) {
      const a0 = o.at, a1 = o.at + o.w, oy = y0 + (o.y ?? 0), oh = o.h ?? 10, frame = o.frame ?? this.mat;
      const glass = o.kind === 'window' && o.glass != null, oldFlags = this.flags;
      if (glass && o.lit) this.flags = oldFlags | F_EMIT;
      put(a0, a1, oy, oh, glass ? o.glass : (o.fill ?? frame), lift + (o.kind === 'window' ? 0.14 : 0.1));
      this.flags = oldFlags;
      if (o.inner != null) put(a0 + 2, a1 - 2, oy, oh - 2, o.inner, lift + 0.16);
      const fw = o.frameW ?? (o.frame != null ? 1 : 0);
      put(a0 - fw, a0, oy - fw, oh + fw * 2, frame, lift + 0.22);
      put(a1, a1 + fw, oy - fw, oh + fw * 2, frame, lift + 0.22);
      put(a0 - fw, a1 + fw, oy + oh, fw, frame, lift + 0.22);
      put(a0 - fw, a1 + fw, oy - fw, fw, frame, lift + 0.22);
      if (o.kind === 'window' && o.mullions) {
        const mx = a0 + Math.floor((a1 - a0) / 2), my = oy + Math.floor(oh / 2);
        put(mx, mx + 1, oy, oh, frame, lift + 0.32);
        put(a0, a1, my, 1, frame, lift + 0.32);
      }
      if (o.kind === 'door' && (o.knob ?? (o.knobMat != null))) put(a1 - 3, a1 - 2, oy + Math.floor(oh / 2), 1, o.knobMat ?? frame, lift + 0.34);
      o._px = [a0, a1, oy, oy + oh];
    }
    return openings;
  }
  // 栏杆：沿折线跑立柱 + 横杆
  railing(points, opt = {}) {
    const h = opt.h ?? 10, step = opt.step ?? 6, m = opt.m ?? this.mat, rails = opt.rails ?? [0.35, 0.68, 1], post = opt.post ?? m;
    for (let i = 0; i < points.length - 1; i++) {
      const [x0, z0] = points[i], [x1, z1] = points[i + 1], len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / step));
      for (let k = 0; k <= n; k++) {
        const t = k / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, yb = points[i][2] ?? 0;
        this.box(x - 0.5, z - 0.5, 1, 1, yb, h, post);
      }
      for (const r of rails) this.ribbon([x0, (points[i][2] ?? 0) + h * r, z0], [x1, (points[i][2] ?? 0) + h * r, z1], opt.thick ?? 0.6, m);
    }
    return this;
  }
  // 梯子：两根边梁 + 等距踏面
  ladder(x, z, y0, y1, w = 4, m = this.mat, opt = {}) {
    const rail = 0.7;
    this.box(x, z, rail, rail, y0, y1 - y0, m);
    this.box(x + w - rail, z, rail, rail, y0, y1 - y0, m);
    for (let y = y0 + 2; y < y1 - 1; y += opt.step ?? 3) this.box(x, z, w, rail, y, 0.6, opt.rung ?? m);
    return this;
  }
  // 台阶：从低到高逐级收进
  stairs(x, z, w, steps, rise, run, m, opt = {}) {
    for (let i = 0; i < steps; i++) {
      const level = opt.descending ? steps - i : i + 1;
      const mat = level === steps ? opt.tread ?? m : m;
      this.box(x, z + i * run, w, run, opt.baseY ?? 0, rise * level, mat);
    }
    return this;
  }

  toGeometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('aInfo', new THREE.Float32BufferAttribute(this.info, 4));
    if (this.traces) g.userData.traces = this.traces;
    if (this.parts) g.userData.pixelParts = this.parts.slice();
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
