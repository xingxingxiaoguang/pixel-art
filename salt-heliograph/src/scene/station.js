import { M } from '../theme/palette.js';
import { ground, prism } from './geometry.js';

function profile(k,x,z,loop,thick,mat){
  const middle=[x+loop.reduce((s,p)=>s+p[0],0)/loop.length,loop.reduce((s,p)=>s+p[1],0)/loop.length,z+thick/2];
  k.m(mat);
  for(let i=0;i<loop.length;i++){
    const a=loop[i],b=loop[(i+1)%loop.length];
    k.quad([x+a[0],a[1],z],[x+b[0],b[1],z],[x+b[0],b[1],z+thick],[x+a[0],a[1],z+thick],middle);
  }
  for(const zz of [z,z+thick]){
    for(let i=1;i<loop.length-1;i++) k.tri([x+loop[0][0],loop[0][1],zz],[x+loop[i][0],loop[i][1],zz],[x+loop[i+1][0],loop[i+1][1],zz],middle);
  }
}

const typeface={0:['111','101','101','101','111'],3:['111','001','011','001','111']};
function mark(k,x,z,y,letter,unit,mat){
  const rows=typeface[letter];
  for(let row=0;row<rows.length;row++) for(let col=0;col<3;col++) if(rows[row][col]==='1')
    k.wallZ(z,x+col*unit,x+(col+1)*unit,y+(4-row)*unit,y+(5-row)*unit,mat,1,.18);
}
export function relayMirror(k,x,z,turn=.9){
  k.cyl(x,z,5,0,1.4,8,M.iron);
  k.tbox(x-3,z-3,6,6,1.4,7.5,1,1,M.bone);
  k.cyl(x,z,2.6,8.9,2,8,M.oxide);
  k.box(x-1.6,z-1.6,3.2,3.2,10.8,4,M.ink);
  // Gang-mounted heliostats use planar silver shutters, with one horizon reflected across all panels.
  const sideOn=turn<0;
  const w=sideOn?9.1:17, h=sideOn?11:8.5;
  const face=(a,b,lift=0)=>{
    const [du,dz]=ground(a+(sideOn?.27:-.18)*b, (sideOn?-.62:.23)*a-.31*b+.55*lift);
    return [x+du,17+b+lift*.2,z+dz];
  };
  const ref=face(0,0,-3);
  const paint=(poly,mat,lift)=>{
    if(poly.length<3) return;
    k.m(mat);
    for(let i=1;i<poly.length-1;i++) k.tri(face(...poly[0],lift),face(...poly[i],lift),face(...poly[i+1],lift),ref);
  };
  const clip=(poly,A,B,C)=>{
    const out=[];
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length],a=A*p[0]+B*p[1]-C,b=A*q[0]+B*q[1]-C;
      if(a<=0) out.push(p);
      if((a<0)!==(b<0)) out.push([p[0]+(q[0]-p[0])*a/(a-b),p[1]+(q[1]-p[1])*a/(a-b)]);
    }
    return out;
  };
  const cut=3;
  const outer=[[-w+cut,-h],[w-cut,-h],[w,-h+cut],[w,h-cut],[w-cut,h],[-w+cut,h],[-w,h-cut],[-w,-h+cut]];
  paint(outer,M.ink,-.4);
  const inner=outer.map(([a,b])=>[a*.90,b*.86]);
  paint(inner,M.skyGlass,.0);
  paint(clip(inner,-.22,1,-1),M.reflection,.10);
  paint(clip(inner,-.22,1,-4),M.glass,.20);
  paint(clip(clip(inner,-.22,1,6.2),.22,-1,-2.6),M.flash,.22);
  for(const ratio of [-.34,.34]) k.ribbon(face(w*ratio,-h*.86,.48),face(w*ratio,h*.86,.48),.9,M.glass);
  k.ribbon(face(-w*.91,-.4,.55),face(w*.91,-.4,.55),.85,M.iron);
  k.ribbon(face(w*.65,-h,.56),face(w*.86,-h+1,.56),1.5,M.oxide);
}
export function relayHall(k,x,z){
  // A shuttered strip window runs under a continuous, cantilevered salt deflector.
  const loop=[[-28,-10],[18,-10],[25,-4],[25,9],[-25,9],[-29,5]].map(([a,b])=>[x+a,z+b]);
  prism(k,loop,2.3,2.3,M.iron);
  k.box(x-25,z-8.5,46,16,2,13,M.bone);
  k.wallWithOpenings('z',z+7.5,x-25,x+21,2,12,M.bone,[
    {at:x-23,w:7,y:0,h:10,kind:'door',fill:M.navy,frame:M.iron,knobMat:M.hiRed},
    {at:x-11,w:19,y:5,h:5,kind:'window',glass:M.navy,frame:M.ink,mullions:true}
  ]);
  k.wallWithOpenings('x',x+21,z-8.5,z+7.5,2,12,M.shell,[
    {at:z-7,w:7,y:2,h:9,kind:'door',fill:M.iron,frame:M.navy}
  ]);
  // The former high-water mark runs below the shutters, then peels up around the entry jamb.
  const waterFace=[x,3,z+6];
  const front=(a,y)=>[x+a,y,z+7.91];
  k.m(M.primer).quad(front(-15,2),front(9,2),front(9,3.8),front(-15,5.4),waterFace);
  k.m(M.halite).quad(front(-15,4.4),front(9,3),front(9,3.8),front(-15,5.4),waterFace);
  k.m(M.primer).tri(front(-25,2.4),front(-22.9,9),front(-23.5,2.4),waterFace);
  for(const [from,to,top,mat] of [[-8.1,-5.4,11.2,M.iron],[-5.2,-2.3,12.3,M.ferric],[-2.1,1,10.6,M.iron],[1.2,4.2,11.6,M.primer],[4.4,7.2,10.4,M.navy]]){
    k.wallX(x+21,z+from,z+to,2.6,top,mat,1,.44);
    k.wallX(x+21,z+from+.25,z+from+.85,3.2,top-.5,M.exposed,1,.51);
  }
  k.wallX(x+21,z-7.7,z+7.1,4.2,4.9,M.shell,1,.59);
  for(let i=-10;i<=6;i+=4) k.box(x+i,z+7.8,.8,.75,7.4,3.6,M.iron);
  // Two surviving shade sheets end at a jagged hole exposing the dark shutter bank.
  k.box(x-27,z-11,51,22,14,1.5,M.exposed);
  profile(k,x,z-12,[[-29,15.8],[-9,15.8],[-7,18],[-24,18.5]],24,M.bone);
  profile(k,x,z-12,[[6,16],[24,16],[28,18],[9,20]],14,M.primer);
  k.box(x-27,z+10,20,2,15.5,1.8,M.oxide);
  k.box(x+10,z+9,14,1.6,15.5,1.8,M.ferric);
  const roofRef=[x,13,z];
  const top=(a,b,y)=>[x+a,y,z+b];
  k.m(M.bone).quad(top(-10,-12,17.9),top(10,-12,19.2),top(5,-2,18.7),top(-9,3,17.9),roofRef);
  k.m(M.iron).tri(top(-9,3,17.9),top(5,-2,18.7),top(-4,5,23.7),roofRef);
  for(const a of [-6,1,8]){
    k.box(x+a,z+1,2.1,10.6,15.5,1.8,M.ferric);
    k.cylZ(z+2,z+11,x+a+2.7,16.3,1,8,M.iron);
  }
  k.box(x-23,z-8,7.7,13,18.5,1.2,M.oxide);
  for(const d of [-6,2]) k.box(x-23,z+d,7.7,1,19.8,.4,M.bone);
  k.box(x+10,z-7,7,5,18.9,2,M.exposed);
  for(const a of [11.3,13.6,15.9])k.box(x+a,z-7.2,.9,5.4,20.8,.9,M.seal);
  k.box(x+10,z+7.75,9,.75,4,8,M.oxide);
  mark(k,x+11,z+8.55,5.1,'0',1.05,M.sign); mark(k,x+15.4,z+8.55,5.1,'3',1.05,M.sign);
  k.stairs(x-24,z+9,9,3,.8,2,M.iron,{descending:true,tread:M.bone});
}
export function cart(k,x,z){
  for(const a of [-4.4,4]) for(const b of [-2.5,2.5]) {
    k.cylZ(z+b-.7,z+b+.7,x+a,2.3,2.1,8,M.ink);
    k.cylZ(z+b-.9,z+b+.9,x+a,2.3,.8,8,M.iron);
  }
  k.box(x-5.5,z-2.8,10.8,5.6,2.4,1.7,M.navy);
  k.box(x-4.5,z-2.3,6.8,4.6,4,3.4,M.oxide);
  k.box(x-4.7,z-2.4,7.2,4.8,7.3,.9,M.bone);
  k.ribbon([x+4,3.6,z+2],[x+7.2,7.5,z+2],1.1,M.ink);
  k.ribbon([x+7.2,7.5,z-1.8],[x+7.2,7.5,z+2],1.1,M.ink);
}
export function mast(k,x,z){
  k.tbox(x-2.5,z-2,5,4,0,2.5,.7,.6,M.bone);
  k.cyl(x,z,.9,2.4,21,6,M.iron);
  k.cyl(x,z,.95,13,4,6,M.oxide);
  const a=[x,22,z];
  k.m(M.hiRed).quad(a,[x-5,23,z+2],[x-8,22.7,z+3],[x,18.6,z],[x,20,z-2]);
  k.ribbon([x,23.4,z],[x-2,23.4,z+1],1.1,M.bone);
  for(const dz of [-4,4]) k.ribbon([x,12,z],[x+3,0,z+dz],.8,M.iron);
}
export function operator(k,x,z){
  for(const [a,b] of [[-1.1,-.3],[.6,.6]]){
    k.box(x+a,z+b,1.35,1.15,0,3.7,M.navy);
    k.box(x+a,z+b+.2,1.4,1.7,0,.9,M.ink);
  }
  k.tbox(x-1.7,z-1.15,3.6,2.65,3.3,4,.3,.1,M.oxide);
  k.box(x-1,z-.65,2.4,2.1,7.2,2,M.sand);
  k.box(x-.9,z+.92,2.5,.5,7.8,.8,M.ink);
  k.box(x-1.6,z-1,3.6,3.1,9,1.05,M.bone);
  k.box(x-1.0,z-.75,2.5,2.1,10,.7,M.bone);
  k.box(x-1.6,z-.7,1.1,1.9,4.7,2.5,M.iron);
  k.ribbon([x+1.6,6.5,z+.4],[x+3,5.8,z+1.7],1.4,M.oxide);
}
export function spur(k,x,z,length=16,base=0){
  k.box(x-3.5,z,7,length,base+.5,1,M.iron);
  for(let d=1;d<length;d+=3.1) k.box(x-3.5,z+d,7,2.6,base+1.5,.5,M.bone);
  for(const sx of [-2.7,2.7]) k.box(x+sx-.55,z,.85,length,base+1.8,.8,M.navy);
}
export function bridge(k,x,z){
  const start=z-18, len=36;
  for(const s of [-4,4]) k.box(x+s-1,start,2,len,-.3,2.2,M.oxide);
  for(let d=0;d<len;d+=2.8) k.box(x-4.7,start+d,9.4,2.5,1.8,.75,M.bone);
  for(const s of [-4,4]){
    const sx=x+s;
    k.railing([[sx,start,2.5],[sx,start+len,2.5]],{step:9,h:4.8,rails:[1],post:M.oxide,m:M.ink,thick:1});
    for(const zz of [start+4,start+len-4]) k.box(sx-.8,zz-.8,1.6,1.6,-4,6,M.navy);
  }
}
export function battery(k,x,z) {
  k.box(x-3.1,z-2.5,6.2,5,0,7.3,M.iron);
  k.box(x-3.3,z-2.65,6.6,5.3,7.3,1.2,M.bone);
  k.box(x-.7,z+2.5,2.7,.6,3.7,2.3,M.oxide);
  for(let j=0;j<3;j++) k.wallX(x+3.1,z-1.5,z+1.5,2.3+j*1.3,2.9+j*1.3,M.ink);
}

