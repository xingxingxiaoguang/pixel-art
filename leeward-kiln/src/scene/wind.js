import { Kit, F_NOLINE } from '../core/kit.js';
import { ART, G, V } from '../config.js';
import { M } from '../theme/palette.js';

const loop=ART.animation.duration, tau=Math.PI*2;
export function wind(world,k) {
  const x=53,z=-60, base=102;
  k.cyl(x,z,.85,84,base-84,8,M.iron).cyl(x,z,1.5,base,1,8,M.brass);
  const sock=new Kit();
  const rings=8, around=8;
  // 先建立网格拓扑，播放只更新顶点；环口钉在塔顶的横担上。
  const point=(j,i,t)=>{
    const u=j/rings, theta=i*tau/around, phase=t/loop*tau*3-u*4.1;
    const yy=base-2-3.4*u+u*Math.sin(phase)*1.25;
    const zz=z-7*u+Math.sin(phase+.5)*u*.9;
    const r=2.8*(1-.76*u);
    return [x+u*16,yy+Math.sin(theta)*r,zz+Math.cos(theta)*r];
  };
  const refs=[];
  const pos=(a,b)=>[a,b];
  for(let j=0;j<rings;j++) for(let i=0;i<around;i++) {
    const a=pos(j,i),b=pos(j,i+1),c=pos(j+1,i+1),d=pos(j+1,i);
    for(const tri of [[a,b,c],[a,c,d]]) {
      const p=tri.map(v=>point(...v,0));
      sock.f(F_NOLINE).m(j<2||j===4||j===5?M.scarf:M.chalk).tri(...p);
      refs.push(...tri);
    }
  }
  const mesh=world.addMesh(sock),attr=mesh.geometry.getAttribute('position');
  const updaters=[t=>{
    for(const [i,ref] of refs.entries()) {
      const [px,py,pz]=point(...ref,t);attr.setXYZ(i,px*G,py*V,pz*G);
    }
    attr.needsUpdate=true;
  }];
  // 斜撑上撕剩的一角防尘帘，布条共用受风相位，尾端各自有不同的长度。
  const hem=(j,side,t)=>{
    const u=j/6, phase=t*tau/loop*2-u*4, fray=side===1 && j===6?2:0;
    return [-17+15*u-fray, 44-4*u+1.65*u*Math.sin(phase)-side*(4.5-2.6*u),
            24+2*u-3*u*u+u*.85*Math.cos(phase+.7)];
  };
  const cloth=new Kit().f(F_NOLINE), coords=[];
  for(let j=0;j<6;j++) {
    const vertices=[[[j,0],[j,1],[j+1,1]],[[j,0],[j+1,1],[j+1,0]]];
    for(const triangle of vertices) {
      cloth.m(j===1?M.enamel:j===4?M.rust:M.scarf).tri(...triangle.map(v=>hem(...v,0)));
      coords.push(...triangle);
    }
  }
  const curtain=world.addMesh(cloth), fabric=curtain.geometry.getAttribute('position');
  updaters.push(t=>{
    for(const [i,v] of coords.entries()) {
      const [xx,yy,zz]=hem(...v,t);
      fabric.setXYZ(i,xx*G,yy*V,zz*G);
    }
    fabric.needsUpdate=true;
  });
  for(const [cx,cz,len,phase] of [[-86,77,12,.13],[0,109,16,.43],[92,59,11,.7],[132,-7,9,.87],[-147,10,12,.5],[106,132,18,.17]]) {
    const trace=new Kit().f(F_NOLINE);
    trace.ribbon([0,1.2,0],[len*.6,2,-len*.6],1.15,M.spindrift,.15,.67);
    trace.ribbon([len*.6,2,-len*.6],[len,1.6,-len],1.15,M.spindrift,.67,.05);
    trace.ribbon([-3,.8,2],[len*.32,1,-len*.32+2],.85,M.spindrift,.12,.48);
    const grains=world.addMesh(trace,false);
    updaters.push(t=>{
      const u=(t/loop+phase)%1;
      const swell=Math.max(0,Math.sin(Math.PI*u));
      grains.visible=swell>.2; grains.scale.set(swell,1,swell);
      grains.position.set((cx+u*32)*G,0,(cz-u*32)*G);
    });
  }
  return updaters;
}
