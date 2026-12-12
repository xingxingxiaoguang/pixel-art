import { M } from '../theme/palette.js';
import { TAU, elliptical, pipe, range, sample, stroke, mount } from './forms.js';
import { membrane, valveTree, stainedPier, backwashTower, handwheel, pressureDial, sightGauge } from './pressureworks.js';

export function piles(k,x0,x1,z0,z1,y) {
  for(const x of [x0,x1]) for(const z of [z0,z1]) {
    k.cyl(x,z,1.25,-1,y+1,6,M.darkwood);
    k.cyl(x,z,1.45,1.2,2,6,M.oldStone);
  }
}
export function pontoon(k,x,z,w,d,y=8){
  piles(k,x+2,x+w-2,z+2,z+d-2,y);
  k.box(x,z,w,d,y-2,2,M.darkwood);
  const waterline=6.55;
  for(const [at,len] of [[.04,.24],[.36,.15],[.70,.22]]){
    const yy=Math.min(waterline,y-.65);
    k.box(x+w*at,z+d-.9,w*len,1.1,yy-1.5,1.55,M.algae);
    k.box(x+w*at,z+d-.83,w*len*.78,1.12,yy-.05,.8,M.tideline);
  }
  const n=Math.ceil(w/3.5);
  for(let i=0;i<n;i++) k.box(x+i*w/n,z,w/n-.35,d,y,.9,i%4===0?M.woodGold:M.wood);
}

export function cowl(k,x=0,z=0,y=0,s=1) {
  const p=(dx,dy,dz)=>[x+dx*s,y+dy*s,z+dz*s];
  const neck=[p(0,0,0),p(0,5,0),p(0,10,0),p(1,14,0),p(4,17,0),p(7.6,18,0)];
  pipe(k,neck,[3.2,2.8,2.6,2.9,4.1,5.4].map(v=>v*s),M.earthen,10);
  const rim=sample(12,t=>p(8,18+4.8*Math.cos(t*TAU),5.2*Math.sin(t*TAU)));
  const origin=p(7.8,18,0);
  for(let j=1;j<rim.length;j++)k.m(M.night).tri(rim[j-1],rim[j],origin,p(6,18,0));
  stroke(k,rim,1.6*s,M.slip);
  for(let i=0;i<2;i++)k.cyl(x,z,3.1*s,y+(1+i*3)*s,.9*s,9,M.glaze);
}

