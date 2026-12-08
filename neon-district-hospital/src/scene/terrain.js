import { vnoise, hash2 } from '../core/ground.js';
import { M } from '../theme/palette.js';

const inside = (n, a, b) => n >= a && n < b;
const mod = (n,m) => ((n%m)+m)%m;
export function paintGround(g) {
  // Broad puddles follow the crown and curb rather than using independent bright pixels.
  g.rect(g.x0,g.z0,g.n,g.n,(x,z) => {
    const main = inside(z,66,126), cross = inside(x,110,163), alley = inside(x,-112,-80);
    const road = main || cross || alley || inside(z,-115,-92);
    const wet = vnoise(x/16,z/5,71)*.72+vnoise(x/42,z/27,13)*.28;
    if (road) return wet>.67 ? M.water : wet>.45 ? M.asphaltWet : M.asphalt;
    const plaza = inside(x,-77,108)&&inside(z,40,66);
    const gutter = inside(z,64,66)||inside(z,126,129)||inside(x,108,110)||inside(x,163,165);
    if (gutter) return M.curb;
    if (mod(z,7)===0 || mod(x+Math.floor(z/7)*5,15)===0) return M.seam;
    return plaza ? (wet>.55 ? M.paving : M.sidewalk) : M.sidewalk;
  });
  // Crosswalk, wheelchair access lanes, stop lines and turn markings.
  for(let z=70;z<123;z+=6) g.rect(91,z,14,2,M.stripe);
  for(let x=113;x<161;x+=6) g.rect(x,49,2,12,M.stripe);
  for(let x=114;x<163;x+=6) g.rect(x,131,2,11,M.stripe);
  g.rect(87,71,1,52,M.laneRose).rect(88,71,1,52,M.warmRef);
  g.rect(106,69,1,55,M.stripe).rect(165,69,1,53,M.stripe);
  for(let x=-260;x<250;x+=23) {
    if (inside(x,86,171)) continue;
    g.rect(x,102,11,1,M.laneGold).rect(x,104,11,1,M.laneGold);
    g.rect(x,68,12,1,M.curb).rect(x+5,123,9,1,M.curb);
  }
  for(let z=-230;z<240;z+=23) {
    if (!inside(z,42,141)) g.rect(135,z,1,12,M.laneGold).rect(137,z,1,12,M.laneGold);
  }
  g.rect(24,67,57,1,M.laneRose).rect(24,88,57,1,M.laneRose)
    .rect(24,68,1,20,M.laneRose).rect(81,68,1,20,M.laneRose);
  for (let x=25;x<80;x+=6) g.rect(x,89,3,1,M.roseRef);
  g.rect(-54,49,2,14,M.laneBlue).rect(9,46,2,17,M.laneBlue)
    .rect(-54,63,65,1,M.laneBlue);
  for(let z=52;z<=59;z+=4) g.rect(-30,z,12,1,M.cyanRef);
  for(let i=0;i<5;i++) {
    g.rect(72-i,92+i,2,1,M.mark).rect(72-i,100-i,2,1,M.mark);
    g.rect(178+i,96-i,2,1,M.stripe).rect(178+i,96+i,2,1,M.stripe);
  }
  g.rect(70,96,10,1,M.mark).rect(175,96,10,1,M.stripe);
  // Drain grates and narrow reflective leaks in connected groups.
  for(let x=-140;x<213;x+=31) {
    g.rect(x,66,7,2,M.water);
    for(let j=1;j<7;j+=2) g.set(x+j,66,M.curb);
  }
  for(let x=-148;x<128;x+=6) for(let z=73;z<122;z+=5) {
    const v=hash2(x,z,109), puddle=vnoise(x/13,z/5,71);
    if (v>.6 && puddle>.65 && !inside(x,90,109)) {
      g.rect(x,z,3+Math.floor(v*4),1,z<95&&x>13?M.roseRef:M.cyanRef);
    }
  }
}
