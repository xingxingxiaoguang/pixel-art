// 地面：一张 576×576 的「材质索引图」，每个贴图像素 = 1 个地面像素 = 屏幕上 2×1 的菱形。
// 所有瓦片、道路、裂纹、污渍都在这里画，不需要任何几何体。
import * as THREE from 'three';
import { GROUND } from './config.js';

function hash2(x, y, seed) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 362437)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function vnoise(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x, y, seed = 0, oct = 3) {
  let s = 0, a = 0.5, f = 1, t = 0;
  for (let i = 0; i < oct; i++) { s += vnoise(x * f, y * f, seed + i * 17) * a; t += a; a *= 0.5; f *= 2; }
  return s / t;
}

export class GroundPainter {
  constructor() {
    this.x0 = GROUND.x0; this.z0 = GROUND.z0; this.n = GROUND.size;
    this.d = new Uint8Array(this.n * this.n);
  }
  set(x, z, m) {
    const i = Math.floor(x) - this.x0, j = Math.floor(z) - this.z0;
    if (i < 0 || j < 0 || i >= this.n || j >= this.n) return;
    this.d[j * this.n + i] = typeof m === 'function' ? m(Math.floor(x), Math.floor(z)) : m;
  }
  get(x, z) {
    const i = Math.floor(x) - this.x0, j = Math.floor(z) - this.z0;
    if (i < 0 || j < 0 || i >= this.n || j >= this.n) return 0;
    return this.d[j * this.n + i];
  }
  rect(x, z, w, d, m) {
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) this.set(x + i, z + j, m);
    return this;
  }
  disc(cx, cz, r, m) {
    const r2 = r * r;
    for (let j = Math.floor(cz - r); j <= cz + r; j++)
      for (let i = Math.floor(cx - r); i <= cx + r; i++) {
        const dx = i + 0.5 - cx, dz = j + 0.5 - cz;
        if (dx * dx + dz * dz <= r2) this.set(i, j, m);
      }
    return this;
  }
  // 宽度 w 的线段
  line(x0, z0, x1, z1, m, w = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0), 1) * 2;
    const hw = (w - 1) / 2;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = Math.round(x0 + (x1 - x0) * t), z = Math.round(z0 + (z1 - z0) * t);
      for (let b = 0; b < w; b++) this.set(x + b - Math.floor(hw), z + b - Math.floor(hw), m);
    }
    return this;
  }
  texture() {
    const data = new Uint8Array(this.n * this.n * 4);
    for (let i = 0; i < this.n * this.n; i++) { data[i * 4] = this.d[i]; data[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(data, this.n, this.n, THREE.RGBAFormat);
    t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  }
}
