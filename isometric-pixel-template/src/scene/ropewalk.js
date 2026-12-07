// 挂帆索在浅色前场横跨两支木杆。支索吃力时拉直，挂帆索按自重下垂，垂下的短绳保持竖直。
import { F_NOLINE, cablePoint } from '../core/kit.js';
import { M } from '../theme/palette.js';
import { shore } from './terrain.js';

export function sailLine(k) {
  const left = [-58.5, 47, 6],
    right = [25.5, 43, 9];
  for (const [x, y, z] of [left, right]) {
    k.box(x - 2.3, z - 2.3, 4.6, 4.6, 15.2, 2.8, M.gravel);
    k.cyl(x, z, 1.5, 18, y - 18, 7, M.timber, 0.8);
    k.cyl(x, z, 1.4, y - 1, 1.8, 7, M.beam);
    k.f(F_NOLINE)
      .ribbon([x, y - 2, z], [x - 8, 16, z + 5], 1, M.rope)
      .f(0);
    k.cyl(x - 8, z + 5, 1.15, 15.2, 2.5, 6, M.beam);
  }
  const sag = 8;
  k.f(F_NOLINE).cable(left, right, { sag, material: M.rope }).f(0);
  const onLine = (t) => cablePoint(left, right, sag, t);
  // 裁片和夹扣共享索上的挂点，中段留空让一像素线在浅地面前读得完整。
  for (const [t0, t1, drop, color] of [
    [0.09, 0.21, 13, M.canvas],
    [0.22, 0.29, 9, M.paper],
    [0.78, 0.91, 15, M.canvas],
  ]) {
    const a = onLine(t0),
      b = onLine(t1);
    const hemA = [a[0] + 1, a[1] - drop, a[2] + 2.5],
      hemB = [b[0] + 0.5, b[1] - drop * 0.62, b[2] + 2];
    k.m(color).quad(a, b, hemB, hemA, [a[0], a[1] - 1, a[2] - 3]);
    for (const p of [a, b]) k.box(p[0] - 0.6, p[2] - 0.6, 1.2, 1.2, p[1] - 0.9, 1.8, M.beam);
  }
  for (const t of [0.36, 0.69]) {
    const p = onLine(t);
    k.f(F_NOLINE)
      .ribbon(p, [p[0], p[1] - 4, p[2]], 1, M.rope)
      .f(0);
  }
}

export function launchRails(k) {
  // 木滑道沿真实断面折下去，末段淹入水下。两条轨道与船底的支墩在一个方向上。
  for (let z = 14; z <= 61; z += 5) {
    const a = shore.heightAt(-110, z),
      b = shore.heightAt(-80, z);
    k.ribbon([-110, a + 0.3, z], [-80, b + 0.3, z], 2.4, M.timber);
  }
  for (const x of [-105, -86]) {
    const points = [-31, -15, 2, 14, 22, 28, 31, 34, 37, 40, 44, 48, 52, 57, 61];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      k.ribbon([x, shore.heightAt(x, a) + 0.8, a], [x, shore.heightAt(x, b) + 0.8, b], 1.7, M.beam);
    }
  }
  for (const x of [-114, -78]) {
    k.cyl(x, 61, 1.8, -1, 7, 7, M.beam);
    k.cyl(x, 61, 1.9, 5.6, 1.2, 7, M.paper);
  }
}

export function handcart(k, x, z) {
  const y = 15.2;
  k.box(x - 4, z - 3, 10, 6, y + 2.8, 1.3, M.timber);
  for (const dx of [-4, 3]) k.box(x + dx, z - 3, 1.4, 6, y + 4, 3.7, M.beam);
  for (const dz of [-3, 3]) {
    k.cylZ(z + dz - 0.55, z + dz + 0.55, x + 1, y + 2.8, 2.8, 8, M.navy);
    k.ribbon([x + 3, y + 3, z + dz], [x + 12, y + 5.5, z + dz], 1.2, M.timber);
  }
  for (const dx of [-2, 1]) k.cylZ(z - 3.4, z + 3.4, x + dx, y + 5.7, 1.7, 8, M.canvas);
}
