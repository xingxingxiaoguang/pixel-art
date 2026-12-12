import { M } from '../theme/palette.js';
import { mulberry32 } from '../core/kit.js';
import { TAU, elliptical, pipe, sample, stroke, range } from './forms.js';

export function shoal(k,rx=24,rz=16,h=4,seed=2) {
  const off=seed*.72, radius=a=>1+.085*Math.sin(3*a+off)+.055*Math.cos(5*a-off);
  elliptical(k,[[0,0,-1,rx*1.38,rz*1.4],[0,0,.24,rx*1.3,rz*1.3]],19,M.pool,{radius});
  elliptical(k,[[0,0,.3,rx*1.12,rz*1.12],[0,0,h*.34,rx,rz],[0,0,h*.68,rx*.94,rz*.93],[0,0,h,rx*.84,rz*.81]],19,[M.mud,M.salt,M.silt],{radius});
  const rand=mulberry32(seed*17);
  for(let i=0;i<11;i++){
    const a=(i+seed*.19)*TAU/11, r=radius(a);
    const x=Math.cos(a)*rx*r*.9, z=Math.sin(a)*rz*r*.9;
    const edgeY=h*(.65+rand()*.18);
    elliptical(k,[[x,z,edgeY,rx*(.04+rand()*.084),rz*.055],[x,z,edgeY+.45,rx*.065,rz*.036]],6,M.mud);
  }
  for(let i=0;i<4;i++) {
    const x=(rand()-.5)*rx*.85,z=(rand()-.5)*rz*.95;
    elliptical(k,[[x,z,h+.04,rx*.21,rz*.17],[x,z,h+.14,rx*.2,rz*.16]],8,i%2?M.moss:M.mud,{radius});
  }
}

export function cordgrass(k,x=0,z=0,y=0,h=9,seed=4) {
  const rand=mulberry32(seed);
  for(let i=0;i<13;i++){
    const ang=rand()*TAU, rise=h*(.40+.64*rand()), bend=(.22+rand()*.6)*h;
    const px=x+Math.cos(ang)*rand()*h*.5,pz=z+Math.sin(ang)*rand()*h*.5;
    const mid=[px+Math.cos(ang)*bend*.4,y+rise*.64,pz+Math.sin(ang)*bend*.4], tip=[px+Math.cos(ang)*bend,y+rise,pz+Math.sin(ang)*bend];
    const b=[px,y,pz], e=[mid[0]+.9,mid[1],mid[2]-.55];
    k.m(i%4===0?M.reed:(i%3===0?M.leaf:M.leafSun)).quad(b,mid,tip,e,[px-2,y,pz-3]);
    if(i%5===0) stroke(k,[mid,tip],1.4,M.lime);
  }
}

function crown(k,x,y,z,rx,rz,seed,color) {
  const rand=mulberry32(seed);
  const rings=elliptical(k,[[x,z,y-3,rx*.62,rz*.65],[x,z,y,rx,rz],[x-.7,z,y+3.3,rx*.84,rz*.8],[x-1,z-1,y+4.8,rx*.43,rz*.48]],9,[M.leafShade,color,color],{cap:color,radius:a=>1+.15*Math.cos(3*a+seed)});
  // Leaf clusters catch light on a few connected, lens-shaped sprays.
  for(let i=0;i<4;i++) {
    const p=rings[Math.floor(rand()*rings.length)], w=1.7+rand()*2;
    const a=[p[0],p[1]+.25,p[2]],b=[p[0]+w,a[1]+.25,p[2]-.5];
    k.m(i%3?M.leafSun:M.leaf).quad(a,[a[0]+w*.23,a[1]+.4,a[2]-1.4],b,[a[0]+w*.7,a[1],a[2]+.8],[a[0],a[1]-2,a[2]]);
  }
}

