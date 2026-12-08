import { F_NOLINE, mulberry32 } from '../core/kit.js';
import { M } from '../theme/palette.js';

// 料斗车上沿敞开，能看见磨亮的口沿和陷入车底的旧料。
function hopperCar(k,x,z) {
  k.box(x-13,z-6,26,12,3.5,2.3,M.beam);
  for(const xx of [-9,10]) for(const zz of [-5,5]) {
    k.cylZ(z+zz-1.2,z+zz+1.2,x+xx,3.5,3.4,12,M.coal);
    k.cylZ(z+zz-1.4,z+zz+1.4,x+xx,3.5,1.5,10,M.iron);
  }
  const bottom=[[x-10,6,z-4],[x+10,6,z-4],[x+10,6,z+4],[x-10,6,z+4]];
  const top=[[x-15,18,z-7],[x+15,18,z-7],[x+15,18,z+7],[x-15,18,z+7]];
  for(let i=0;i<4;i++) {
    const j=(i+1)%4, inside=[x,13,z];
    k.m(i%2?M.oxide:M.rust).quad(bottom[i],bottom[j],top[j],top[i],inside);
    k.m(i%2?M.burnt:M.beam).quad(top[i],top[j],bottom[j],bottom[i],top[i].map((v,n)=>inside[n]+(v-inside[n])*2));
    k.ribbon(top[i],top[j],1.7,M.iron);
  }
  k.flat(x-10,z-4,20,8,6,M.coal);
  for(const off of [-9,2,11]) k.ribbon([x+off*.65,6,z+4.2],[x+off,18,z+7.3],1.4,M.burnt);
  k.rock(x-3,7,z,8,3.2,3.2,M.coal,66);
  k.box(x+13,z-1,6,2,4,1.6,M.oxide);
}

function siding(k) {
  // 近处的断轨被沙埋成了几个长短不一的段落。
  const z=83;
  for(let x=-223;x<220;x+=6) {
    if((x>64&&x<84)||(x>142&&x<174)||x%19===0)continue;
    k.box(x,z-7,2.2,15,.1,.9,M.oxide);
    if(x%3===0)k.flat(x+.3,z-6,1,5,1.05,M.gravel);
  }
  for(const offset of [-4.8,4.8]) {
    for(const [a,b] of [[-223,-111],[-109,66],[80,142],[174,217]]) {
      k.box(a,z+offset,b-a,1.4,.9,1.3,M.beam);
      k.flat(a,z+offset+.2,b-a,.75,2.21,M.iron);
    }
  }
  hopperCar(k,-70,z); hopperCar(k,-34,z);
  for(let j=0;j<5;j++) k.box(109+j*2,60-j*1.2,21-j,.9,.15+j*.6,1,M.oxide);
}

function agave(k,x,z,s,seed) {
  const rnd=mulberry32(seed);
  for(let j=0;j<12;j++) {
    const t=j*2.4+rnd()*.4, l=s*(.5+rnd()*.6), h=s*(.53+rnd()*.85), w=s*.14;
    const ex=Math.cos(t),ez=Math.sin(t);
    const a=[x,0,z], b=[x+ex*l*.53-ez*w,h*.48,z+ez*l*.53+ex*w], c=[x+ex*l,h,z+ez*l];
    const e=[x+ex*l*.52+ez*w,h*.48,z+ez*l*.52-ex*w];
    const mid=[x+ex*l*.48,h*.58,z+ez*l*.48], under=[x,-6,z];
    k.m(j%3===0?M.reed:M.weed).tri(a,b,mid,under).tri(b,c,mid,under);
    k.m(j%3===0?M.weed:M.deepTeal).tri(mid,c,e,under).tri(a,mid,e,under);
  }
}
function tussock(k,x,z,s,seed) {
  const rnd=mulberry32(seed);
  for(let j=0;j<8;j++) {
    const xx=x+rnd()*s*.7,zz=z+rnd()*s*.7, w=(rnd()-.1)*s,h=(.4+rnd()*.85)*s;
    k.ribbon([xx,0,zz],[xx+w,h,zz-w*.3],.8+rnd()*.6,j%3===0?M.reed:M.weed);
    if(j%3===0) k.ribbon([xx+w,h,zz-w*.3],[xx+w+2.5,h+1.4,zz-w*.3],1,M.reed);
  }
}
function powerPole(k,x,z,h,broken=false) {
  k.tbox(x-1.4,z-1.4,2.8,2.8,0,h,.5,.5,M.burnt);
  k.box(x-2,z-2,4,4,0,6,M.slab);
  if(broken) {
    k.ribbon([x,h-3,z],[x+3,h+2,z],1.7,M.oxide);
    return;
  }
  k.box(x-1.5,z-8,2,16,h-5,2,M.oxide);
  for(const zz of [-6,6]) k.cyl(x,z+zz,1.3,h-3,3.5,8,M.tin);
}
function switchHut(k) {
  const x=-140,z=34;
  k.box(x-1,z-1,27,20,0,3,M.concrete).box(x,z,25,18,3,18,M.chalk);
  k.wallWithOpenings('z',z+18,x,x+25,3,18,M.plaster,[
    {at:x+3,w:7,y:0,h:14,fill:M.deepTeal,frame:M.oxide},
    {at:x+14,w:8,y:7,h:6,kind:'window',glass:M.glass,frame:M.beam,mullions:true}
  ],{skirt:{h:4,mat:M.brick}});
  k.shed(x-2,z-2,29,22,21,4,4,0,0,M.patina);
  for(let dx=0;dx<26;dx+=5)k.ribbon([x+dx,25,z-2],[x+dx,21.2,z+20],.85,M.tin);
  k.box(x+18,z+6,3,3,24,6,M.oxide);
}