// A stranded keel records the waterline: only its port plating and five bent frames remain.
export function wreck(k,x,z){
  const place=(u,v,y)=>{const [a,b]=ground(u*1.31,v*.88+.09*u);return [x+a,y*1.8,z+b];};
  const shape=[[-26,0,.4],[-19,3.7,4.2],[-10,5.7,5.3],[2,6.5,5.8],[12,5.2,6.5],[21,2.9,10.5],[25,0,13]];
  for(let i=1;i<shape.length;i++){
    const [a,w,h]=shape[i-1],[b,q,r]=shape[i];
    const inside=place((a+b)/2,0,2.4);
    k.m(i<3?M.primer:M.exposed).quad(place(a,0,.15),place(b,0,.15),place(b,q,r),place(a,w,h),inside);
    k.m(i<3?M.bone:M.oxide).quad(place(a,w*.61,h*.6+.4),place(b,q*.61,r*.6+.4),place(b,q*.82,r*.82+.4),place(a,w*.82,h*.82+.4),inside);
    k.ribbon(place(a,w,h+.25),place(b,q,r+.25),1.1,M.bone);
    if(i<shape.length-1) {
      k.ribbon(place(b,-q,r*.8),place(b,-q*.52,1.3),1.8,M.fossil);
      k.ribbon(place(b,-q*.52,1.3),place(b,q*.3,.9),1.7,M.iron);
      k.ribbon(place(b,q*.3,.9),place(b,q,r),1.4,M.navy);
    }
  }
  k.ribbon(place(-25,0,.9),place(25,0,1),1.2,M.fossil);
  k.ribbon(place(14,0,1),place(21,-3,14),1.5,M.iron);
}

