// 船台是旧石面，行车道由反复碾压变浅，作坊门前另铺错缝石板。
// 在同一张索引图上从大面到局部按使用痕迹叠画，所有位置以作业坪左后角为原点。
import { mulberry32 } from '../core/kit.js';
import { fbm } from '../core/ground.js';
import { M } from '../theme/palette.js';
import { denoise, dustPatch, speckle } from '../../../tools/groundkit.mjs';
import { ART } from '../config.js';

export function paintYard(gp) {
  const { x0, z0, n } = gp,
    depth = ART.ground.depth;
  const rect = (x, z, w, d, mat) => gp.rect(x0 + x, z0 + z, w, d, mat);
  gp.rect(x0, z0, n, n, M.hardpack);

  // 大石板用交错的短缝；接缝在台车磨过的地方会被后画的路面盖住。
  for (const [left, top, width, rows] of [
    [5, 18, 64, 8],
    [74, 36, 60, 4],
    [148, 9, 55, 5],
    [106, 67, 88, 3],
  ]) {
    rect(left, top, width, rows * 7, M.flagstone);
    for (let row = 0; row < rows; row++) {
      const z = top + row * 7;
      rect(left, z, width, 1, M.seam);
      for (let x = left + 4 + (row % 2) * 6; x < left + width; x += 13) rect(x, z + 1, 1, 6, M.seam);
    }
  }
  // 下水台用通长枕木把船架荷载摊开。画面中的两根滑轨沿这些枕木继续伸入潮沟。
  for (let z = 58; z < depth; z += 7) {
    rect(9, z, 44, 3, M.flagstone);
    rect(9, z + 2, 44, 1, M.seam);
  }
  // 双辙顺着同一个弯，不给两个轮子各掷一次噪声。
  for (let x = 0; x < n; x++) {
    const bend = Math.round(38 + 8 * Math.sin(x / 37) - 4 * Math.cos(x / 21));
    const shoulder = Math.round(3 * fbm(x / 12, 0, 41));
    rect(x, bend - 6 - shoulder, 1, 13 + 2 * shoulder, M.wheelway);
    for (const offset of [-4, 3]) {
      if (fbm(x / 16, offset, 11) > 0.33) rect(x, bend + offset, 1, 2, M.rut);
    }
  }
  rect(72, 64, 119, 3, M.flagstone);
  rect(72, 65, 119, 1, M.seam);
  for (const x of [82, 110, 146, 177]) {
    rect(x, 63, 6, 4, M.seam);
    for (let j = 0; j < 6; j += 2) rect(x + j, 63, 1, 4, M.gravel);
  }
  // 从栈桥接回主路的斜弯。弯道内外侧用成片的压痕过渡到硬土。
  for (let z = 39; z < depth; z++) {
    const center = 91 + Math.round(56 * Math.sin((z - 39) / 49));
    rect(center - 6, z, 14, 1, M.wheelway);
    if (z % 28 < 21) {
      rect(center - 4, z, 2, 1, M.rut);
      rect(center + 4, z, 2, 1, M.rut);
    }
  }
  const rnd = mulberry32(37);
  for (const [x, z, rx, rz] of [
    [11, 9, 17, 8],
    [54, 52, 13, 5],
    [89, 12, 19, 9],
    [122, 55, 15, 5],
    [155, 20, 18, 8],
    [194, 44, 12, 6],
    [72, 86, 19, 7],
    [17, 79, 10, 5],
    [151, 91, 13, 5],
    [199, 81, 20, 9],
  ]) {
    dustPatch(gp, {
      x: x0 + x,
      z: z0 + z,
      rx,
      rz,
      fbm,
      rnd,
      seed: x,
      scale: 0.11,
      threshold: 0.39,
      pick: (tone) => (tone > 0.58 ? M.wheelway : M.rut),
    });
  }
  speckle(gp, {
    count: 40,
    x0,
    z0: z0 + depth - 5,
    x1: x0 + n,
    z1: z0 + depth - 2,
    rnd,
    pick: () => M.rut,
  });
  denoise(gp, 2);
}
