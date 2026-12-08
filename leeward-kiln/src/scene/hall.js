import { F_NOLINE, mulberry32 } from '../core/kit.js';
import { M } from '../theme/palette.js';
import { towerNumber } from './marks.js';

function millRoof(k, start, bay) {
  const step=42, back=-36, front=22;
  const height=x=>49+(x-start)*.42;
  const p=(x,z,dy=0)=>[x,height(x)+dy,z], under=[start+20,32,-7];
  // 最前一跨被风掀开，断面中能看到上下弦和留在梁上的薄板。
  for(let z=back;z<=front;z+=7) {
    k.ribbon(p(start,z),p(start+step,z),1.3,M.beam);
  }
  for(let x=start;x<=start+step;x+=7) k.ribbon(p(x,back),p(x,front),1.1,M.iron);
  for(let j=0;j<10;j++) {
    const z=back+j*6;
    let x0=start-.6, x1=start+step-1;
    if(bay===2 && j>=4 && j<=8) {
      x1=start+[15,5,0,7,22][j-4];
      if(j===6) continue;
    }
    const mat=[[M.tin,M.patina,M.patina,M.tin,M.patina],[M.patina,M.patina,M.deepTeal,M.oxide,M.patina],[M.oxide,M.rust,M.patina,M.patina,M.tin]][bay][(j+bay)%5];
    k.m(mat).quad(p(x0,z,1),p(x1,z,1),p(x1,z+6,1),p(x0,z+6,1),under);
    k.f(F_NOLINE).ribbon(p(x0,z,1.4),p(x1,z,1.4),.78,mat===M.oxide?M.rust:M.tin);
    if((j+bay*2)%4===0) {
      const a=x0+4,b=Math.min(a+8+j*1.4,x1);
      if(b>a) k.m(mat===M.oxide?M.burnt:M.oxide).quad(p(a,z+1,1.4),p(b,z+1,1.4),p(b-3,z+3,1.4),p(a,z+4,1.4),under);
    }
    k.f(0);
  }
  const end=start+step;
  const clerestoryLength=bay===2?27:59;
  k.box(end-1,back,1.3,clerestoryLength,49,16.5,M.deepTeal);
  for(let j=0;j<(bay===2?4:9);j++) {
    const z=back+j*6.5;
    k.wallX(end+.3,z+1,z+5.9,52,63,(j+bay)%4===2 ? M.void:M.glass);
    if((j+bay)%3===0) k.wallX(end+.4,z+1,z+4,59,62,M.glint);
  }
  k.box(end-1.7,back-.5,2.7,clerestoryLength+1,65,2.1,M.chalk);
  for(const z of [back,front+1]) {
    k.ribbon(p(start,z),p(end,z),2.4,M.beam);
    k.ribbon([start,48,z],[end,48,z],2.1,M.beam);
    for(let i=0;i<5;i++) {
      const a=start+i*8;
      k.ribbon([a,48,z],p(a+7,z),1.3,M.oxide);
    }
  }
}

export function hall(k) {
  const x0=-111, x1=15, z0=-35, face=22;
  k.box(x0-2,z0-2,130,61,0,4,M.concrete);
  k.box(x0,z0,126,2,4,44,M.burnt);
  k.box(x0,z0,2,57,4,44,M.brick);
  // 墙面缺口留空，屋架下的卷扬机和挂钩从门洞内可见。
  k.box(x0,face-2,85,2,4,42,M.plaster);
  k.box(x1-2,z0,2,32,4,43,M.brick);
  k.box(x0,z0,126,57,3.7,.6,M.beam);
  for(let x=x0;x<=x1;x+=21) {
    for(const z of [z0,face-1]) {
      k.box(x-1,z-1,2.4,2.6,4,44,M.beam);
      k.box(x-1.6,z-1.5,3.6,3.4,4,8,M.concrete);
    }
    k.ribbon([x,47,z0],[x,47,face],2.1,M.beam);
  }
  const rnd=mulberry32(91);
  for(let bay=0;bay<4;bay++) {
    const a=x0+bay*21;
    const opening={at:a+3,w:15,y:20,h:14,kind:'window',glass:M.deepTeal,frame:M.beam,mullions:true};
    k.wallWithOpenings('z',face,a+1.4,a+20,4,41,M.plaster,[opening],{skirt:{h:10,mat:M.brick}});
    for(let j=0;j<6;j++) {
      const col=j%3,row=Math.floor(j/3);
      const x=a+3.5+col*5, y=24.5+row*7;
      k.wallZ(face,x,x+4,y,y+5.5,[M.glass,M.void,M.patina,M.glint,M.deepTeal][(j+bay*3)%5],1,.42);
    }
    for(let j=0;j<10;j++) {
      const x=a+3+Math.floor(rnd()*14), y=8+Math.floor(rnd()*6)*2;
      k.wallZ(face,x,x+2+rnd()*3,y,y+1.4,j%4===0?M.burnt:M.brick,1,.43);
    }
    k.box(a,face,20,1.6,21.5,1.4,M.concrete);
  }
  k.box(x0-1,face-1,127,3,45.3,3.6,M.beam);
  k.box(x0-1,face,127,2.8,47.6,1.1,M.rust);
  for(let bay=0;bay<3;bay++) millRoof(k,x0+bay*42,bay);
  // 半落的卷门与歪斜的吊钩。
  k.box(-24,face-1,20,1.1,35,10,M.deepTeal);
  for(let y=36;y<45;y+=2) k.wallZ(face+.15,-24,-4,y,y+.8,M.iron);
  k.cable([8,45,12],[8,22,12],{sag:0,width:1.2,material:M.iron});
  k.ribbon([8,22,12],[10,20,12],2.0,M.brass).ribbon([10,20,12],[12,22,12],1.4,M.brass);
  k.box(-24,6,20,11,4,4,M.oxide).cylX(-22,-5,13,11,6,12,M.deepTeal);
  k.box(-80,face+1,35,2,11,7.5,M.deepTeal);
  for(let i=0;i<3;i++) k.wallZ(face+3,-78+i*9,-72+i*9,14.5,16,M.chalk);
}