// An open-sided repair bay: the roof's two northlights leave the mirror bench in diffuse light.
export function opticalShop(k,x,z){
  k.box(x-20,z-11,40,23,-.2,1.6,M.bone);
  k.box(x-18,z-10,36,4,1.4,12,M.shell);
  k.box(x-18,z-10,4,19,1.4,12,M.bone);
  for(const a of [-17,0,16]) {
    k.box(x+a,z+6,1.5,2.3,1.4,13,M.navy);
    k.box(x+a-.3,z+5.8,2.1,2.7,1.4,2.9,M.oxide);
  }
  profile(k,x,z-12,[[-21,14],[0,14],[0,21],[-4,21],[-21,16]],24,M.bone);
  k.wallX(x,z-11,z+10,16,20,M.glass);
  k.box(x-21,z+11,20.5,1,14.5,1.6,M.oxide);
  // Only the back quarter of the eastern sawtooth is still clad.
  profile(k,x,z-12,[[0,14],[21,14],[21,21],[17,21],[0,16]],7,M.primer);
  for(const d of [-4,4,11]){
    k.ribbon([x,15,z+d],[x+20,21,z+d],2.4,M.exposed);
    k.ribbon([x+20,21,z+d],[x+20,14,z+d],2.2,M.ferric);
    k.ribbon([x+20,14,z+d],[x+1,15,z+d],1.5,M.iron);
  }
  k.ribbon([x+20,21,z-6],[x+20,21,z+11],1.8,M.ferric);
  k.m(M.bone).quad([x+3,16.4,z-3],[x+14,19.7,z-3],[x+10,18.9,z+4],[x+4,15.1,z+2],[x,10,z]);
  k.m(M.primer).tri([x+4,15.1,z+2],[x+10,18.9,z+4],[x+9,11.5,z+6],[x,10,z]);
  // A line of reclaimed shutter leaves closes the windy end of the previously open workshop.
  for(const [a,w,h,mat] of [[-18,3.8,12.5,M.primer],[-13.8,3.6,11.4,M.iron],[-9.7,3.7,12.9,M.ferric]]){
    k.box(x+a,z+6,w,1.1,1.5,h,M.exposed);
    k.wallZ(z+7.1,x+a+.35,x+a+w-.2,1.6,h+.8,mat);
    k.wallZ(z+7.1,x+a+.45,x+a+w-.4,3.9,4.8,M.halite,1,.2);
  }
  k.wallZ(z-6,x-13,x+14,3.5,11.6,M.navy);
  k.wallZ(z-5.8,x-12,x+12,8.6,9.4,M.iron);
  for(const xx of [-10,-6,-2,5,9]) k.box(x+xx,z-5.5,1.4,.8,6.7,1.9,M.bone);
  k.box(x-12,z-4.8,23,4,5.6,1.1,M.iron);
  for(const a of [-11,8]) k.box(x+a,z-4,1.3,3.4,1.4,4.3,M.navy);
  k.cylZ(z-4.6,z-1.5,x+4,7.7,1.5,8,M.oxide);
  k.box(x-13,z-5.9,13,1.2,8.2,3,M.navy);
  for(const a of [-10,-8,-5]) k.box(x+a,z-4.5,.9,.7,8.3,2.4,M.bone);
}

