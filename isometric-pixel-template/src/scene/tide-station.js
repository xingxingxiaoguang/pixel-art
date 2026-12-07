// 坡上的验潮站、坡脚的水尺和防浪堆石沿一道断面相连。
// 台阶以同一水平踏面向潮间带递降，坡脚的水尺用交替的整块漆面标出刻度。
import { M } from '../theme/palette.js';
import { F_NOLINE } from '../core/kit.js';
import { shore } from './terrain.js';

export function tideStation(k) {
  const x = 104,
    z = -6,
    floor = 17;
  k.box(x - 1, z - 1, 24, 17, 15, 2, M.strata);
  k.box(x, z, 22, 15, floor, 13, M.enamel);
  k.gable(x - 1.4, z - 1.5, 25, 18, 30, 7, 'x', M.navy, M.enamel, M.paper);
  k.wallWithOpenings('z', z + 15, x, x + 22, floor, 13, M.enamel, [
    { kind: 'window', at: x + 2, y: 5, w: 8, h: 5, glass: M.glass, frame: M.paper, mullions: true },
    { kind: 'door', at: x + 13, w: 6, h: 10, fill: M.navy, frame: M.timber },
  ]);
  for (const dx of [0, 10, 21]) k.box(x + dx, z + 15, 1, 0.7, floor, 13, M.timber);
  k.stairs(x + 12, z + 15, 8, 2, 1, 2, M.gravel, { baseY: 15, descending: true });
  k.cyl(x + 2, z + 17, 1.2, 15, 30, 6, M.paper, 0.65);
  k.f(F_NOLINE).ribbon([x + 2, 45, z + 17], [x + 2, 58, z + 17], 1, M.navy);
  k.ribbon([x + 2, 42, z + 17], [x - 8, 16, z + 22], 1, M.rope).f(0);
  // 信号旗的轮廓与细杆交会，只在杆顶留下窄而明确的色面。
  k.m(M.oxide).tri([x + 2, 53, z + 17], [x + 10, 50, z + 17], [x + 2, 48, z + 17], [x, 50, z + 16]);
  for (let i = 0; i < 9; i++) {
    const zz = 20 + i * 3;
    const top = Math.max(shore.heightAt(x + 13, zz), shore.heightAt(x + 13, zz + 3)) + 0.5;
    k.box(x + 10, zz, 6, 3.1, -0.2, top + 0.2, i % 3 === 0 ? M.flagstone : M.gravel);
  }
  for (let i = 0; i < 7; i++) k.box(x + 13, 49, 1.5, 1.5, i * 2, 2, i % 2 ? M.paper : M.oxide);
}

export function reef(k) {
  // 小片露出水的岩脊打断长岸线，深浅块面沿同一走向排列。
  for (const [x, z, length, height, width] of [
    [-161, 50, 15, 7, 7],
    [-150, 56, 11, 5, 6],
    [-141, 60, 8, 4, 5],
    [-132, 65, 6, 3, 3],
    [-127, 69, 4, 2, 2.6],
    [123, 43, 11, 5, 6],
    [134, 50, 9, 4, 5],
    [144, 56, 5, 3, 3],
  ]) {
    const base = shore.heightAt(x, z);
    k.rock(x, base, z, length, height, width, M.strata, x + 350);
    k.rock(x - 1, base + height * 0.28, z, length * 0.85, height * 0.64, width * 0.9, M.cliff, x + 351);
    if (base < 2) k.ribbon([x + 1, 0.35, z + width], [x + 8, 0.35, z + width - 6], 1, M.foam);
  }
}
