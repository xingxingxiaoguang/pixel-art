import * as THREE from 'three';
import { G, V } from '../config.js';
import { tiledBox } from '../core/texture.js';
import { placeModel } from '../core/placement.js';
import { M } from '../theme/palette.js';
import { F_EMIT, F_NOLINE } from '../core/kit.js';

const loft = { x: -50, z: -74, base: 15 };
export const workLamp = [loft.x + 30, loft.base + 17, loft.z + 30];
export const chimneyTop = [loft.x + 8, loft.base + 44, loft.z + 10];

// 屋顶模型以米为单位。长短铁皮都按相同间距铺纹理。
export function pitchedRoof(width, depth, rise, material, period = 4) {
  const group = new THREE.Group();
  const run = depth / 2,
    pitch = Math.atan2(rise, run);
  for (const side of [-1, 1]) {
    const mesh = new THREE.Mesh(tiledBox(width, 0.38, Math.hypot(run, rise), period), material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.set(0, rise / 2, (side * run) / 2);
    mesh.rotation.x = side * pitch;
    group.add(mesh);
  }
  return group;
}

export function beacon(k, x, z, y, s = 1, details = true) {
  // 小尺寸优先保住灯室、挑檐和整圈色带，把细栅合并到一圈暗边。
  const cylinder = (radius, base, height, mat, top = radius, sides = 8) =>
    k.cyl(x, z, radius * s, y + base * s, height * s, sides, mat, top * s);
  if (!details) {
    cylinder(10, 0, 4, M.gravel, 9, 6);
    cylinder(8.2, 4, 17, M.paper, 7, 6);
    cylinder(7, 21, 11, M.paint, 6.4, 6);
    cylinder(6.4, 32, 6, M.paper, 6, 6);
    cylinder(8.6, 38, 3, M.navy, 8.6, 6);
    cylinder(6.4, 41, 7, M.glass, 6.4, 6);
    cylinder(8.5, 48, 5, M.oxide, 1, 6);
    return;
  }
  cylinder(11, 0, 3, M.gravel);
  cylinder(8.2, 3, 16, M.paper, 7.1);
  cylinder(7.1, 19, 9, M.paint, 6.4);
  cylinder(6.4, 28, 10, M.paper, 5.7);
  cylinder(7.7, 38, 2, M.navy);
  cylinder(5, 40, 7, M.glass, 5);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    k.cyl(x + Math.cos(a) * 5 * s, z + Math.sin(a) * 5 * s, 0.55 * s, y + 40 * s, 7 * s, 4, M.navy);
  }
  k.box(x - 1.7 * s, z + 6.4 * s, 3.4 * s, s, y + 13 * s, 5 * s, M.navy);
  cylinder(7.5, 47, 5, M.oxide, 0.7);
  cylinder(0.8, 52, 3, M.navy);
}

export function buildLoft(world, k, materials) {
  const { x, z, base: y } = loft;
  const w = 49,
    d = 27,
    eaves = 24,
    rise = 12;
  k.group(() => {
    k.box(x - 1, z - 1, w + 2, d + 2, y, 3, M.gravel);
    k.box(x, z, w, d, y + 3, eaves - 3, M.plaster);
    k.gable(x, z, w, d, y + eaves, rise, 'x', M.plaster);
    k.wallWithOpenings('z', z + d, x, x + w, y + 3, eaves - 3, M.plaster, [
      {
        kind: 'window',
        at: x + 4,
        w: 11,
        y: 7,
        h: 8,
        glass: M.glass,
        frame: M.navy,
        frameW: 1,
        mullions: true,
      },
      { kind: 'door', at: x + 20, w: 10, y: 0, h: 16, fill: M.navy, frame: M.timber, frameW: 1 },
      { kind: 'window', at: x + 35, w: 9, y: 8, h: 7, glass: M.glass, frame: M.navy, frameW: 1 },
    ]);
    for (const dx of [0, 17, 32, 47]) k.box(x + dx, z + d, 1.6, 0.8, y + 3, eaves - 3, M.timber);
    k.box(x - 1, z + d, w + 2, 1.5, y + eaves - 2, 2, M.beam);
    k.box(x + w, z + 9, 1.1, 9, y + 10, 9, M.navy);
    k.box(x + w + 1, z + 10, 0.5, 7, y + 11, 7, M.glass);
    k.box(x + w + 1.2, z + 13, 0.5, 1, y + 10, 9, M.navy);
    // 山墙的大圆风口在小窗格消失后仍然读得出。
    k.cylX(x + w, x + w + 1.2, y + eaves + 3, z + d / 2, 3.4, 8, M.beam);
    k.stairs(x + 18, z + d, 14, 3, 1, 2, M.gravel, { baseY: y, descending: true });
    const [lx, ly, lz] = workLamp;
    k.box(lx - 1.6, lz - 1.4, 3.2, 2.8, ly + 1.6, 1.1, M.beam);
    k.f(F_EMIT | F_NOLINE).box(lx - 1, lz - 1, 2, 2, ly - 1, 2.6, M.canvas).f(0);
  });
  const unitsPerUnit = 4;
  const roof = pitchedRoof(
    ((w + 5) * G) / unitsPerUnit,
    ((d + 5) * G) / unitsPerUnit,
    ((rise + 2) * V) / unitsPerUnit,
    materials.metal
  );
  world.addModel(placeModel(roof, [x + w / 2, y + eaves - 1, z + d / 2], { unitsPerUnit }), {
    id: 600,
    ramp: M.tile,
  });
  // 烟囱与遮阳棚沿用屋顶的落点和 UV 单位。
  function part(name, at, size, mat, ramp, id, tilt = 0) {
    const mesh = new THREE.Mesh(tiledBox(...size, 3.5), mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.rotation.x = tilt;
    world.addModel(placeModel(mesh, at, { unitsPerUnit }), { id, ramp });
  }
  part('shutter', [x + w + 0.7, y + 14, z + 5.2], [0.2, 2.5, 1.35], materials.wood, M.timber, 604);
  part('chimney', [x + 8, y + eaves + 13, z + 10], [1.2, 3.2, 1.45], materials.stone, M.cliff, 601);
  k.box(x + 5.6, z + 7.5, 5, 5, y + eaves + 18, 1.7, M.beam);
  part('awning', [x + 26, y + 19, z + d + 4], [8, 0.24, 2.9], materials.cloth, M.canvas, 602, 0.2);
  for (const dx of [15, 37]) k.box(x + dx, z + d + 8, 1.25, 1.25, y, 18, M.beam);
}