// Independent portable A-frames support the hoist beam. A single intact replacement mirror hangs below it.
export function hoist(k,x,z){
  for(const a of [-11,11]){
    for(const b of [-5.5,5.5]) {
      k.box(x+a-1.4,z+b-1.4,2.8,2.8,0,1.1,M.navy);
      k.ribbon([x+a,1,z+b],[x+a,17,z],2.1,M.oxide);
    }
    k.ribbon([x+a,5.5,z-3.7],[x+a,5.5,z+3.7],1.1,M.iron);
  }
  k.box(x-13,z-1.3,26,2.6,16.5,2.4,M.oxide);
  k.box(x+1,z-1.8,4.5,3.6,16,3.2,M.ink);
  k.cylZ(z-.9,z+.9,x+3,15,1.7,8,M.iron);
  for(const a of [1.7,4.3]) k.ribbon([x+a,15,z+.5],[x+3,10,z+.5],.9,M.ink);
  const aa=[x-3,6.1,z+1.1],bb=[x+7,5,z+.6],cc=[x+6.8,10.4,z+.6],dd=[x-3.3,11.5,z+1.1],ref=[x,7,z-4];
  k.m(M.navy).quad(aa,bb,cc,dd,ref);
  k.m(M.skyGlass).quad([x-2.3,6.8,z+1.3],[x+6.3,5.9,z+.9],[x+6.2,9.8,z+.9],[x-2.5,10.8,z+1.3],ref);
  k.ribbon([x-1,8,z+1.45],[x+5,9,z+1.05],1.3,M.flash);
  k.ribbon([x+3,12.5,z+.5],dd,.85,M.ink);k.ribbon([x+3,12.5,z+.5],cc,.85,M.ink);
}
export function mirrorRack(k,x,z){
  for(const a of [-5,5]) k.box(x+a-1,z-5,2,10.5,0,1.5,M.iron);
  for(let i=0;i<3;i++){
    const zz=z-4+i*3.6;
    const a=[x-5,1.6,zz+2],b=[x+5,1.6,zz+2],c=[x+5,9,zz],d=[x-5,9,zz];
    const ref=[x,4,zz-3];
    k.m(M.navy).quad(a,b,c,d,ref);
    k.m(i===2?M.reflection:M.skyGlass).quad([x-4.3,2.2,zz+2.1],[x+4.3,2.2,zz+2.1],[x+4.3,8.4,zz+.4],[x-4.3,8.4,zz+.4],ref);
    if(i===2){
      k.ribbon([x-1,8.2,zz+.6],[x+1,5.9,zz+1.23],1.15,M.ink);
      k.ribbon([x+1,5.9,zz+1.23],[x-.6,2.5,zz+2.15],1.15,M.ink);
      k.ribbon([x+1,5.9,zz+1.23],[x+4.2,6.2,zz+1.2],.85,M.ink);
    }
  }
}
// Raised sleeping capsules share a tank wall. Curved end profiles and a deployed sunshade mark the dwelling.
export function bunkhouse(k,x,z) {
  for(const xx of [-11,9]) for(const zz of [-4.5,4.5]) k.box(x+xx,z+zz,2.5,2.6,0,3.6,M.navy);
  k.box(x-12.5,z-6,25,13,3.3,1.1,M.ink);
  const c=[[-12.5,4.4],[12.5,4.4],[12.5,11.9],[9.8,14.4],[-9.5,14.4],[-12.5,11.5]];
  profile(k,x,z-6,c,12.8,M.bone);
  k.wallWithOpenings('z',z+6.8,x-12.5,x+12.5,4.4,7.8,M.bone,[
    {at:x-9.5,w:5.6,y:0,h:7.3,kind:'door',fill:M.oxide,frame:M.iron},
    {at:x-.8,w:8.8,y:2.5,h:3.6,kind:'window',glass:M.navy,frame:M.iron,mullions:true}
  ]);
  k.stairs(x-10,z+7,6,3,1.45,1.8,M.iron,{descending:true,tread:M.bone});
  k.shed(x-2,z+6.8,12,4.6,9.9,1.7,1.7,.4,.4,M.oxide);
  for(const xx of [-7,6]) {
    k.box(x+xx,z-6,.9,12.9,14.35,.5,M.iron);
    k.wallZ(z+6.81,x+xx,x+xx+.75,12.2,14.2,M.iron);
  }
  // The old scan-drum flange survives beyond the insulated sleeping cell.
  k.cylX(x+11.8,x+14,9,z,7.2,10,M.exposed);
  k.cylX(x+14,x+15.2,9,z,5.75,10,M.ferric);
  k.cylX(x+15.2,x+15.7,9,z,3.5,10,M.navy);
  k.cylX(x+15.7,x+16.1,9,z,1.6,10,M.seal);
  k.box(x-8,z-6.5,7,12.7,14.4,1,M.primer);
  k.box(x-6.5,z-5.9,4,9.1,15.3,.4,M.bone);
  k.cyl(x+5,z-2,2.4,14.5,1.2,8,M.navy);
}
export function storage(k,x,z){
  k.box(x-11,z-5,22,11,0,.95,M.iron);
  for(const xx of [-6.5,0,6.5]) {
    k.cyl(x+xx,z,3.1,.9,9.7,10,M.navy);
    for(const h of [2.2,7.4])k.cyl(x+xx,z,3.22,h,1.05,10,M.bone);
    k.cyl(x+xx,z,3.18,10.4,1.3,10,M.bone,2.55);
    k.cyl(x+xx,z,1.1,11.7,1.7,8,M.oxide);
  }
  k.box(x-7,z-2,14.3,1.4,11.9,1.1,M.iron);
  battery(k,x+13.5,z+1);
}