export function chimney(k) {
  const x=-98,z=-32;
  k.box(x-12,z-12,24,24,0,14,M.burnt);
  k.tbox(x-12,z-12,24,24,14,8,3,3,M.brick);
  const radius=y=>9.4-(y-20)*.041;
  const bands=[[20,61,M.brick],[61,63,M.oxide],[63,79,M.brick],[79,85,M.chalk],[85,94,M.brick],[94,102,M.chalk],[102,106,M.oxide],[106,111,M.brick]];
  for(const [a,b,m] of bands) k.cyl(x,z,radius(a),a,b-a,16,m,radius(b));
  for(const y of [37,60,78,94,106]) k.cyl(x,z,radius(y)+.65,y,1.4,16,M.oxide);
  k.cyl(x,z,6.9,110,2.3,16,M.burnt).cyl(x,z,5.1,112.32,.12,16,M.void);
  // 烟道外壁的砖疤沿圆柱铺砌，在高光侧成簇保留。
  const rnd=mulberry32(807);
  for(let i=0;i<74;i++) {
    const y=22+Math.floor(rnd()*42)*2;
    if((y>=79&&y<85)||(y>=94&&y<102))continue;
    const a=rnd()*Math.PI*1.3-.45, r=radius(y)+.18, w=.17+rnd()*.31;
    const p=(t,h)=>[x+Math.cos(t)*r,h,z+Math.sin(t)*r];
    k.f(F_NOLINE).m(i%4?M.burnt:M.rust).quad(p(a,y),p(a+w,y),p(a+w,y+1.1),p(a,y+1.1),[x,y,z]);
  }
  k.f(0).ladder(x-2,z+7,24,109,3,M.iron,{step:4});
}

export function tower(k) {
  const x=22,z=-69,w=35,d=31,front=z+d;
  for(const xx of [x,x+w-2]) for(const zz of [z,front-2]) {
    k.box(xx-2,zz-2,6,6,0,4,M.concrete).box(xx,zz,2,2,4,53,M.oxide);
  }
  for(const [a,b] of [[[x,5,front],[x+w,37,front]],[[x+w,5,front],[x,37,front]],[[x+w,6,z],[x+w,38,front]]]) k.ribbon(a,b,2.1,M.beam);
  k.tbox(x+8,z+7,w-16,d-14,18,20,-8,-7,M.oxide);
  k.box(x,z,w,d,38,45,M.patina);
  k.wallWithOpenings('x',x+w,z,front,38,45,M.deepTeal,[],{seams:{step:6,mat:M.patina}});
  k.wallWithOpenings('z',front,x,x+w,38,45,M.patina,[],{skirt:{h:8,mat:M.oxide}});
  for(let j=0;j<5;j++) {
    k.wallZ(front,x+1+j*7,x+1.8+j*7,45,81,M.deepTeal);
    k.wallZ(front,x+2+j*7,x+4+j*7,79-(j*7%13),81,M.oxide);
  }
  k.wallZ(front,x+3,x+w-3,53,76,M.deepTeal,1,.32);
  towerNumber(k,front,x+4,74,2.45,M.chalk);
  k.box(x-2,z-2,w+4,d+4,82,2.3,M.oxide).box(x-1,z-1,w+2,d+2,84.3,1.1,M.tin);
  k.box(x-3,front,41,6,38,2.2,M.beam);
  k.railing([[x-2,front+5,40],[x+w+2,front+5,40],[x+w+2,z,40]],{h:6,step:9,rails:[.5,1],m:M.oxide,thick:.85});
  k.ladder(x+27,front+4,0,40,4.6,M.iron,{step:4});
  k.box(x+7,z+8,16,12,85.2,3,M.deepTeal).cyl(x+15,z+14,5,88.2,6,12,M.beam).cyl(x+15,z+14,6,94,1.6,12,M.tin);
  k.cyl(x+w+1,z+8,1.4,40,38,8,M.oxide);
  for(const y of [45,57,70]) k.box(x+w,z+7,2.5,3,y,1.2,M.enamel);
  k.box(x+w+.3,z+14,1.3,12,68,8,M.beam);
  for(let y=69;y<76;y+=2) k.wallX(x+w+1.8,z+15,z+25,y,y+.8,M.tin);
  k.cyl(x+4,z+3,.85,85.3,16,6,M.iron);
  k.cable([x+4,98,z+3],[x+22,85,z+6],{sag:2,width:.8,material:M.beam});
}
