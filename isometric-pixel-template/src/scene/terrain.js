// 每一站给出沿岸的 x、草台后缘、临水坡肩和水面前缘，再展开为多条材质带。
import { sectionSurface } from '../core/sections.js';
import { F_NOLINE } from '../core/kit.js';
import { M } from '../theme/palette.js';
import { ART } from '../config.js';
import { paintYard } from './yard.js';

// 断面负责岸线高差。只有选择索引笔触时才给岸上的作业坪分配索引图。
export const paintGround = ART.choices.paving === 'indexed' ? paintYard : null;
const stations = [
  [-300, -118, 22, 260], [-153, -130, 14, 260],
  [-128, -130, 14, 260], [-103, -130, 9, 260], [-86, -130, 5, 260],
  [-72, -130, 8, 260], [-52, -130, 9, 260], [-34, -130, 3, 260],
  [-16, -130, -3, 260], [2, -130, -2, 260], [20, -130, 1, 260],
  [38, -130, -3, 260], [55, -130, -3, 260], [80, -130, -2, 260],
  [108, -130, 3, 260], [140, -130, 11, 260], [286, -112, 18, 260],
];
// 临水栈桥与潮线共享 z 基准。后方平地的宽度可以独立于船只的吃水高度。
export const quayZ = 26;
const profiles = stations.map(([x, back, lip, front]) => [
  [x, 15, back],
  [x, 15, quayZ + lip - 6],
  [x, 13, quayZ + lip],
  [x, 5, quayZ + lip + 5],
  [x, 1, quayZ + lip + 13],
  [x, 0, quayZ + lip + 17],
  [x, 0, quayZ + lip + 27],
  [x, 0, front + quayZ],
]);
export const shore = sectionSurface(profiles);

function edge(kit, a, b, inward, water) {
  const colors = water ? [M.lagoon, M.deep] : [M.cliff, M.strata];
  const ref = [a[0] + inward[0], a[1], a[2] + inward[1]];
  const middle = (p) => [p[0], Math.max(-3, p[1] - 4), p[2]];
  const base = (p) => [p[0], -8, p[2]];
  kit.m(colors[0]).quad(a, b, middle(b), middle(a), ref);
  kit.m(colors[1]).quad(middle(a), middle(b), base(b), base(a), ref);
}

export function buildShore(k) {
  k.f(F_NOLINE);
  shore.paint(k, [M.field, M.sedge, M.cliff, M.sand, M.gravel, M.lagoon, M.sea]);
  for (let i = 1; i < profiles.length; i++) {
    const a = profiles[i - 1],
      b = profiles[i];
    edge(k, a[0], b[0], [0, 1], false);
    edge(k, a.at(-1), b.at(-1), [0, -1], true);
    // 泡沫沿同一条潮线走，在沙滩上有意留缺口。
    if (i % 4 !== 1) k.ribbon(a[5], b[5], 1.3, M.foam, 1, 1, 0.25);
  }
  for (const [row, inward] of [
    [profiles[0], 1],
    [profiles.at(-1), -1],
  ]) {
    for (let j = 0; j < row.length - 1; j++) edge(k, row[j], row[j + 1], [inward, 0], j >= 5);
  }
  // x 增、z 减时笔触在屏幕上横向展开，适合浅水的碎光。
  for (const [x, offset, w] of [
    [-153, 47, 14], [-143, 54, 9], [-127, 82, 18], [-114, 94, 8], [-102, 66, 12],
    [-80, 76, 7], [-67, 88, 15], [-47, 92, 11], [-21, 79, 9], [3, 90, 20],
    [25, 79, 7], [43, 92, 12], [69, 81, 13], [93, 76, 20], [118, 65, 12],
    [-64, 45, 9],
    [-49, 36, 5],
    [-58, 51, 4],
    [-22, 34, 8],
    [-25, 51, 14],
    [-11, 58, 6],
    [7, 34, 5],
    [29, 52, 13],
    [36, 46, 5],
    [52, 27, 8],
    [65, 41, 9],
    [72, 30, 3],
  ]) {
    const z = quayZ + offset;
    k.ribbon([x, 0.25, z], [x + w, 0.25, z - w], 1.1, M.lagoon);
    k.ribbon([x + 2, 0.3, z + 2], [x + 4, 0.3, z], 0.9, M.foam);
  }
  // 长短不一的草皮切断岸缘的平行线。每个角点投回支撑三角形。
  for (const [x, offset, w, d, m] of [
    [-68, -1, 12, 4, M.sedge],
    [-58, 3, 9, 3, M.field],
    [-35, -5, 11, 3, M.sedge],
    [-16, -12, 7, 3, M.sedge],
    [9, -10, 10, 3, M.sedge],
    [33, -13, 9, 3, M.sedge],
    [60, -17, 8, 3, M.sedge],
    [-69, 13, 7, 2, M.sand],
    [-40, 9, 8, 2, M.cliff],
    [4, 6, 7, 1.6, M.sand],
    [57, -2, 5, 2, M.cliff],
  ]) {
    const z = quayZ + offset;
    const point = (dx, dz) => [x + dx, shore.heightAt(x + dx, z + dz) + 0.16, z + dz];
    const a = point(0, d * 0.4),
      b = point(w * 0.45, 0),
      c = point(w, d * 0.4),
      e = point(w * 0.65, d),
      f = point(w * 0.15, d);
    const ref = [x, 0, z];
    k.m(m).tri(a, b, e, ref).tri(b, c, e, ref).tri(a, e, f, ref);
  }
  k.f(0);
}

export function plantBank(k) {
  // 同一簇内也分别查询各自的地面高度，避免草根悬在坡外。
  for (const [x, offset, size] of [
    [-67, 18, 6],
    [-60, 20, 4],
    [-54, 23, 3],
    [-31, 10, 4],
    [-28, 13, 2],
    [9, 8, 4],
    [16, 11, 2],
    [43, 5, 6],
    [47, 10, 4],
    [53, 9, 2],
    [68, 6, 4],
    [-74, -28, 5],
  ]) {
    const z = quayZ + offset, h = shore.heightAt(x, z);
    k.rock(x, h, z, size, size * 0.58, size * 0.8, M.gravel, 91 + x);
  }
  for (const [x, offset] of [
    [-68, 7],
    [-63, 9],
    [-56, 8],
    [-24, -1],
    [7, -4],
    [34, -7],
    [59, -12],
    [68, -11],
  ]) {
    const z = quayZ + offset;
    for (let n = 0; n < 4; n++) {
      const px = x + n * 1.4,
        pz = z + Math.sin(n * 2) * 1.8,
        h = shore.heightAt(px, pz);
      k.ribbon([px, h, pz], [px - 1 + n * 0.6, h + 3 + (n % 3), pz], 1.25, n % 2 ? M.reed : M.pine);
    }
  }
}

export function pine(k, x, z, size) {
  const y = shore.heightAt(x, z),
    s = size;
  k.cyl(x, z, 1.6 * s, y, 18 * s, 6, M.beam, 1 * s);
  k.ribbon([x, y + 9 * s, z], [x - 5 * s, y + 16 * s, z], 2 * s, M.beam);
  for (const [dx, dy, dz, r] of [
    [-5, 17, 1, 8],
    [4, 18, 1, 7],
    [0, 21, -2, 9],
    [-1, 24, -2, 5],
  ]) {
    k.rock(
      x + dx * s,
      y + dy * s,
      z + dz * s,
      r * s,
      4 * s,
      r * 0.8 * s,
      dy > 18 ? M.pine : M.needles,
      dy + x
    );
  }
}
