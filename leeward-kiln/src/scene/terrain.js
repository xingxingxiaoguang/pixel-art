import { fbm } from '../core/ground.js';
import { mulberry32 } from '../core/kit.js';
import { denoise, dustPatch, speckle } from '../../tools/groundkit.mjs';
import { M } from '../theme/palette.js';

// 横距 s 与进深 d 都在地面上，高程 h 沿 +Y。用于场内岩体和道具的共同落点。
export const basinPoint = (s, d, h) => [d+s/2, h, d-s/2];

export function paintGround(gp) {
  const rnd = mulberry32(418);
  gp.d.fill(M.sand);
  // 风沿屏幕向右刮，脊线的长轴与风向相同。
  for (let z = gp.z0; z < gp.z0 + gp.n; z++) {
    for (let x = gp.x0; x < gp.x0 + gp.n; x++) {
      const u = x-z, v = (x+z)/2;
      const warp = 11 * Math.sin(u / 84 + Math.sin(v / 37)) + 7 * Math.sin(u / 49 - v / 32);
      const grain = fbm(u/77, (v+warp)/10, 81);
      const bulk = fbm((u+v)/122, v/45, 28);
      let m = grain < .34 ? M.silt : grain > .65 ? M.crust : M.sand;
      if (bulk > .55 && grain > .52) m = M.drift;
      if (bulk < .38 && grain < .55) m = M.clay;
      if (x > -120 && x < 147 && z > -64 && z < 56 && grain < .58) m = M.gravel;
      gp.set(x,z,m);
    }
  }
  // 料场旧混凝土板有错缝，外缘被风积沙吃掉。
  for (let z = -48; z < 58; z++) for (let x = -123; x < 129; x++) {
    const edge = Math.min(x+123,129-x,z+48,58-z);
    const loss = fbm(x/17,z/12,71);
    if (edge < loss*17 || loss > .72) continue;
    const joint = (z+49)%20 === 0 || (x+132+(Math.floor((z+48)/20)%2)*11)%32 === 0;
    gp.set(x,z,joint ? M.gravel : loss < .32 ? M.slab : M.paving);
  }
  for (let i=0; i<66; i++) {
    dustPatch(gp,{x:Math.round(rnd()*440-220), z:Math.round(rnd()*380-166),rx:9+Math.round(rnd()*16),rz:5,fbm,rnd,seed:i,pick:()=>M.silt});
  }
  speckle(gp,{count:190,x0:-185,z0:-80,x1:180,z1:170,rnd,pick:()=>M.gravel});
  denoise(gp,2);
}
