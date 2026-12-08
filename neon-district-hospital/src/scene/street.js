import { M } from '../theme/palette.js';
import { type, cross, NL, E } from './marks.js';

function ambulance(k,x,z) {
  k.tag('street').group(() => {
    k.f(NL).flat(x-1,z-1,43,19,0,M.shadow).f(0);
    for(const wx of [x+7,x+31]) for(const wz of [z+.45,z+14.9]) {
      k.cylZ(wz-1.25,wz+1.3,wx,3.4,3.45,10,M.tire);
      k.cylZ(wz+1.26,wz+1.42,wx,3.4,1.8,6,M.zinc);
    }
    k.box(x,z,41,15,4,3,M.frame)
      .box(x,z,26,15,7,13,M.wardWhite)
      .box(x-1,z-.6,29,16.2,19,1.8,M.wardWhite)
      .shed(x+25,z+.3,15,14.5,6,11.5,5,5,11.5,M.wardWhite);
    k.box(x, z+15, 25.5, .35, 9.5, 2.3, M.roseDark);
    k.f(NL).wallZ(z+15.35,x+1,x+23.7,10.25,11.6,M.rose,1,.1)
      .wallZ(z+15,x+1,x+10.5,13,17.6,M.glassWet)
      .wallZ(z+15,x+17,x+25,13,17.6,M.glass);
    k.f(E).wallZ(z+15,x+2,x+9.6,15.9,16.7,M.glassIce,1,.18);
    cross(k,'z',z+15,x+11.5,12.5,5.2,M.ice);
    k.f(NL).m(M.ink);
    const a=x+27, b=x+37, zz=z+14.88;
    k.quad([a,8.4,zz],[b,8.4,zz],[b,11.6,zz],[a,16.4,zz],[a,10,zz-1]);
    k.quad([x+29,15.19,z+1.6],[x+29,15.19,z+13.3],[x+36.8,11.81,z+13.3],
      [x+36.8,11.81,z+1.6],[x+34,10,z+7.5]);
    k.f(E).wallX(x+40,z+1.25,z+4.75,8.2,9.6,M.ice)
      .wallX(x+40,z+10,z+13.5,8.2,9.6,M.ice);
    k.box(x+19,z+3,4,8,20.8,1.8,M.rose)
      .box(x+19,z+7.4,4,3.6,20.8,1.9,M.cyan)
      .box(x+1,z+13.6,3,1.3,5.9,1.5,M.alert).f(0);
    k.box(x+33,z+15,1.5,2.8,11.7,1,M.zinc);
  });
}
function taxi(k,x,z) {
  k.tag('street').group(()=>{
    k.f(NL).flat(x,z,32,13,0,M.shadow).f(0);
    for(const wx of [x+5,x+24]) k.cylZ(z+11.2,z+13,wx,2.65,2.75,8,M.tire);
    k.tbox(x,z,31,12.5,3,4,.65,.6,M.taxi)
      .tbox(x+6,z+.6,16,11.3,7,5,3,1.55,M.glassWet)
      .box(x+9,z+2.15,10,8.2,12,1.3,M.taxi);
    k.f(E).box(x+12,z+5.3,4,2,13.3,1.4,M.apricot)
      .wallX(x+30.9,z+1.1,z+3.1,5,6.4,M.cream)
      .wallX(x+30.9,z+9,z+11.5,5,6.4,M.cream)
      .wallZ(z+12.5,x+1,x+3.5,4.6,5.7,M.alert).f(0);
  });
}
function lamp(k,x,z,y=25,pink=false) {
  k.tag('street').group(()=>{
    k.box(x-1.2,z-1.2,2.4,2.4,0,2.6,M.plinth).cyl(x,z,.66,1,y,6,M.metal)
      .box(x-1,z-.6,9,1.3,y,1.4,M.metal).box(x+5,z-1,5,2.8,y-1,2,M.plinth);
    k.f(E).box(x+5.6,z-.7,3.7,2.3,y-1.5,.8,pink?M.roseWhite:M.ice).f(0);
  });
}
function bollards(k, x, z, count, step) {
  for(let i=0;i<count;i++) {
    const n = x+i*step;
    k.box(n,z,1.35,1.35,0,5.1,M.frame)
      .f(E).box(n,z,1.35,1.35,3.7,1.05,M.cyanDim).f(0);
  }
}
function planter(k,x,z,wide=19) {
  k.box(x,z,wide,6,0,1.8,M.plinth).box(x-.5,z-.5,wide+1,7,1.8,.8,M.zinc);
  k.f(NL).flat(x+.4,z+.6,wide-.8,4.8,2.6,M.soil);
  for(let i=1;i<wide-1;i+=2) {
    k.tbox(x+i,z+(i%3)*.75+1,2.2,3,2.4,1+(i%5)*.58,.6,.6,i%3?M.plant:M.plantTip);
  }
  k.f(0);
}
function tree(k,x,z,seed) {
  planter(k,x-6,z-3,13);
  k.cyl(x,z,.83,2.2,13,6,M.trunk);
  for(const [i,[dx,dz,y,rx,ry,rz]] of [
    [-2,-1,13,4,3,4],[3,2,14,4,3.6,3.5],[0,-3,16,4.6,4,4],[-4,1,16,3.5,3.6,3.6],
    [1,2,18,4.5,4,4],[0,-1,21,3.5,3.3,3]
  ].entries()) k.rock(x+dx,y,z+dz,rx,ry,rz,i%3?M.plant:M.plantTip,seed+i*7);
}
function person(k,x,z,coat,umbrella,direction=1) {
  k.tag('street').group(()=>{
    k.f(NL).flat(x-1,z-1,5,3,0,M.shadow).f(0);
    k.box(x+.15,z-.3,1.1,1.05,0,3.7,M.ink)
      .box(x+1.95,z+.55,1.1,1.1,0,3.4,M.ink)
      .tbox(x-.15,z-.45,3.35,2.4,3,4,.32,.3,coat)
      .box(x+.82,z+.15,1.7,1.6,7,2.25,M.apricotDim)
      .box(x+.6,z,2.1,1.9,8.45,1.1,M.dark)
      .box(x-.6,z,1.0,1,3.5,2.55,coat);
    if (umbrella !== undefined) {
      k.f(NL).ribbon([x+2,4,z+.5],[x+2,12.2,z+.5],.77,M.zinc)
        .cyl(x+direction,z+.8,4.8,10.3,1.85,8,umbrella,1.2)
        .cyl(x+direction,z+.8,1.2,12.1,.6,8,umbrella,.35).f(0);
    } else {
      k.f(E).wallZ(z+1.96,x+.25,x+2.85,4.6,5.35,M.roseWhite).f(0);
    }
  });
}

