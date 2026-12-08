import { F_NOLINE, mulberry32 } from '../core/kit.js';
import { M } from '../theme/palette.js';

export function workshopDamage(k) {
  const z=22.68, back=[-80,20,z-1];
  // 剥落从勒脚和窗台向下扩散，保留暴露砖块的水平灰缝。
  const scars=[
    [[-108,6],[-108,16],[-104,16],[-104,20],[-99,19],[-97,15],[-93,14],[-92,6]],
    [[-77,13],[-76,18],[-72,20],[-71,23],[-65,23],[-65,17],[-60,16],[-57,12]],
    [[-49,6],[-49,14],[-45,15],[-44,17],[-39,17],[-39,14],[-35,13],[-35,6]]
  ];
  for(const points of scars) {
    const [first,...rest]=points.map(([x,y])=>[x,y,z]);
    for(let i=0;i<rest.length-1;i++) k.m(M.brick).tri(first,rest[i],rest[i+1],back);
  }
  const rnd=mulberry32(812);
  for(const [x,y,n] of [[-106,11,6],[-75,15,7],[-48,8,6]]) for(let j=0;j<n;j++) {
    const xx=x+rnd()*9, yy=y+Math.floor(rnd()*3)*2;
    k.wallZ(z,xx,xx+2+rnd()*2,yy,yy+.8,j%3===0?M.burnt:M.rust,1,.12);
  }
  for(const [x,y] of [[-104,42],[-69,22],[-37,45]]) {
    const points=[[x,y,z+.2],[x+1.8,y-3,z+.2],[x+.7,y-5,z+.2],[x+3.6,y-7.8,z+.2],[x+3,y-10,z+.2]];
    for(let j=1;j<points.length;j++)k.f(F_NOLINE).ribbon(points[j-1],points[j],.75,M.oxide);
  }
  k.f(0);
  // 第三跨折下的瓦楞板只挂在一侧，前缘破成四个不同长度的齿。
  for(let j=0;j<4;j++) {
    const x=-14+j*3, end=[8,13,9,5][j];
    const a=[x,48,22],b=[x+3,48,22],c=[x+2.5,48-end,24+end*.26],d=[x-.5,48-end+1,24+end*.26];
    k.m(j%2?M.tin:M.patina).quad(a,b,c,d,[x,44,18]);
    k.f(F_NOLINE).ribbon(a,d,.8,M.iron).f(0);
  }
  // 冲出屋面的断梁把末端的剪影打开。
  k.ribbon([-8,61,-36],[0,71,-34],2.1,M.oxide);
  k.ribbon([0,71,-34],[10,67,-36],1.3,M.iron);
  k.ribbon([11,65,-15],[20,59,-14],1.5,M.burnt);
  k.cable([7,61,-14],[13,47,-12],{sag:2,width:.85,material:M.iron});
  // 墙根碎砖围在已经脱开的排水管附近。
  k.cyl(-57,24,1.1,15,30,8,M.oxide);
  k.ribbon([-57,15,24],[-56,12,26],2,M.burnt);
  for(let j=0;j<14;j++) {
    const x=-61+rnd()*13,z=24+rnd()*7;
    k.box(x,z,1.5+rnd()*2,1.5,.2,rnd()*1.7+.5,j%3===0?M.plaster:M.brick);
  }
}

export function gearGrave(k) {
  // 齿圈斜倚在沙丘上。局部 u/v 是齿轮盘面，n 朝镜头方向。
  const x=-4,z=166;
  const p=(u,v,n)=>[x+.58*u+.72*n-.20*v,7.5+.94*v+.25*n,z-.80*u+.50*n-.15*v];
  const at=(r,a,n)=>p(r*Math.cos(a),r*Math.sin(a),n);
  const teeth=21, pitch=2*Math.PI/teeth, center=p(0,0,-3);
  for(let i=0;i<teeth;i++) {
    const start=i*pitch;
    for(const [lo,hi,r] of [[0,.56,13],[.56,1,11.4]]) {
      const a=start+lo*pitch,b=start+hi*pitch;
      k.m(i%6===1?M.rust:M.oxide).quad(at(9,a,1),at(r,a,1),at(r,b,1),at(9,b,1),center);
      k.m(M.burnt).quad(at(r,a,-2),at(r,b,-2),at(r,b,1),at(r,a,1),center);
      k.m(M.beam).quad(at(9,a,-2),at(9,a,1),at(9,b,1),at(9,b,-2),p(19*Math.cos(a),19*Math.sin(a),0));
      if(lo===0)k.f(F_NOLINE).ribbon(at(r,a,.95),at(r,b,.95),.8,M.rust).f(0);
    }
  }
  for(let i=0;i<7;i++) {
    if(i===1)continue;
    const a=i*Math.PI*2/7+.1;
    k.ribbon(at(2,a,0),at(10,a,0),2.4,M.oxide);
  }
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6,b=a+Math.PI/6;
    k.m(M.rust).quad(at(3.7,a,2.5),at(3.7,b,2.5),at(1.3,b,2.5),at(1.3,a,2.5),center);
  }
  // 两节拆下来的轴和混凝土座埋在同一条风积带内。
  k.tbox(x+7,z-3,14,8,-1,4,.7,.7,M.concrete);
  k.cylX(x+7,x+26,4,z,2.5,10,M.iron);
  k.cylX(x+18,x+22,4,z,4.2,12,M.oxide);
  k.box(x-16,z+1,12,2.5,-.1,1.7,M.burnt);
  k.rock(x+1,.1,z+7,14,2.3,5,M.silt,423);
}
