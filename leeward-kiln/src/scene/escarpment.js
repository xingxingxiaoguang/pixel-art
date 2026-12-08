import { drawHeightField, drawRockLedge } from '../core/cliffs.js';
import { Kit, F_NOLINE, mulberry32 } from '../core/kit.js';
import { M } from '../theme/palette.js';
import { basinPoint } from './terrain.js';
import { eastField, westField, eastLedges, ledgeProfile } from './cliff-design.js';

// 本场只在足以容下一条折线的崖面画节理，线宽以成品像素计。
function paintJoint(kit, {index, width, footA, footB, topA, topB}) {
  if (width <= 8 || topA[1]-footA[1] <= 5) return;
  const mix = (p, q, t) => p.map((v, n) => v+(q[n]-v)*t);
  const u = index%2 ? .37 : .68;
  const start = mix(topA, topB, u), endAtFoot = mix(footA, footB, u+.06);
  const bend = mix(start, endAtFoot, .58+(index%3)*.1);
  kit.ribbon(start, bend, .95, M.fault, 1, 1, .35);
  kit.ribbon(bend, mix(bend, footB, .19), .8, M.fault, 1, 1, .35);
}

function surveyLine(k) {
  const marks=[[-187,-82,7.0],[-157,-91,5.5],[-135,-98,4.0],[-119,-103,3.1]];
  for(let i=0;i<marks.length;i++) {
    const [s,d,h]=marks[i], tip=basinPoint(s,d,h);
    k.ribbon(basinPoint(s,d,0),tip,1.35,M.weatheredPole);
    k.ribbon(basinPoint(s-2,d,h-.8),basinPoint(s+2,d,h-.8),1.05,M.weatheredPole);
    if(i) {
      const [u,v,oldH]=marks[i-1];
      k.cable(basinPoint(u,v,oldH-.8),basinPoint(s,d,h-.8),{sag:1,width:.65,material:M.weatheredPole});
    }
  }
}

export function escarpment(world) {
  const stone = new Kit().f(F_NOLINE).m(M.sandstone);
  for (const field of [westField, eastField]) {
    drawHeightField(stone, {...field, toWorld: basinPoint, step: 2, offset: -.14, clipBelow: 0});
  }
  for (const ledge of eastLedges) {
    const [u,v,top] = ledge.at;
    drawRockLedge(stone, {
      ...ledge, heightAt: eastField.heightAt, toWorld: basinPoint, profile: ledgeProfile,
      faceReference: basinPoint(u,v,top-5), decorateWall: paintJoint,
      materials: {wall: M.sandstone, bed: M.rockBed, cap: M.caprock}
    });
  }
  world.addMesh(stone);

  // 坡脚只在几处崩塌扇上留角砾，从崖口向外颗粒逐渐变小。
  const rubble=new Kit().f(F_NOLINE), rnd=mulberry32(786);
  for(const [s,d,spread] of [[176,-47,13],[217,-47,14],[258,-35,11],[145,-74,8]]) {
    for(let i=0;i<10;i++) {
      const u=s+(rnd()-.5)*spread*2, v=d+rnd()*spread;
      const h=eastField.heightAt(u,v), r=(1.5+rnd()*2.1)*(1-.42*i/10);
      const [x,y,z]=basinPoint(u,v,h);
      rubble.rock(x,y+.15,z,r*1.5,r*.78,r*.85,M.brokenRock,61+i);
    }
  }
  surveyLine(rubble);
  world.addMesh(rubble);
}
