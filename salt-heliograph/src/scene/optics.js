import { M } from '../theme/palette.js';
import { ground, prism } from './geometry.js';

const atStation=(x,z)=>(u,d,y)=>{
  const [a,b]=ground(u,d);
  return [x+a,y,z+b];
};

// The receiver is laid out in its own tilted optical plane. Missing sectors have no back plate.
function petalReceiver(k,P) {
  const radius=37;
  const face=(u,v,layer=0)=>P(u-v*.12, -.085*u-.15*v+layer*.6, 69+v+.12*u+layer*.14);
  const polar=(r,i,l=0)=>{
    const a=(i+.5)*Math.PI/6;
    return face(r*Math.cos(a),r*Math.sin(a)*.85,l);
  };
  const cut=new Set([2,3,4,5,8]);
  const ref=face(0,0,-10);
  const ray=(a,b,w,m)=>k.ribbon(a,b,w,m);
  for(let i=0;i<12;i++){
    const gap=cut.has(i);
    const outer=i===4?.72:i===5?.83:1;
    ray(polar(4,i,-1.3),polar(radius*outer,i,-1.3),gap?2.1:2.9,M.exposed);
    if(i!==3 && i!==4) ray(polar(radius*outer,i,-1.3),polar(radius*(i===5?.87:1),i+1,-1.3),2.2,M.ink);
    if(i!==4) {
      ray(polar(radius*.56,i,-1.3),polar(radius*.56,i+1,-1.3),1.6,M.iron);
      if(gap) ray(polar(radius*.56,i,-1.3),polar(radius*(i===3?.68:.9),i+1,-1.3),1.2,M.ferric);
    }
    if(gap) continue;
    const rows=[.12,.58,.965];
    const shades=[M.reflection,M.skyGlass,M.flash,M.flash,M.skyGlass,M.glass,M.glass,M.reflection,M.navy,M.glass,M.reflection,M.skyGlass];
    for(let row=0;row<2;row++){
      const start=rows[row]*radius+.4,end=rows[row+1]*radius-.6;
      const points=[polar(start,i,.5),polar(end,i,.5),polar(end,i+1,.5),polar(start,i+1,.5)];
      const center=points.reduce((s,p)=>s.map((v,j)=>v+p[j]/4),[0,0,0]);
      const glass=points.map(p=>p.map((v,j)=>center[j]+(v-center[j])*.955));
      k.m(shades[(i+row)%12]).quad(...glass,ref);
    }
  }
  // Mechanically distinct optical paths: the broad folding mirror and a small turquoise collimator head.
  const lens=face(7,-3,6);
  for(const i of [0,6,10]) ray(polar(radius*.91,i,1),lens,1.35,M.bone);
  k.rock(lens[0],lens[1],lens[2],3.6,3.2,3.2,M.exposed,7);
  const [ox,oy,oz]=lens;
  k.cylX(ox,ox+3.2,oy,oz,2.4,10,M.lensEdge);
  k.cylX(ox+3.2,ox+4,oy,oz,1.5,10,M.lensCore);
  // Delaminated silver ends at a broad brown ground-coat and a strip of white salt bloom.
  k.m(M.primer).quad(polar(radius*.63,6,.85),polar(radius*.93,6,.85),polar(radius*.93,6.4,.85),polar(radius*.68,6.48,.85),ref);
  ray(polar(radius*.91,6.05,.95),polar(radius*.85,6.5,.95),1.6,M.halite);
  ray(polar(radius*.97,3,-1.2),polar(radius*.93,3.63,-1.2),2.1,M.ferric);
}
export function mainTower(k,x,z){
  const P=atStation(x,z);
  const r=(a,b,w,m)=>k.ribbon(P(...a),P(...b),w,m);
  const hull=[[-20,-9],[5,-13],[20,-6],[20,7],[9,15],[-17,10]].map(([a,b])=>[x+a,z+b]);
  prism(k,hull,3,3,M.bone,M.primer);
  // Open tower bay with two load legs, a counterweight drum and a chrome pitch ram.
  for(const s of [-1,1]){
    r([15*s,-1,3],[9*s,-1,52],6.8,M.exposed);
    r([17*s,1,3],[12*s,1,29],3.1,M.primer);
    r([16*s,1.3,5],[14*s,1.3,17],2.3,M.halite);
    r([15*s,-1,6],[-7*s,-1,38],2,M.iron);
  }
  k.cylZ(z-3.2,z+4.6,x,13,6,12,M.ink);
  for(const zz of [-2.6,2.5]) k.cylZ(z+zz,z+zz+1,x,13,6.4,12,M.ferric);
  r([-2,4,12],[4,4,28],5,M.ferric);r([4,4,28],[9,4,43],2.4,M.blade);
  k.box(x-5,z-4,10,10,39,4,M.ink);
  k.cylX(x-7.3,x+9,48,z,6.1,12,M.iron);
  k.cylX(x+8.5,x+10,48,z,5.5,12,M.ferric);
  k.cylX(x+10,x+11.1,48,z,3.1,10,M.exposed);
  k.box(x-6,z-5,11.7,10,51.4,9,M.navy);
  k.cyl(x,z,6.5,58.4,2.3,10,M.bone);
  k.box(x-10,z+5,22,5,40,1.9,M.iron);
  k.railing([[x-10,z+10,42],[x+11,z+10,42],[x+11,z+5,42]],{h:3.4,step:7,rails:[1],thick:1,m:M.ferric});
  k.ladder(x+7,z+6.5,1,42,4,M.iron,{step:4,rung:M.bone});
  // The transmitter's cross-arm remains independent of the vulnerable folding mirror.
  r([7,0,42],[35,0,47],3.3,M.exposed);
  r([7,0,31],[31,0,46],2.4,M.ferric);
  r([15,0,37],[18,0,44],1.3,M.iron);
  r([24,0,42],[26,0,45],1.3,M.iron);
  r([27,0,47],[35,0,50],6.6,M.iron);
  r([33,0,49],[41,0,52],6.6,M.navy);
  r([40,0,52],[41.5,0,52.5],6.8,M.lensEdge);
  r([41.5,0,52.5],[43,0,53],4.7,M.lensCore);
  k.cable(P(30,1.8,44),P(10,2.2,36),{sag:7,width:1.3,material:M.ink});
  petalReceiver(k,P);
}
export function failedMirror(k,x,z,flipped=false){
  const base=atStation(x,z), s=flipped?-1:1;
  const P=(u,d,h)=>base(s*u,d,h);
  k.cyl(x,z,5.2,-.5,2.4,8,M.primer);
  k.ribbon(P(0,0,2),P(5,1,6),4.4,M.exposed);
  k.ribbon(P(5,1,6),P(13,1.4,7.1),3,M.ferric);
  const panel=(u,v)=>P(13+u,v*.76,flipped?5.4+v*.31-u*.18:8.2-v*.51-u*.26);
  const ref=P(13,0,-4);
  const cell=[[-16,-7],[12,-7],[17,-2],[16,5],[9,8],[-13,8],[-17,4]];
  for(let i=0;i<cell.length;i++)k.ribbon(panel(...cell[i]),panel(...cell[(i+1)%cell.length]),1.7,M.exposed);
  const fill=(poly,m)=>{
    const pts=poly.map(([a,b])=>panel(a,b));
    k.m(m);for(let i=1;i<pts.length-1;i++)k.tri(pts[0],pts[i],pts[i+1],ref);
  };
  fill([[-14,-6],[-3,-6],[-5,-1],[-3,3],[-8,6],[-13,6]],M.glass);
  fill([[-3,-6],[6,-6],[3,-1],[7,1],[-1,3],[-4,-1]],M.skyGlass);
  fill([[-1,4],[8,2],[10,6],[-5,7]],M.reflection);
  for(const a of [3,12]) k.ribbon(panel(a,-6.5),panel(a-1,7),1.4,M.ferric);
  k.ribbon(panel(-14,0),panel(17,0),1.1,M.ink);
  k.cable(P(-3,0,2),P(13,2,6),{sag:2.4,width:1.2,material:M.ink});
}
export function bypass(k,x,z) {
  const P=atStation(x,z);
  const r=(a,b,w,m)=>k.ribbon(P(...a),P(...b),w,m);
  for(const a of [-5,5]){
    k.box(x+a*.5-1,z-a*.5-1,2,2,0,1.5,M.bone);
    r([a,0,1],[-1,0,19],2.3,M.ferric);
  }
  r([-6,0,18],[5,0,19],2.2,M.exposed);
  r([-1,0,10],[5,0,0],1.2,M.iron);
  for(const u of [-4,2]){
    r([u,0,18],[u,0,22],2,M.seal);
    r([u-1,0,21.6],[u+1,0,21.6],1.4,M.lensCore);
  }
}
export function calStand(k,x,z) {
  const P=atStation(x,z);
  for(const u of [-4,4])k.ribbon(P(u,0,.4),P(0,0,9),1.9,M.exposed);
  k.ribbon(P(0,-2,0),P(0,0,9),1.8,M.ferric);
  k.ribbon(P(-5,0,11),P(4,0,13),5.7,M.ink);
  k.ribbon(P(4,0,13),P(6,0,13.5),5.9,M.lensEdge);
  k.ribbon(P(6,0,13.5),P(7,0,13.7),4.2,M.lensCore);
  k.ribbon(P(-3,0,11.4),P(-3,0,14),1.2,M.bone);
}
