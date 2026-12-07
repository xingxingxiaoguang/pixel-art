// 地面绘制原语（全场景共享）
//
// 为什么要有这个文件：地面是一张「材质索引图」，1 个贴图像素 = 屏幕上 2×1 的亮点。
// 随手 `gp.set(x, z, 浅色)` 撒细节，单像素的高对比点就会变成满屏“芝麻点”，
// 而且每复制一个场景，这段写法就跟着复制一遍。这里把细节统一成「成团 + 中性色」的画法，
// 并在画完后提供去孤岛与量化检查，让问题在构建时暴露。
//
// 约定：
//   - 细节（碎石/浮土/草/垃圾）一律成团（≥2 像素相邻），不撒单点；
//   - 细节材质的明度要贴近底色（差值 < 18 左右），不要用最亮阶直接压在最暗的底上；
//   - 收尾调 denoise() 清一遍孤岛；构建时跑 check-ground.mjs 卡预算。

export function hexLum(h) {
  const n = parseInt(h.slice(1), 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
}

// 一撮石子：主体 + 至多两个相邻像素，保证不是单点
export function speckle(gp, { count, x0, z0, x1, z1, rnd, pick }) {
  for (let i = 0; i < count; i++) {
    const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
    const m = pick(rnd());
    gp.set(x, z, m);
    gp.set(x + 1, z, m);                 // 至少两像素，杜绝单点
    if (rnd() < 0.4) gp.set(x, z + 1, m);
  }
}

// 浮土 / 积尘：连续噪声切边缘，成团铺开（不是逐像素掷骰子）
export function dustPatch(gp, { x, z, rx, rz = rx * 0.55, fbm, rnd, seed = 0, pick, threshold = 0.52, scale = 0.22 }) {
  for (let j = -rx; j <= rx; j++) {
    for (let k = -Math.round(rz); k <= Math.round(rz); k++) {
      if ((j / rx) ** 2 + (k / rz) ** 2 > 1) continue;
      if (fbm((x + j) * scale, (z + k) * scale, seed) > threshold) {
        gp.set(x + j, z + k, pick(fbm((x + j) * 0.5, (z + k) * 0.5, seed + 3), rnd()));
      }
    }
  }
}

// 去孤岛：8 邻域里没有同类的像素，换成邻居里最多的材质。
// 细线条（≥2 个同色相邻）不会被误伤。
export function denoise(gp, passes = 1) {
  const n = gp.n, d = gp.d;
  for (let pass = 0; pass < passes; pass++) {
    const src = d.slice();
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      const k = j * n + i, m = src[k];
      let same = 0;
      const cnt = new Map();
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const v = src[k + dj * n + di];
        if (v === m) same++;
        cnt.set(v, (cnt.get(v) || 0) + 1);
      }
      if (same > 0) continue;   // 只清真正的单像素孤岛；两像素一撮保留
      let best = m, top = 0;
      for (const [v, c] of cnt) if (c > top) { top = c; best = v; }
      d[k] = best;
    }
  }
  return gp;
}

// 量化“芝麻点”：孤立的、与邻域明度差 ≥ delta 的像素占比
export function measureNoise(gp, lumOf, { delta = 14 } = {}) {
  const n = gp.n, d = gp.d;
  let isolated = 0, total = 0;
  const byMat = new Map();
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const k = j * n + i, m = d[k];
    total++;
    let same = 0;
    const cnt = new Map();
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const v = d[k + dj * n + di];
      if (v === m) same++;
      cnt.set(v, (cnt.get(v) || 0) + 1);
    }
    if (same > 0) continue;
    let best = m, top = 0;
    for (const [v, c] of cnt) if (c > top) { top = c; best = v; }
    if (Math.abs(lumOf(m) - lumOf(best)) >= delta) {
      isolated++;
      byMat.set(m, (byMat.get(m) || 0) + 1);
    }
  }
  return { isolated, total, ratio: isolated / total, byMat };
}
