import { mulberry32 } from '../core/kit.js';
import { M } from '../theme/palette.js';
import { type, E, NL } from './marks.js';

function block(k,x,z,w,d,h,seed,distance=0) {
  const rand = mulberry32(seed);
  const wall = [M.cityNear,M.cityMid,M.cityFar][distance];
  const ystep = distance ? 12 : 10;
  const style = seed % 5;
  k.tag('city').group(() => {
    k.box(x,z,w,d,0,h,wall);
    if(style===0) {
      k.tbox(x,z,w,d,h,8,4,5,wall).box(x+4,z+5,w-8,d-10,h+8,1,M.cityCap);
      k.box(x+w*.3,z+8,w*.27,d*.31,h+9,7,wall);
    } else if(style===1) {
      k.box(x-2,z-2,w+4,d+4,h,1,M.cityCap).box(x+4,z+3,w-8,d-5,h+1,5,wall);
      for(let i=x+5;i<x+w-4;i+=11) k.box(i,z+d,1.75,1.3,3,h-2,M.cityCap);
    } else if(style===2) {
      k.box(x-.5,z-.5,w+1,d+1,h,1.5,M.cityCap);
      k.box(x+4,z+4,w-8,d-8,h+1.5,2.5,M.cityCap);
      k.box(x+9,z+5,w-17,d*.44,h+4,11,wall);
    } else {
      k.box(x-1,z-1,w+2,d+2,h,2,M.cityCap);
      if(w>28) k.box(x+7,z+4,w*.45,d*.37,h+2,6+Math.round(rand()*12),wall);
    }
    if(style===1 || style===2) {
      k.f(E).wallZ(z+d,x+3,x+w-3,h-3.1,h-2.4,style===1?M.cityPink:M.cityBlue).f(0);
    }
    if(rand()>.49) {
      k.f(NL).cyl(x+w*.5,z+d*.60,.75,h+2,15,5,wall).f(E)
        .box(x+w*.5,z+d*.60,1.6,1.6,h+16,1.25,M.cityPink).f(0);
    }
    for(let y=9;y<h-5;y+=ystep) {
      k.f(NL).wallZ(z+d,x+2,x+w-2,y-2,y-1,wall);
      for(let i=x+4;i<x+w-5;i+=7) {
        const r=rand(); if(r<.19) continue;
        const m = r>.86 && !distance ? M.cityGold : r>.59 ? M.cityWindow : M.cityBlue;
        k.f(E).wallZ(z+d,i,i+4,y,y+3.6,m);
        if(r>.83) k.f(NL).wallZ(z+d,i+1,i+2,y,y+3.6,M.frame,1,.18);
      }
      for(let j=z+3;j<z+d-5;j+=8) {
        const r=rand(); if(r<.26) continue;
        k.f(E).wallX(x+w,j,j+4,y,y+3.4,r>.94?M.cityGold:r>.61?M.cityPink:M.cityWindow);
      }
    }
    k.f(NL);
    for(let i=x+5;i<x+w-4;i+=14) k.wallZ(z+d,i,i+.9,1,h-2,M.cityCap,1,.19);
    k.f(0);
  });
}

export function district(k) {
  const far = [
    [-224,-173,35,39,66],[-185,-192,33,32,69],[-136,-184,36,33,58],
    [-92,-199,46,37,70],[-37,-190,35,30,68],[10,-183,33,28,78],
    [59,-170,40,38,83],[108,-147,37,41,93],[141,-123,30,26,88],
    [-240,-91,38,40,83],[-200,-96,29,34,78],[-173,-117,27,31,77],
  ];
  const mid = [
    [-187,-20,38,43,69],[-161,-70,32,43,65],[-136,-91,41,35,54],
    [-94,-129,31,37,70],[-53,-133,38,31,46],[-6,-139,32,31,54],
    [35,-134,38,40,84],[81,-134,34,41,62],[130,-89,28,36,72],
    [-172,29,32,30,44],[-157,65,36,30,38]
  ];
  far.forEach((p,i) => block(k,...p,310+i,2));
  mid.forEach((p,i) => block(k,...p,409+i,1));
  block(k,-146,-7,33,54,50,134);
  block(k,-79,-79,17,41,43,175);
  block(k,172,-37,26,33,36,471);

  // Glass pedestrian connection from the residential block to the hospital access deck.
  k.tag('tower').group(() => {
    k.box(-114,4,50,14,33,3,M.metal).box(-113,5,49,12,36,8,M.glassWet)
      .box(-115,3,52,16,44,2,M.zinc);
    for(let x=-111;x<-66;x+=6) {
      k.f(E).wallZ(17,x,x+4.7,37,43,(x%4===1 || x%4===-3)?M.glassIce:M.glassGlow);
      k.f(NL).wallZ(17,x+4.7,x+5.4,36,44,M.dark,1,.22);
    }
    k.f(E).box(-114,18.5,50,1,34.5,1,M.cyanDim).f(0);
    k.box(-101,12,4,4,0,34,M.plinth).box(-76,12,4,4,0,34,M.plinth);
    k.box(-133,47,15,1.3,11,28,M.signFace);
    k.f(E).wallZ(48.3,-134,-133,11,39,M.lavender)
      .wallZ(48.3,-119,-118,11,39,M.roseDim).f(0);
    type(k,'z',48.3,-129,27,'M',1.6,M.lavender);
    type(k,'z',48.3,-129,15,'03',1.12,M.roseWhite);
  });
  k.tag('city').group(() => {
    k.f(NL)
      .cable([-144,59,31],[-82,49,39],{sag:8,width:1.15,material:M.dark})
      .cable([-144,56,35],[-82,46,42],{sag:9,width:1.0,material:M.dark})
      .cable([104,31,-17],[156,36,-31],{sag:6,width:1.1,material:M.frame});
    k.f(0).cyl(-82,39,1.05,0,52,6,M.metal).cyl(104,-17,1.1,0,34,6,M.metal);
    k.f(E).box(-83,38,2,2,50,1.5,M.lavender).f(0);
  });
}