export function lung(k) {
  pontoon(k,-33,-22,73,46,10);
  for(const x of [-28,-2,29])for(const z of [-16,17])stainedPier(k,x,z,11.3);
  k.box(-31,-20,63,39,9.7,3.3,M.iron);
  k.box(-30,17.8,61,2,12.8,1.6,M.rust);
  const section=(x,a,offset=0)=>{
    const radius=17+1.8*Math.cos(x/21),height=27+3.8*Math.cos(x/18);
    return [x,14+(height+offset)*Math.sin(a),(radius+offset)*Math.cos(a)];
  };
  // Broad inward-facing break. Back shell, interior oxide and snapped edge have different surfaces.
  const cuts=[[-30,0],[-23,.47],[-17,1.96],[-8,2.28],[0,2.42],[8,2.53],[15,2.38],[23,1.26],[30,.88]];
  const metals=[M.rust,M.earthen,M.patina,M.rust,M.iron,M.flame,M.rust,M.glaze];
  for(let i=1;i<cuts.length;i++){
    const [x,a]=cuts[i-1],[xx,b]=cuts[i];
    const steps=10;
    for(let j=0;j<steps;j++){
      const at=(cut,t)=>cut+(Math.PI-cut)*t/steps;
      const a0=at(a,j),a1=at(a,j+1),b0=at(b,j),b1=at(b,j+1);
      const outer=[section(x,a0,.8),section(xx,b0,.8),section(xx,b1,.8),section(x,a1,.8)];
      k.m(metals[i-1]).quad(...outer,[x,14,0]);
      const inner=[section(x,a0,-.5),section(xx,b0,-.5),section(xx,b1,-.5),section(x,a1,-.5)];
      k.m(j<3?M.rust:M.iron).quad(...inner,[x,76,-49]);
    }
    const front=[section(x,a,.8),section(xx,b,.8),section(xx,b,-.5),section(x,a,-.5)];
    k.m(i%3?M.slip:M.bolt).quad(...front,[x,13,-60]);
    if(i===1||i===6||i===8) {
      const rib=sample(14,t=>section(xx,b+(Math.PI-b)*t,1.2));
      pipe(k,rib,1.4,i===6?M.bolt:M.rust,7);
    }
  }
  // Sheared fasteners and two clamp plates silhouette the fracture without random speckles.
  for(const [x,a] of [[-20,1.02],[2,1.93],[21,1.4]]){
    const p=section(x,a,1.3);
    pipe(k,[p,[p[0]+1,p[1]+5,p[2]+1],[p[0]+4,p[1]+5.8,p[2]+2]],1.2,M.iron);
  }
  k.box(-24,-12,46,23,13,5,M.iron);
  // The shadowed maintenance well is taller than the fixed rail and backs the freestanding inserts.
  k.box(-19,-10,43,3.7,16,22,M.iron);
  mount(k,membrane,-1,17,4);
  pipe(k,[[1.3,24.5,14.2],[2.9,23.1,15.9],[5,23,17],[13,23,17],[16.5,24,16],[19,24.1,15]],1.35,M.patina);
  k.cylX(8,9.15,23,17,1.8,7,M.bolt);
  sightGauge(k,19,15,15);
  mount(k,valveTree,-3,14,17.5);
  // A torn cheek-plate hangs from one surviving bracket, beside the exposed cartridges.
  const torn=[[-30,41,7],[-22,44,6],[-17,37,13],[-17.5,32,15.5],[-20,33.5,15.3],[-21,26.5,17],[-24.5,29,16.7],[-27,22,18],[-30,23,18]];
  for(let j=1;j<torn.length-1;j++)k.m(M.patina).tri(torn[0],torn[j],torn[j+1],[-24,14,2]);
  stroke(k,torn.slice(3),1.35,M.rust);
  stroke(k,[[-29,38,9.3],[-24,40,8.6],[-21,37,11]],1.5,M.bolt);
  k.box(-20.6,16.8,4,2.3,14,6.8,M.iron);
  mount(k,kk=>pressureDial(kk,0,0,0,3.4),-18.2,21,19.1);
  // Pump spindle, flanged coupling and field bypass remain visible at the ruptured end.
  k.cylX(19,31,25,1,6.1,12,M.glaze);
  for(const x of [23,29.6])k.cylX(x,x+1.4,25,1,7.3,12,M.bolt);
  k.cylX(31,34.5,25,1,3.6,10,M.rust);
  pipe(k,[[33,25,1],[36,24,3],[37,19,7],[36,15,12],[30,15,17],[19,15.7,18],[11,18,18]],2.35,M.glaze);
  for(const x of [19,26])k.cylX(x,x+1.45,15.2,17.7,2.75,8,M.bolt);
  // The broken ring at this end leaves the feed spindle and outlet elbow accessible.
  const flange=(a,r)=>[30.8,24+Math.sin(a)*r,1+Math.cos(a)*r];
  for(let i=0;i<13;i++){
    if(i===5||i===6||i===7||i===8)continue;
    const a=i*TAU/13,b=(i+1)*TAU/13;
    k.m(i%4?M.rust:M.earthen).quad(flange(a,9.4),flange(b,9.4),flange(b,12.7),flange(a,12.7),[29,24,1]);
    const p=flange((a+b)/2,11.1);
    k.cylX(30.9,31.8,p[1],p[2],1.05,6,M.bolt);
  }
  mount(k,backwashTower,-24,19,-12);
  cowl(k,15,-11,32,.79);
  k.ladder(30,19,1.4,16,4,M.rust,{rung:M.bolt,step:3});
  k.railing([[-29,22,10.7],[-19,22,10.7]],{m:M.iron,post:M.rust,h:5,rails:[.92],thick:1.1});
}
export function bag(k,x=0,z=0,y=0,s=1) {
  const layers=[[0,2.3],[2.5,5],[7,6.7],[11,6.2],[15,3.6],[16,2.4]];
  elliptical(k,layers.map(([h,r])=>[x,z,y+h*s,r*s,r*.84*s]),12,[M.reed,M.lime,M.lime,M.reed,M.glaze]);
  for(const a of [0,1.1,2.2,3.3,4.4,5.5]){
    const pts=layers.map(([h,r])=>[x+Math.cos(a)*r*s,y+h*s,z+Math.sin(a)*r*.84*s]);
    stroke(k,pts,.85*s,M.wood);
  }
  k.cyl(x,z,1.8*s,y+16*s,2*s,7,M.glaze);
}
export function manifold(k) {
  pontoon(k,-11,-8,22,18,6);
  k.cylX(-11,11,8.4,5,1.5,7,M.glaze);
  for(const [x,z,s] of [[-5,-2,1.05],[5,0,.84]]) {
    bag(k,x,z,7,s);
    pipe(k,[[x,8,z],[x,8.6,4.6],[x,8.4,6]],1.2,M.glaze);
  }
  k.box(-3.2,6,6.5,2.4,7,4.7,M.clayDark);
  k.box(-1.7,8,3.7,1,8.9,1.7,M.lime);
  for(const x of [-9,9])k.cylX(x-.6,x+.6,8.4,5,2.2,7,M.bolt);
  pipe(k,[[-5,25,-2],[-5,27,-2],[-3,29,-.5],[3,29,.2],[5,26,1],[5,23.2,1]],1.0,M.iron);
  pressureDial(k,0,14,7,3.2);
}
export function cistern(k){
  pontoon(k,-13,-10.5,29,24,7.5);
  elliptical(k,[[0,0,8.5,10.8,9.9],[0,0,12,12,11],[0,0,20,11.5,10.2],[0,0,23,8.3,7.4]],12,[M.glaze,M.glaze,M.leafShade],{cap:M.night});
  for(const y of [11,17,21]) {
    const rad=y===21?10.8:12;
    const pts=sample(12,t=>[Math.cos(t*TAU)*rad,y,Math.sin(t*TAU)*rad*.91]);
    stroke(k,pts,1.1,M.metal);
  }
  pipe(k,[[8,15,3],[13.8,15,4],[16,12,4],[16,9,4]],1.3,M.patina);
  k.flat(15.8,3,2.5,2,8.3,M.pureWater);
  handwheel(k,11,17,8.4,2.4);
  const sail=[[-14,28,-8],[13,27,-8],[13,23,10],[-14,24,10]];
  for(const a of sail) k.cyl(a[0],a[2],.9,8,a[1]-8,6,M.darkwood);
  for(let i=0;i<7;i++){
    const x=-15+i*4.2,nx=x+4.2, y=28-(x+15)*.036;
    k.m(i%3===0?M.lime:M.reed).quad([x,y,-10],[nx,y-.15,-10],[nx,y-3,0],[x,y-2.9,0],[x,y-4,0]);
    k.quad([x,y-2.9,0],[nx,y-3,0],[nx,y-4.2,12],[x,y-4,12],[x,y-5,8]);
    k.m(i%3===0?M.lime:M.reed).quad([x,y-4,12],[nx,y-4.2,12],[nx,y-6.2,12.3],[x+1,y-6.7,12.3],[x,y-6,10]);
  }
  pipe(k,[[9,13,3],[14,13,4],[17,12,4],[17,8.4,4]],1.6,M.flame);
}
export function filter(k) {
  // One float, two different beds. The shell-settling compartment feeds a planted reed cell.
  const hull=[[-14,-5],[-11,-7],[11,-7],[14,-5],[14,5],[11,7],[-11,7],[-14,5]];
  const ring=(w,y)=>hull.map(([x,z])=>[x*w,y,z*w]);
  const base=ring(.91,.3), top=ring(1,4.1), inner=ring(.86,4.1);
  for(let i=0;i<hull.length;i++){
    const n=(i+1)%hull.length;
    k.m(M.clayDark).quad(base[i],base[n],top[n],top[i],[0,2,0]);
    k.m(M.woodGold).quad(top[i],top[n],inner[n],inner[i],[0,2,0]);
  }
  k.flat(-11.5,-5.1,23,10.2,3.75,M.glaze);
  k.flat(-10.7,-4.2,9.7,8.4,3.93,M.mud);
  for(const x of [-9,-6.3,-3.5]){
    k.box(x,-3.8,1.4,7.6,4,1.2,M.reed);
  }
  k.box(0,-6.5,1.3,13,3.8,1.65,M.earthen);
  k.flat(1.5,-4.8,9.2,9.6,3.95,M.leafShade);
  for(const [x,z,h] of [[3,-3,3.3],[5,1,5.7],[7,-2,4.5],[9,1,3.9],[4,3,3.2]]){
    k.m(M.leafSun).tri([x-1,4,z],[x+1,4,z+1],[x+1.8,4+h,z+.6],[x,4,z-1]);
    k.m(M.reed).tri([x,4,z],[x+1,4,z],[x-.8,4+h*.9,z-.5],[x,4,z-1]);
  }
  pipe(k,[[-13,2.8,-2],[-16,3,-2],[-17,4.9,-2]],1.5,M.glaze);
  pipe(k,[[11,3.7,3],[16,3.6,3],[18,2,3]],1.35,M.glaze);
}