export function mangrove(k,scale=1,seed=1) {
  const rand=mulberry32(seed+189), s=scale, pt=(x,y,z)=>[x*s,y*s,z*s];
  for(let i=0;i<9;i++) {
    const a=i*TAU/9+rand()*.3, reach=10+rand()*9, h=9+rand()*7;
    const root=sample(7,t=>pt(2+Math.cos(a)*reach*t,h*(1-t)**.57,Math.sin(a)*reach*t+1.8*Math.sin(t*Math.PI)));
    pipe(k,root,root.map((p,i)=>s*(2-i*.16)),i%3?M.root:M.darkwood,5);
  }
  pipe(k,[pt(2,8,0),pt(1,17,0),pt(-1,24,1),pt(-3,30,-1)],[4*s,3.7*s,2.7*s,1.8*s],M.root,7);
  for(let i=0;i<7;i++) {
    const a=i*TAU/7+.4, span=(i===0?3:9+rand()*5)*s;
    const x=Math.cos(a)*span-2*s,z=Math.sin(a)*span,y=(i===0?36:26+rand()*5)*s;
    pipe(k,[pt(0,18,0),[x*.54,y-7*s,z*.55],[x,y,z]],[2.1*s,1.5*s,.85*s],M.darkwood,5);
    if(i===4||i===5){
      const d=sample(6,t=>[x+1.2*s*Math.sin(t*Math.PI),y-(5.3+2.4*i%4)*s*t,z+2*s*t]);
      stroke(k,d,.95*s,M.leafShade);
    }
    crown(k,x,y,z,(8+rand()*4)*s,(6+rand()*4)*s,seed*10+i,i%3?M.leaf:M.leafSun);
  }
}

export function intake(k) {
  elliptical(k,[[0,0,0,9,9],[0,0,2,8,8],[0,0,6,7,7]],10,[M.mud,M.glaze]);
  for(let i=0;i<7;i++){
    const a=i*TAU/7, x=Math.cos(a)*6.3,z=Math.sin(a)*6.3;
    pipe(k,[[x,2,z],[x*1.25,7,z*1.25],[x*.65,10,z*.65]],[1,1,1],M.reed,5);
  }
  elliptical(k,[[0,0,7,6.7,6.7],[0,0,9,4.5,4.5],[0,0,12,2.4,2.4]],10,[M.earthen,M.glaze]);
  pipe(k,[[0,10,0],[2,14,0],[6,14,0],[10,9,0],[15,8,0]],2.1,M.glaze);
}

export function gauge(k) {
  k.cyl(0,0,2,0,29,7,M.darkwood,1.5);
  for(let i=0;i<6;i++) k.cyl(0,0,1.88,4+i*3,1.25,7,i<4?M.chalk:M.lime);
  k.cyl(0,0,2.4,28,2,7,M.flame,1.7);
  k.ribbon([0,26,0],[8,26,0],1.8,M.darkwood);
  k.m(M.lime).quad([1,26,0],[8,26,0],[7,19.5,0],[1,21,0],[3,22,-1]);
}

export function viaduct(k, broken=false) {
  // Cable ducts and the old flood stripe continue across salvaged rail spans.
  k.tbox(-3,-3,6,6,-1,16,-.8,-.8,M.oldStone);
  k.box(-4.8,-4.8,9.6,9.6,14.5,2.8,M.oldStone);
  k.box(-4,-4,8,8,3,1.6,M.chalk);
  if(broken) {
    k.box(-13,-3.5,18,7.5,17.5,4,M.oldStone);
    stroke(k,[[4,20,2],[11,20.4,2],[15,18.5,1]],1.4,M.darkwood);
    stroke(k,[[4,19,-2],[10,19.8,-2],[15,17,-2]],1.2,M.darkwood);
  } else {
    k.box(-15,-3.5,30,7.5,17.5,4,M.oldStone);
    for(const z of [-2.8,2.4]) k.box(-15,z,30,.85,21.5,1.2,M.root);
  }
}
