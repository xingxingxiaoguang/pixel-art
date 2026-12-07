// 开敞木工棚：正面用立柱、斜撑与檩条透出内部的堆料，和旁边封闭的修帆所形成不同剪影。
import * as THREE from 'three';
import { M } from '../theme/palette.js';
import { G, V } from '../config.js';
import { tiledBox } from '../core/texture.js';
import { placeModel } from '../core/placement.js';

export function sparShed(world, k, materials) {
  const x = 13,
    z = -89,
    y = 15,
    width = 47,
    depth = 21;
  k.box(x - 1, z - 1, width + 2, depth + 2, y, 1.6, M.gravel);
  for (const dx of [0, 22, width - 2]) {
    k.box(x + dx, z, 2, 2, y + 1, 18, M.timber);
    k.box(x + dx, z + depth - 2, 2, 2, y + 1, 14, M.timber);
    k.ribbon([x + dx + 1, y + 12, z + depth - 1], [x + dx + 5, y + 15, z + depth - 1], 1.6, M.beam);
  }
  k.box(x, z, width, 1.4, y + 1, 12.5, M.enamel);
  k.box(x - 1, z + depth - 2, width + 2, 2, y + 14, 2.1, M.beam);
  for (const zz of [z + 6, z + 14]) {
    k.box(x + 4, zz - 1, 26, 2, y + 1.6, 2, M.beam);
    for (let j = 0; j < 3; j++) k.cylX(x + 3 + j, x + 35 - j, y + 5 + 2.2 * j, zz, 1.4, 7, M.timber);
  }
  const pitch = Math.atan2(5 * V, depth * G);
  const roof = new THREE.Mesh(
    tiledBox((width + 5) * G, 1.4, ((depth + 4) * G) / Math.cos(pitch), 16),
    materials.wood
  );
  roof.rotation.x = pitch;
  roof.castShadow = roof.receiveShadow = true;
  world.addModel(placeModel(roof, [x + width / 2, y + 17.8, z + depth / 2]), { id: 608, ramp: M.timber });
}

export function cuttingFloor(k) {
  // 摊开的三角帆和卷材都在同一裁剪区。几根宽缝提示布幅方向，留出车辙。
  const a = [10, 15.38, -64],
    b = [39, 15.38, -64],
    c = [10, 15.38, -45];
  const point = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  for (let i = 0; i < 4; i++) {
    const s = point(a, b, i / 4),
      t = point(a, b, (i + 1) / 4);
    const u = point(c, b, (i + 1) / 4),
      v = point(c, b, i / 4);
    k.m(i === 2 ? M.canvas : M.paper).quad(s, t, u, v, [10, 0, -64]);
  }
  for (const dz of [0, 3.5]) k.cylX(6, 17, 16.7, -68 + dz, 1.25, 8, M.canvas);
  for (const p of [a, b, c]) k.box(p[0] - 0.8, p[2] - 1, 1.6, 2, p[1], 0.8, M.beam);
}

export function waterTank(k, x, z) {
  for (const dx of [-5, 5]) for (const dz of [-5, 5]) k.box(x + dx - 1, z + dz - 1, 2, 2, 15, 14, M.beam);
  for (const side of [-5, 5]) {
    k.ribbon([x - 5, 16, z + side], [x + 5, 28, z + side], 1.4, M.timber);
    k.ribbon([x + 5, 16, z + side], [x - 5, 28, z + side], 1.4, M.timber);
  }
  k.cyl(x, z, 8.8, 28.5, 14, 12, M.enamel);
  for (const h of [29, 36, 42]) k.cyl(x, z, 9, h, 1, 12, M.navy);
  k.cyl(x, z, 9.4, 42.6, 4, 12, M.timber, 1.4);
  k.ladder(x - 2, z + 8.6, 15.2, 43, 4.2, M.beam, { step: 3.5, rung: M.timber });
}
