// 地面：一张 n×n 的「材质索引图」。每个贴图像素 = 1 个地面像素 = 屏幕上 2×1 的菱形。
// 所有道路、裂纹、污渍、碎石都在这里画，不需要任何地面几何体。
import * as THREE from 'three';
import { GROUND } from '../config.js';

// 确定性哈希：同一个 (x,z,seed) 永远得到同一个 0..1 值
export function hash2(x, y, seed = 0) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 362437)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function vnoise(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x, y, seed = 0, oct = 3) {
  let s = 0, amp = 0.5, f = 1, total = 0;
  for (let i = 0; i < oct; i++) { s += vnoise(x * f, y * f, seed + i * 17) * amp; total += amp; amp *= 0.5; f *= 2; }
  return s / total;
}

export class GroundPainter {
  constructor() {
    if (!GROUND || !Number.isSafeInteger(GROUND.size) || GROUND.size < 1 ||
        !Number.isSafeInteger(GROUND.x0) || !Number.isSafeInteger(GROUND.z0)) throw new Error('索引地面需要 art.json.ground 的整数 x0、z0 和正整数 size');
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
  texture() {
    const data = new Uint8Array(this.n * this.n * 4);
    for (let i = 0; i < this.n * this.n; i++) { data[i * 4] = this.d[i]; data[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(data, this.n, this.n, THREE.RGBAFormat);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  }
}
