import * as THREE from 'three';
import { G, V } from '../config.js';
import { planarUV } from '../core/texture.js';
import { M } from '../theme/palette.js';

// 两块石板各有自己的原点，摆好后统一投 UV，使灰缝穿过拼接位置。
export function paving(world, stone, x, z, y, width = 32, depth = 9) {
  const joint = Math.round(width * 0.4);
  const widths = [joint, width - joint];
  let left = x;
  for (const w of widths) {
    const plane = new THREE.PlaneGeometry(w * G, depth * G).rotateX(-Math.PI / 2);
    const slab = new THREE.Mesh(plane, stone);
    slab.position.set((left + w / 2) * G, y * V, (z + depth / 2) * G);
    slab.receiveShadow = true;
    slab.updateMatrixWorld();
    planarUV(plane, 21, slab.matrixWorld);
    world.addModel(slab, { id: 630, ramp: M.gravel, flags: 2 });
    left += w;
  }
}

export function shoreFurniture(k, quayZ) {
  // 两个浮标提示泊位的位置，各自周围保留一片清水。
  for (const [x, z] of [
    [43, quayZ + 36],
    [-39, quayZ + 42],
  ]) {
    k.cyl(x, z, 1.6, 0.2, 2.5, 6, M.oxide, 2);
    k.cyl(x, z, 2, 2.7, 2.4, 6, M.paper, 1.1);
    k.cyl(x, z, 0.55, 5.1, 2.5, 5, M.paint);
  }
  for (const [x, z] of [
    [6, -13],
    [10, -12],
    [7, -17],
  ]) {
    k.cyl(x, z, 2.3, 15, 4, 8, M.timber);
    k.cyl(x, z, 2.5, 16, 1, 8, M.beam);
    k.cyl(x, z, 2.45, 19, 1, 8, M.sand);
  }
  k.ladder(24, quayZ + 43, 1.5, 8.5, 4, M.timber, { step: 2 });
}

// 晾帆用三片不同弧度的裁片拼接，布腹从外缘就能读出。
export function dryingRack(k, x, z) {
  const y = 15;
  for (const px of [x, x + 20]) k.cyl(px, z, 1, y, 16, 6, M.timber);
  k.ribbon([x, y + 15, z], [x + 20, y + 14, z], 1.2, M.beam);
  const cuts = [
    [1, 13, 8, 0],
    [7, 12, 2, 2],
    [13, 12.5, 3.5, 2],
    [19, 13, 8, 0],
  ];
  for (let i = 1; i < cuts.length; i++) {
    const [ax, at, ab, ad] = cuts[i - 1],
      [bx, bt, bb, bd] = cuts[i];
    k.m(i === 2 ? M.paper : M.canvas).quad(
      [x + ax, y + at, z],
      [x + bx, y + bt, z],
      [x + bx, y + bb, z + bd],
      [x + ax, y + ab, z + ad],
      [x + 10, y + 7, z - 1]
    );
  }
}
