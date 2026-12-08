import { F_NOLINE, mulberry32 } from '../core/kit.js';
import { M } from '../theme/palette.js';

const sides=24, zAxis=3, cy=x=>30-x*.055;
function ring(x,r,i) {
  const t=i*2*Math.PI/sides;
  return [x,cy(x)+r*Math.sin(t),zAxis+r*Math.cos(t)];
}
function shell(k,from,to,r0,r1,m) {
  for(let i=0;i<sides;i++)
    k.m(m).quad(ring(from,r0,i),ring(to,r1,i),ring(to,r1,i+1),ring(from,r0,i+1),[(from+to)/2,cy((from+to)/2),zAxis]);
}
function rim(k,x,rOuter,rInner,m) {
  for(let i=0;i<sides;i++)
    k.m(m).quad(ring(x,rOuter,i),ring(x,rOuter,i+1),ring(x,rInner,i+1),ring(x,rInner,i),[x-2,cy(x),zAxis]);
}
function paintShell(k) {
  // 接缝、剥漆与锈滴沿圆筒的轴向和圆周参数绘制。
  const rnd=mulberry32(771);
  for (let i=0;i<97;i++) {
    let x=20+rnd()*101, a=-1+rnd()*11, width=1+rnd()*6, arc=.18+rnd()*.75;
    if((x>41&&x<49)||(x>87&&x<97))continue;
    const m=i%5===0?M.chalk:i%3===0?M.burnt:M.oxide;
    k.f(F_NOLINE).m(m).quad(ring(x,17.18,a),ring(x+width,17.18,a),ring(x+width*.76,17.18,a+arc),ring(x+.7,17.18,a+arc),[x,cy(x),zAxis]);
  }
  k.f(0);
}
export function rotaryKiln(k) {
  for(const x of [42,90]) {
    k.tbox(x-3,-14,15,34,0,6,1.2,1.2,M.concrete);
    k.box(x-1,-11,11,29,6,6.5,M.oxide);
    for(const z of [-8,16]) k.cylX(x-1,x+11,12,z,4.3,12,M.beam);
  }
  k.box(5,-9,14,25,0,48,M.brick).box(3,-11,17,29,44,3,M.oxide);
  shell(k,14,21,13,17,M.burnt);
  for(const [a,b,m] of [[21,36,M.chalk],[36,55,M.enamel],[55,69,M.rust],[69,99,M.enamel],[99,116,M.rust],[116,124,M.oxide]]) {
    shell(k,a,b,17,17,m);
    if(a>21) shell(k,a,a+1,17.3,17.3,M.oxide);
  }
  paintShell(k);
  for(const x of [42,90]) {
    for(const [offset,w,r,m] of [[-1,1.5,17.8,M.oxide],[.5,4,19,M.beam],[4.5,1.4,18.4,M.iron],[5.9,1.6,18.1,M.oxide]]) {
      shell(k,x+offset,x+offset+w,r,r,m);
      rim(k,x+offset+w,r,17,m);
    }
  }
  // 炉门留出深度，内壁在镜头前缘显露耐火砖的一圈暖色。
  shell(k,123,127,18.5,19,M.burnt); rim(k,127,19,15.8,M.rust);
  rim(k,126.9,15.8,13.6,M.enamel);
  for(let i=0;i<sides;i++) {
    k.m(i%4===0?M.burnt:M.brick).quad(ring(127,13.6,i),ring(127,13.6,i+1),ring(119,12,i+1),ring(119,12,i),[126,cy(126)+28*Math.sin((i+.5)*2*Math.PI/sides),zAxis+28*Math.cos((i+.5)*2*Math.PI/sides)]);
    k.m(M.void).tri(ring(119,12,i),ring(119,12,i+1),[119,cy(119),zAxis],[118,cy(119),zAxis]);
  }
  for(let i=0;i<12;i++) {
    const [x,y,z]=ring(127.4,17,i*2+.55);
    k.box(x-.2,z-.5,.6,1,y-.5,1,M.iron);
  }
  // 窑旁检修栈道与顶端缺失的一节护栏。
  k.box(15,23,87,5.5,12,2.2,M.oxide);
  for(const x of [18,45,77,99]) {
    k.box(x,24,1.5,2,0,12,M.beam);
    k.ribbon([x,3,25],[x+8,12,25],1.4,M.iron);
  }
  k.railing([[16,28,14],[76,28,14]],{h:5.5,step:10,rails:[.46,1],m:M.iron,thick:.85});
  k.railing([[91,28,14],[100,28,14]],{h:5.5,step:9,rails:[1],m:M.oxide,thick:.9});
  k.stairs(17,28,9,6,2.3,2.2,M.beam,{descending:true,tread:M.iron});
  k.box(74,12,12,9,0,4,M.concrete).cylX(74,87,8,17,4.5,12,M.deepTeal);
  for(let x=75;x<85;x+=2) k.cylX(x,x+.75,8,17,4.8,12,M.patina);
}

export function conveyor(k) {
  const p=(t,side=0,up=0)=>[-24+56*t,48+24*t+up,-31-24*t+side];
  for(const s of [-3,3]) {
    k.ribbon(p(0,s),p(1,s),2.2,M.beam);
    k.ribbon(p(0,s,7),p(1,s,7),1.7,M.oxide);
    for(let j=0;j<8;j++) k.ribbon(p(j/8,s,j%2?7:0),p((j+1)/8,s,j%2?0:7),1.2,M.rust);
  }
  for(let j=0;j<8;j++) {
    if(j===4||j===5) continue;
    const a=j/8,b=(j+1)/8;
    k.m(j%3?M.tin:M.oxide).quad(p(a,-4,7),p(b,-4,7),p(b,4,7),p(a,4,7),p(a,0));
  }
}

export function cyclone(k,x,z,scale=1) {
  const r=9*scale;
  for(const xx of [-1,1]) for(const zz of [-1,1]) {
    k.box(x+xx*(r-.5),z+zz*(r-.5),1.6,1.6,0,29*scale,M.oxide);
  }
  k.cyl(x,z,2.1*scale,9*scale,21*scale,16,M.oxide,r);
  k.cyl(x,z,r,30*scale,22*scale,16,M.patina);
  k.cyl(x,z,r+.6,30*scale,1.4,16,M.iron);
  k.cyl(x,z,r+.6,49*scale,1.4,16,M.enamel);
  k.cyl(x,z,r,52*scale,4*scale,16,M.tin,5*scale);
  k.cyl(x,z,3.7*scale,55*scale,7*scale,12,M.oxide);
  k.cylX(x-21*scale,x,60*scale,z,3.6*scale,12,M.enamel);
  k.cyl(x-21*scale,z,3.7*scale,42*scale,18*scale,12,M.enamel);
  k.cyl(x-21*scale,z,4.1*scale,52*scale,1.3,12,M.oxide);
  k.ribbon([x-r,4,z+r],[x+r,28*scale,z+r],1.5,M.iron);
  k.box(x-4,z-4,8,8,3,4,M.rust);
}