export function yard(k) {
  siding(k);switchHut(k);
  for(const [x,z,h] of [[-172,58,39],[-103,58,42],[-2,58,16]]) powerPole(k,x,z,h,h===16);
  for(const s of [-6,6]) k.cable([-172,39,58+s],[-103,42,58+s],{sag:8,width:.92,material:M.beam});
  k.cable([-103,42,64],[-83,4,72],{sag:5,width:1,material:M.beam});
  k.cable([-103,42,52],[-81,23,22],{sag:5,width:.9,material:M.oxide});
  // 沉降的围网只剩一半，锚点、端柱和斜撑保留原走向。
  for(const [a,b,z] of [[95,153,-37],[-131,-94,58],[83,121,48]]) {
    for(let x=a;x<=b;x+=9) k.box(x,z,1.3,1.3,0,9+(x%2),M.oxide);
    k.cable([a,8,z],[b,7,z],{sag:1.7,width:.8,material:M.iron});
    k.cable([a,4,z],[b,4,z],{sag:.7,width:.7,material:M.beam});
    k.ribbon([a+1,8,z],[a+6,0,z],1,M.oxide);
  }
  // 件杂货只在装卸点成簇，给大面积裸沙留出呼吸空间。
  for(const [x,z] of [[-80,36],[-76,38],[1,35],[6,35],[104,-19],[108,-16]]) {
    k.cyl(x,z,2.3,0,7,12,M.rust);
    for(const y of [1.5,5.5])k.cyl(x,z,2.45,y,.75,12,M.beam);
    k.cyl(x,z,2.1,7,.25,12,M.iron);
  }
  for(const [x,z,s] of [[-92,94,7],[-110,64,4],[-70,44,4],[2,112,7],[18,133,10],[32,169,9],[72,71,4],[119,53,6],[147,23,6],[-147,53,5],[-91,-38,4],[53,92,4],[146,125,8],[171,82,5],[112,8,3],[-8,166,5],[-106,116,7],[98,-63,4]]) agave(k,x,z,s,Math.round((x+z)*53));
  const rnd=mulberry32(970);
  for(let i=0;i<88;i++) {
    const x=-185+rnd()*395,z=-80+rnd()*259;
    if((x+z)/2 < -76 || (x>-130 && x<134 && z>-62 && z<46)) continue;
    const s=1.3+rnd()*4;
    k.f(F_NOLINE); tussock(k,x,z,s,i+1);
    if(i%3===0)tussock(k,x+3,z-2,s*.68,i+17);
    k.f(0);
  }
  for(const [cx,cz,s] of [[-81,98,4],[60,135,5],[156,54,5],[-120,45,3],[118,34,3],[-143,101,4],[36,153,5],[156,101,4]]) {
    for(let i=0;i<5;i++){
      const rx=cx+rnd()*12-6, rz=cz+rnd()*8-4, size=s*(.33+rnd()*.7);
      k.rock(rx,size*.25,rz,size,size*.75,size*.67,i%2?M.clay:M.gravel,i+24,true);
    }
  }
}
