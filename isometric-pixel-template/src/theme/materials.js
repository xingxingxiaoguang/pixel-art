import * as THREE from 'three';
import pigments from './pigments.json' with { type: 'json' };
import { colorTile } from '../core/texture.js';
import { mulberry32 } from '../core/kit.js';

// 每种材料画在相同的 32 格色块上。木纹拉长、锈色沿缝集中，帆布靠宽褶辨认。
// 这些笔触和颜色只属于本主题。
const recipes = {
  wood(fill, rnd) {
    fill('base', 0, 0, 32, 32);
    for (const y of [0, 10, 21]) fill('joint', 0, y, 32, 1);
    for (let i = 0; i < 13; i++)
      fill(
        i % 3 ? 'raised' : 'shade',
        Math.floor(rnd() * 32),
        Math.floor(rnd() * 32),
        4 + Math.floor(rnd() * 10),
        1
      );
    fill('joint', 11, 14, 6, 2);
    fill('highlight', 13, 15, 3, 1);
  },
  metal(fill) {
    fill('base', 0, 0, 32, 32);
    for (const x of [0, 8, 16, 24]) {
      fill('shade', x, 0, 2, 32);
      fill('raised', x + 2, 0, 1, 32);
    }
    fill('joint', 0, 22, 32, 1);
    fill('joint', 8, 21, 4, 3);
    fill('wear', 9, 24, 2, 4);
    fill('highlight', 18, 20, 2, 1);
  },
  cloth(fill) {
    fill('base', 0, 0, 32, 32);
    for (let y = 0; y < 32; y++) {
      const edge = 6 + Math.floor(2 * Math.sin((y * Math.PI) / 16));
      fill('shade', edge, y, 5, 1);
      fill('raised', edge + 5, y, 3, 1);
    }
    fill('joint', 28, 0, 1, 32);
    for (let y = 0; y < 32; y += 5) fill('highlight', 28, y, 1, 2);
  },
  stone(fill, rnd) {
    fill('base', 0, 0, 32, 32);
    for (const y of [0, 15]) fill('shade', 0, y, 32, 2);
    fill('shade', 8, 0, 2, 15);
    fill('shade', 22, 16, 2, 16);
    for (let i = 0; i < 9; i++) fill('raised', Math.floor(rnd() * 32), Math.floor(rnd() * 32), 4, 2);
    fill('joint', 17, 20, 3, 2);
    fill('joint', 19, 22, 4, 1);
  },
};

export function makeMaterials(paints = pigments) {
  const steps = new THREE.DataTexture(new Uint8Array([65, 140, 220, 255]), 4, 1, THREE.RedFormat);
  steps.minFilter = steps.magFilter = THREE.NearestFilter;
  steps.needsUpdate = true;
  return Object.fromEntries(
    Object.entries(recipes).map(([name, paint]) => {
      const map = colorTile(32, 32, (ctx) => {
        function fill(role, x, y, w, h) {
          ctx.fillStyle = paints[name][role];
          // 画笔越过边界时从对边接续，再让 GPU 生成缩小用的 mip 层。
          for (const dx of [-32, 0, 32]) for (const dy of [-32, 0, 32]) ctx.fillRect(x + dx, y + dy, w, h);
        }
        paint(fill, mulberry32(87));
      });
      return [name, new THREE.MeshToonMaterial({ name, map, gradientMap: steps })];
    })
  );
}
