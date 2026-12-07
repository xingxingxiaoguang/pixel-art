// 独立的单位、线宽、色阶、边线和索引地面实验。作品可以只带走其中一个做法。
import { G, V, SCREEN_R, SCREEN_U, CAM_DIR } from '../src/config.js';
import { Kit, F_NOLINE, F_EMIT, mulberry32 } from '../src/core/kit.js';
import { createWorld } from '../src/core/world.js';
import { fbm } from '../src/core/ground.js';
import { palette, M } from '../src/theme/palette.js';
import { denoise, dustPatch, speckle } from '../../tools/groundkit.mjs';

export function nativeBuilding() {
  const world = createWorld({ palette });
  const k = new Kit();
  // 各阶段使用同一组网格尺寸。沿 [x, 0, -x] 排列，三栋房子底部同高。
  for (const [stage, x] of [-34, 0, 34].entries()) {
    const z = -x,
      y = -13;
    k.group(() => {
      k.box(x - 12, z - 8, 24, 16, y, 2, M.gravel);
      k.box(x - 11, z - 7, 22, 14, y + 2, 14, M.plaster);
      if (stage > 0) {
        k.gable(x - 12, z - 8, 24, 16, y + 16, 8, 'x', M.tile, M.oxide, M.plaster);
        k.wallWithOpenings('z', z + 7, x - 11, x + 11, y + 2, 14, M.plaster, [
          { kind: 'door', at: x - 3, w: 6, h: 11, fill: M.navy, frame: M.timber, frameW: 1 },
          { kind: 'window', at: x + 5, w: 4, h: 4, y: 6, glass: M.glass, frame: M.timber },
        ]);
      }
      if (stage === 2) {
        k.stairs(x - 5, z + 7, 10, 2, 1, 2, M.gravel, { baseY: y, descending: true });
        k.box(x - 7, z - 2, 3, 4, y + 21, 9, M.beam);
        k.cyl(x + 12, z + 5, 2, y, 5, 8, M.timber);
        k.ribbon([x - 5, y + 29, z], [x - 5, y + 35, z], 1, M.navy);
      }
    });
  }
  world.addMesh(k, false);
  return world;
}

const screenPoint = (x, y) => [x / 2, y, -x / 2];
export function thinMembers() {
  const world = createWorld({ palette });
  const k = new Kit().f(F_NOLINE | F_EMIT);
  for (const [center, width] of [
    [-43, 0.38],
    [43, 1],
  ]) {
    const a = center - 29 + 0.5,
      b = center + 29 + 0.5;
    for (const x of [a, b]) {
      if (width < 1) k.cyl(x / 2, -x / 2, 0.17, -17, 36, 6, M.navy);
      else k.ribbon(screenPoint(x, -17), screenPoint(x, 19), 1, M.navy);
      k.ribbon(screenPoint(x - 3, 15.5), screenPoint(x + 3, 15.5), 1, M.navy);
      k.box(x / 2 - 2, -x / 2 - 2, 4, 4, -20, 3, M.gravel);
    }
    // 同一跨距与跨中下垂量，仅改变投影宽度。工作船系缆和船场供电线也调用这个原语。
    k.cable(screenPoint(a, 16.5), screenPoint(b, 16.5), { sag: 7, width, material: M.navy });
    k.ribbon(screenPoint(a + 2, -15), screenPoint(b - 2, 5), width, M.timber);
  }
  world.addMesh(k, false);
  return world;
}

export function edgeGroups() {
  const world = createWorld({ palette });
  const k = new Kit();
  for (const [i, x] of [-28, 0, 28].entries()) {
    k.tag(['clay', 'indigo', 'unlined'][i]).group(() => {
      k.f(i === 2 ? F_NOLINE : i === 1 ? F_EMIT : 0).box(x - 9, -x - 6, 18, 12, -9, 14, M.plaster);
      k.gable(x - 10, -x - 7, 20, 14, 5, 6, 'x', M.plaster);
    });
  }
  world.groups = k.groupNames;
  world.addMesh(k, false);
  return world;
}

// 左边的板只换对象 ID。右边用同一 ID 折出屋脊，以同一材质分别观察接缝和折角。
export function edgeTypes() {
  const world = createWorld({ palette });
  const k = new Kit();
  const point = (x, y, depth) =>
    CAM_DIR.map((n, i) => (x * SCREEN_R[i] + y * SCREEN_U[i] + depth * n) / [G, V, G][i]);
  const panel = (left, right, d0, d1) =>
    k
      .m(M.cliff)
      .quad(
        point(left, -11, d0),
        point(right, -11, d1),
        point(right, 11, d1),
        point(left, 11, d0),
        point(left, 0, d0 - 1)
      );
  k.group(() => panel(-56, -32, 0, 0));
  k.group(() => panel(-32, -8, 0, 0));
  k.group(() => {
    panel(8, 32, 0, 12);
    panel(32, 56, 12, 0);
  });
  world.addMesh(k, false);
  return world;
}

export function paintFlat(gp) {
  gp.rect(gp.x0, gp.z0, gp.n, gp.n, M.sand);
  gp.rect(-30, -4, 60, 9, M.cliff);
  gp.rect(-25, -24, 21, 16, M.gravel);
  for (let x = -23; x < -5; x += 6) gp.rect(x, -24, 1, 16, M.sedge);
  for (let z = -23; z < -8; z += 6) gp.rect(-25, z, 21, 1, M.sedge);
  for (let x = 6; x < 24; x += 4) gp.rect(x, 8, 2, 14, M.timber);
  const rnd = mulberry32(23);
  dustPatch(gp, { x: -12, z: 14, rx: 10, rz: 6, fbm, rnd, seed: 7, pick: () => M.canvas });
  speckle(gp, { count: 16, x0: -23, z0: 10, x1: -3, z1: 20, rnd, pick: () => M.sand });
  denoise(gp, 2);
}

export function flatGround() {
  return createWorld({ palette, paintGround: paintFlat });
}
