import { M } from '../theme/palette.js';
import { poly, ribbon } from './geometry.js';
import { drift } from './glacier.js';

// The hall is built in constructional layers. Only the western third of the original pressure shell survived.
const arch=[[-24,0],[-25,15],[-21,29],[-13,39],[-4,44],[5,44],[15,38],[21,28],[24,16],[24,0]];
function shellPanel(k,x0,x1,z0,y0,z1,y1,mat) {
  k.m(mat).quad([x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1],[(x0+x1)/2,10,0]);
}
function casing(k) {
  const torn=[-26,-24,-18,-23,-19,-27,-25,-35,-30,-30];
  const skin=[M.corrosion,M.patina,M.patina,M.steel,M.oxide,M.orange,M.oxide,M.patina,M.corrosion];
  for(let i=0;i<arch.length-1;i++) {
    const [z0,h0]=arch[i],[z1,h1]=arch[i+1];
    const a=[-57,h0,z0],b=[torn[i],h0,z0],c=[torn[i+1],h1,z1],d=[-57,h1,z1];
    k.m(skin[i]).quad(a,b,c,d,[-40,12,0]);
    // Thick insulation is visible inside each torn lip, especially at the two peeled corners.
    k.m(M.insulation).quad(b,c,[c[0]-1.7,c[1]-.9,c[2]*.97],[b[0]-1.7,b[1]-.9,b[2]*.97],[-46,12,0]);
    for(const x of [-56,-45]) shellPanel(k,x,x+1.7,z0*1.012,h0+.38,z1*1.012,h1+.38,M.corrosion);
    if(i>=2 && i<=6) {
      const lerp=(t,x)=>[x,h0+(h1-h0)*t+.45,(z0+(z1-z0)*t)*1.013];
      poly(k,[lerp(.12,-54),lerp(.08,-48),lerp(.52,-42),lerp(.72,-33),lerp(.87,-48),lerp(.49,-55)],i===5?M.patina:M.wind,[-40,8,0]);
    }
  }
  poly(k,arch.map(([z,y])=>[-57,y,z]),M.metal,[-42,12,0]);
  // Stencilled hatch number on a partly buried removable pressure cover.
  k.wallZ(24,-51,-33,5.5,15.5,M.metal,1,.22);
  for(const [row,bits] of ['1110111','1010001','1010010','1010010','1110010'].entries())
    for(let j=0;j<bits.length;j++) if(bits[j]==='1') {
      const x=-48.8+j*1.7,y=14.8-(row+1)*1.5;
      k.wallZ(24,x,x+1.69,y,y+1.49,M.patina,1,.38);
    }
  // Patches lap over split seams, while the eastern halves of the panels turn inside out.
  shellPanel(k,-44,-37,16.2,37.6,20.2,30.8,M.patina);
  shellPanel(k,-43,-36,20.2,31,21.95,27.5,M.corrosion);
  for(const x of [-43.4,-36.6]) ribbon(k,[x,36,17],[x+.5,29.4,21.7],.8,M.metal);
  const flakes=[
    [[-24,39,-13],[-18,45,-4],[-10,44,-6],[-14,38,-12]],
    [[-27,44,5],[-19,44,-4],[-13,48,-1],[-19,47,5]],
    [[-25,38,15],[-27,44,5],[-20,39,7],[-22,33,17]],
    [[-35,28,21],[-29,33,18],[-21,24,24],[-29,29,23]],
    [[-30,15,24],[-35,27,21],[-27,22,27],[-25,12,30]]
  ];
  for(let i=0;i<flakes.length;i++)
    poly(k,flakes[i],i%2 ? M.patina : M.oxide,[-42,12,0]);
}
function gantryRib(k,x,top,side) {
  // Corroded box sections have depth; broken ends slope instead of meeting a level roof.
  const path=arch.slice(0,side).map(([z,y],i)=>[x+(i>3?(i-3)*top*.045:0),y+top*Math.max(0,1-Math.abs(i-4)/4),z]);
  for(let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i];
    const shifted=(p,dx,dy,dz=0)=>[p[0]+dx,p[1]+dy,p[2]+dz];
    k.m(M.corrosion).quad(a,b,shifted(b,2.2,.5),shifted(a,2.2,.5),[x,12,0]);
    ribbon(k,a,b,2.7,M.metal);
    ribbon(k,shifted(a,1,.45,-.2),shifted(b,1,.45,-.2),1.1,M.patina);
  }
  const last=path.at(-1);
  ribbon(k,last,[last[0]+2,last[1]-3.2,last[2]+2],1.3,M.oxide);
}
function cabinet(k,x,z,h,on,base=2) {
  k.box(x,z,7.8,5.9,base,h,M.metal);
  k.wallZ(z+5.9,x+.7,x+7.1,base+1,base+h-.8,M.black,1,.12);
  k.box(x-.35,z-.3,8.5,6.3,base+h,.9,on?M.patina:M.ice);
  for(let y=base+2;y<base+h-3;y+=4.65) {
    k.wallZ(z+6,x+1.25,x+6.6,y,y+2.65,on?M.metal:M.blue,1,.13);
    k.wallZ(z+6,x+1.7,x+3.9,y+1.3,y+1.95,on?M.steel:M.glacier,1,.25);
    if(on) k.wallZ(z+6,x+5.25,x+6.1,y+1.1,y+2.15,M.lamp,1,.28);
  }
  if(on) k.wallZ(z+6,x+1.1,x+6.7,base+h-3,base+h-1.1,M.lamp,1,.25);
  else {
    k.wallZ(z+6,x+1.3,x+5.9,base+h-3.7,base+h-2.5,M.glacier,1,.22);
    ribbon(k,[x+1,base+h,z+6],[x+1.8,base+h-4.1,z+6.2],1.3,M.glassIce);
  }
}
export function rack(k) {
  cabinet(k,-4,-3,21,true,0);
  k.box(-4.7,-4,9.4,8,0,1.4,M.black);
  k.cable([2,20,-3],[5,2,1],{sag:2.3,width:1.5,material:M.black});
}
export function fallenReel(k,ox=0,oy=0,oz=0) {
  // The flange lies at an angle with a sector torn out, exposing the wound dark tape underneath.
  const p=(r,a,h)=>[ox+r*Math.cos(a),oy+5.9+r*Math.sin(a)*.46+h,oz-r*Math.sin(a)*.91];
  const behind=[ox,oy,oz];
  const band=(r0,r1,start,end,h,mat,n=20)=>{
    for(let i=1;i<=n;i++) {
      const a=start+(end-start)*(i-1)/n,b=start+(end-start)*i/n;
      k.m(mat).quad(p(r0,a,h),p(r1,a,h),p(r1,b,h),p(r0,b,h),behind);
    }
  };
  band(.1,11,0,Math.PI*2,0,M.black,32);
  band(8.2,11.8,.13,Math.PI*1.68,1.2,M.patina,24);
  band(10.5,11.8,.23,Math.PI*.77,1.32,M.glassIce,11);
  for(const a of [.3,1.5,2.7,3.9,5.2]) band(1.8,9.6,a-.12,a+.19,1.4,M.steel,3);
  band(.2,3.1,0,6.28,1.55,M.oxide,14);
  band(.15,1.5,0,6.28,1.8,M.black,12);
  poly(k,[p(8,.47,1.7),p(8.5,1.67,1.7),p(3,2.6,1.7),p(3,1.3,1.7)],M.ice,behind);
  let prev=p(10,5.9,.3);
  for(const relative of [[15,1.8,5],[19,.6,8],[21,.52,5],[18,.45,2],[27,.4,1]]) {const next=[ox+relative[0],oy+relative[1],oz+relative[2]];ribbon(k,prev,next,1.45,M.black);prev=next;}
}
function iceSpear(k,x,z,y,w,h,lean) {
  const a=[x-w,y,z], b=[x+w,y,z], c=[x,y,z+w*.65], tip=[x+lean,y+h,z-1.1];
  k.m(M.glacier).tri(a,b,tip,[x,y+.2,z+.5]);
  k.m(M.glassIce).tri(b,c,tip,[x,y+.2,z+.17]);
  k.m(M.ice).tri(c,a,tip,[x,y+.2,z+.17]);
}
function serviceEnd(k) {
  // The last open computer bay routes a single reel through a sprung drive arm and three capstans.
  k.box(29,-11,20,25,1,3,M.metal);
  k.tbox(32,-6,12,7,3,20,1.2,1,M.oxide);
  k.cylZ(-4,2.8,38,21,9.2,28,M.black);
  k.cylZ(2.8,3.7,38,21,9.9,28,M.patina);
  k.cylZ(3.72,4.4,38,21,2.55,12,M.orange);
  for(let i=0;i<5;i++) {
    const a=i*2*Math.PI/5+.1;
    k.cylZ(3.76,4.02,38+6*Math.cos(a),21+6*Math.sin(a),1.95,12,M.black);
  }
  for(const [x,y,r] of [[25,10,2.5],[32,8,1.7],[44,13,2.15]]) k.cylZ(4.7,7.3,x,y,r,14,M.steel);
  for(const [a,b] of [[[30,18,5],[24,9,7.4]],[[24,9,7.4],[32,6,7.4]],[[32,6,7.4],[46,12,7.4]],[[46,12,7.4],[46,17,4]]]) ribbon(k,a,b,1.3,M.gold);
  for(const [a,b] of [[[47,6,9],[40,14.5,8]],[[40,14.5,8],[32,10.3,7.8]]]) ribbon(k,a,b,2.7,M.metal);
  k.box(42,9,6,5,3,7,M.orange);k.flat(43,10.5,3,2,10,M.lamp);
  k.cyl(50,5,2,2,17,10,M.metal);
  for(const y of [6.5,12]) k.cyl(50,5,2.4,y,1.5,10,M.orange);
}
export function junction(k) {
  k.tbox(-5,-4,10,8,0,2.5,.7,.7,M.metal);
  k.box(-4,-3,8,6,2.4,10,M.oxide);
  k.wallZ(3,-3,3,4,11.2,M.black);
  for(const x of [-2.2,0,2.2]) {k.cylZ(2.9,4.5,x,6,1.05,8,M.steel);k.cylZ(4.4,5,x,6,.6,8,M.black);}
  k.wallZ(3,-2.3,2.4,9.7,10.8,M.lamp,1,.2);
  k.box(-4.7,-3.6,9.4,7.2,12.4,1.5,M.orange);
  k.cyl(-2,0,.8,13.9,2.6,8,M.red);
}
export function ark(k) {
  k.box(-58,-24,84,45,-1.6,3.1,M.corrosion);
  k.box(24,-20,27,37,-1.6,3.1,M.metal);
  k.box(-55,-24,104,43,1.7,1.4,M.metal);
  for(const x of [-42,-20,4,28,47]) k.box(x,-23,2.2,45,3.1,.55,M.steel);
  casing(k); gantryRib(k,-14,-1,8);gantryRib(k,10,-5,6);gantryRib(k,34,-8,5);
  // Back room and lower forward bank are stepped so that both banks are visible from the ground camera.
  // The dead western bay has lost its drawers. Its dark interior groups the remaining lit faces.
  k.box(-28,-17,23,4,3,23,M.black);
  k.box(-28,-13,2.2,11,3,23,M.metal);
  k.box(-27,-13,22,12,25.5,1.8,M.corrosion);
  k.box(-25,-9,15,2,5,3,M.deep);
  ribbon(k,[-23,24,-9],[-25,17,-9],1.5,M.metal);
  k.cable([-23,23,-10],[-17,8,-4],{sag:4,width:1.5,material:M.black});
  for(const [i,x] of [-4.5,5.5,15.5,25.5].entries()) cabinet(k,x,-14,27+(i%3)*1.4,i>0);
  for(const x of [-12,7,17]) cabinet(k,x,4,x===7?14:16,x>0);
  k.box(-4,4,8,6,3,12,M.deep);
  k.wallZ(10,-3,3,4.2,13.5,M.black);k.wallZ(10,-2,2.7,11.9,12.8,M.patina,1,.22);
  // Water-cooled manifold and rubber-insulated signal loom terminate at the surviving end of the racks.
  for(const [z,y,mat] of [[-19,31,M.metal],[-16.5,30,M.oxide]]) {
    k.cylX(-23,34,y,z,1.3,10,mat);
    for(const x of [-16,0,18,32]) k.cylX(x,x+1.5,y,z,1.68,8,M.steel);
  }
  for(const x of [4,15,25]) k.cable([x,29,-13],[x+3,18,4],{sag:6,width:1.65,material:M.black});
  serviceEnd(k);
  // On the intact heel, thaw piping and a bent vent break the original roof outline.
  k.cyl(-48,-4,4.2,39,13,12,M.corrosion);
  k.cyl(-48,-4,4.6,41,2.2,12,M.steel);
  k.cyl(-48,-4,4.6,51,1.7,12,M.metal);
  k.box(-51.5,-7.7,6.8,7.2,52.6,.9,M.black);
  for(const [x,z,h] of [[-55,18,18],[-48,22,12],[-35,21,6],[-51,-14,16],[-27,19,9]]) iceSpear(k,x,z,1,3.8,h,-3);
  for(const [x,z,w,d,h] of [[-53,15,10,7,7],[-46,21,9,6,5],[-36,22,9,4,3],[-52,-15,11,8,6]]) k.rock(x,1,z,w,h,d,M.ice,x+99);
  for(const [x,z] of [[-50,22],[-44,24],[-36,25]]) k.rock(x,1.8,z,6,3.4,4.8,M.snow,x+58);
  // A broken flange projects from the ice at the front with an unwound strip reaching into the service aisle.
  fallenReel(k,-19,1.1,25);
  drift(k,-54,22,40,20,12);
  for(const [x,z] of [[-6,19],[4,18],[12,17]]) k.box(x,z,6,3,1.8,1.1,M.patina);
  k.railing([[25,18,3],[48,18,3]],{h:5,step:11,rails:[1],m:M.patina,post:M.oxide,thick:1.3});
}
