import plate from './art/basin.png';
import { M } from '../theme/palette.js';
import { pixelPlane } from '../core/pixel-plane.js';
import { groundPoint } from '../core/framing.js';

export async function addBasin(world) {
  const ridge = await pixelPlane(plate, groundPoint(0,-221), {
    anchor:[288,-62], size:[576,146], name:'远景 · 撞击盆地'
  });
  world.addModel(ridge,{id:60000,ramp:M.farrock});
}