export function street(k) {
  k.tag('street').group(()=>{
    for(const x of [-69,-53,1,15,90]) bollards(k,x,62,2,6);
    for(const x of [-76,-58,13,95]) lamp(k,x,64,21);
    lamp(k,105,-10,25);
    lamp(k,165,31,25);
    lamp(k,169,116,23,true);
    lamp(k,-117,126,24,true);
    planter(k,-70,51,16);
    planter(k,-5,53,15);
    tree(k,-58,56,187);
    tree(k,97,31,104);
    tree(k,100,61,119);
    tree(k,-74,137,137);
    tree(k,-105,136,127);
    tree(k,170,134,77);
    // Triage pillar with backlit e-paper panel.
    k.box(8,53,7,3,0,11,M.dark)
      .box(7.5,52.5,8,4,10,1.5,M.metal);
    k.f(E).wallZ(56,9,14,3,9,M.glassGlow);
    type(k,'z',56,10,4,'+',.8,M.ice);
    k.f(0).box(16,44,4,6,0,5,M.plinth).box(17,44,3,6,5,2,M.roseDark);
    // Emergency bay safety rail and a pair of outdoor oxygen cylinders.
    for(const z of [26,32,38,44,50]) k.box(101,z,1.35,1.35,0,6,M.metal);
    k.box(101,26,1.1,25,5.4,1,M.zinc);
    for(const z of [32,35.6]) k.cyl(90,z,1.45,0,5.25,7,M.tealFrame,.99).cyl(90,z,.55,5.2,.8,6,M.zinc);
    // Stretcher: empty under the awning, para crew waiting on either side.
    k.box(34,67,11,4,4,1.35,M.wardWhite).box(37,67,7.6,4,5.35,.65,M.roseDark);
    for(const x of [35,43]) for(const z of [67.4,70.5]) {
      k.box(x,z,.7,.7,1,3.8,M.zinc).cylZ(z,z+.5,x,.8,.8,6,M.tire);
    }
    k.box(-101,47,8,2,0,12,M.signFace).f(E).wallZ(49,-99,-95,4,10,M.lavender).f(0);
    k.box(-93,56,9,4,0,6,M.metal).f(E).wallZ(60,-92,-85,3.4,4.6,M.glassGlow).f(0);
    // Corner transit stop: a narrow roof and backlit arrival board.
    k.box(-102,131,38,9,16,1.6,M.metal).box(-103,130,40,1.7,16.5,1.1,M.zinc)
      .box(-101,132,1.5,1.5,1.2,15,M.plinth).box(-66,132,1.5,1.5,1.2,15,M.plinth)
      .box(-99,132,33,1,10,5,M.glassWet).box(-74,132,7,1.5,6,9,M.signFace);
    k.f(E).box(-99,131.8,32,1,16,1,M.tealRail)
      .wallZ(133.5,-73,-68,10,13.6,M.glassGlow).f(0);
    k.box(-87,125,30,9,0,1.4,M.plinth).box(-85,126,24,1.2,1.4,3,M.frame)
      .box(-85,126,1.4,7,1.4,3,M.frame).f(E)
      .wallZ(127.25,-85,-61,2.8,3.65,M.lavender).f(0);
  });
  ambulance(k,36,74);
  taxi(k,-68,108);
  person(k,31,69,M.wardWhite);
  person(k,47,66,M.roseDark);
  person(k,-22,56,M.dark,M.roseDark,1);
  person(k,-7,57,M.zinc,M.tealFrame,-1);
  person(k,96,90,M.roseDark,M.lavender,1);
  person(k,-70,124,M.dark,M.roseDark,1);
}
