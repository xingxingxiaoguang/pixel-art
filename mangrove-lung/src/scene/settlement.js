import { M } from '../theme/palette.js';
import { TAU, elliptical, pipe, sample, stroke } from './forms.js';
import { pontoon } from './workshop.js';
import { stainedPier } from './pressureworks.js';

export function urn(k,x=0,z=0,y=0,s=1) {
  elliptical(k,[[0,2.4],[1,3.2],[4,3.8],[6,3.2],[7,1.7],[8,2.1]].map(([h,r])=>[x,z,y+h*s,r*s,r*s]),9,[M.clayDark,M.earthen,M.flame,M.slip,M.earthen],{cap:M.night});
}
export function baskets(k,x=0,z=0,y=0){
  for(const [dx,dz,s] of [[0,0,1],[-3,3.6,.73],[3.8,1.5,.66]]){
    elliptical(k,[[x+dx,z+dz,y,2*s,2*s],[x+dx,z+dz,y+3.4*s,3*s,3*s],[x+dx,z+dz,y+4.2*s,2.9*s,2.9*s]],8,[M.wood,M.reed],{cap:M.darkwood});
    const hoop=sample(8,t=>[x+dx+Math.cos(t*Math.PI)*2.7*s,y+(3.5+2.4*Math.sin(t*Math.PI))*s,z+dz]);
    stroke(k,hoop,.85,M.reed);
  }
}
export function home(k, lostPanel=2) {
  pontoon(k,-13,-12,29,27,7);
  stainedPier(k,-8,9,8.4);stainedPier(k,10,-7,8.4);
  elliptical(k,[[0,0,8,12,10],[0,0,10,13,11],[0,0,19,11.3,9.5],[0,0,21,10,9]],12,[M.darkwood,M.earthen,M.flame]);
  // Former settling-tank lids form these roofs. One wedge is gone; a torn piece of canvas
  // remains fixed to the high edge and hangs down between the two exposed radial battens.
  const roofRings=[[0,0,19,15.2,13.3],[-1,0,22,14.5,12.2],[-2,-1,28.5,6.4,6.1],[-2,-2,31.5,1.5,2.4]];
  const rp=(i,j)=>{const [cx,cz,y,rx,rz]=roofRings[j],a=i*TAU/12;return [cx+Math.cos(a)*rx,y,cz+Math.sin(a)*rz]};
  for(let j=0;j<3;j++)for(let i=0;i<12;i++){
    if(j<2&&(i===lostPanel||i===lostPanel+1))continue;
    const body=i%5===0?M.rust:(i%4===0?M.iron:M.glaze);
    k.m(j===2?M.patina:body).quad(rp(i,j),rp(i+1,j),rp(i+1,j+1),rp(i,j+1),[0,17,0]);
  }
  k.cyl(-2,-2,2,31,1.45,7,M.rust);
  const t1=rp(lostPanel,2),t2=rp(lostPanel+2,2), lower=rp(lostPanel,1),mid=rp(lostPanel+1,1);
  k.m(M.woodGold).quad(t1,t2,[mid[0],23.9,mid[2]-.5],[lower[0],18.4,lower[2]],[0,17,0]);
  for(const i of [lostPanel,lostPanel+2])stroke(k,[rp(i,0),rp(i,1),rp(i,2)],1.5,M.rust);
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    stroke(k,[[Math.cos(a)*15,19.6,Math.sin(a)*13],[-1+Math.cos(a)*14,22,Math.sin(a)*12],[-2+Math.cos(a)*5.8,29,Math.sin(a)*5.7]],.9,M.metal);
  }
  // A broad salvaged seam crosses the old domestic roof. Two rows of bolted corrugation
  // continue onto the door hood, showing how living space grew from retired machinery.
  const patch=[[-8,28,2],[-2,29,4],[3,21.7,12],[-7,21,11.8]];
  k.m(M.patina).quad(...patch,[0,12,0]);
  for(const dx of [0,1.7,3.5])stroke(k,[[-7.4+dx,27.8,2.2],[-6+dx*1.5,21.9,11.6]],.92,M.bolt);
  k.box(-6.5,9.1,5.7,1.3,8,4.7,M.rust);
  const xx=6.3,zz=8.8;
  k.box(xx-3,zz-1.3,6,2.6,8,8.8,M.night);
  k.cable([-11,18,4],[12,16,13],{sag:2,width:1,material:M.darkwood});
  for(const [x,z,h,mat] of [[2,9.1,14.7,M.reed],[7,11.9,15.2,M.lime],[-4,6.9,15.2,M.chalk]]) {
    k.m(mat).quad([x,h,z],[x+3,h,z+1.1],[x+2.6,h-4.6,z+1.6],[x-.65,h-4.1,z+.4],[x,h-2,z-2]);
  }
  urn(k,-3,11,8,.7); baskets(k,10,7,8);
}
export function skiff(k) {
  const tiers=[[-17,.5,3.1],[-11,3.4,1.8],[-4,4.2,1.4],[6,4.2,1.6],[13,2.9,2.2],[18,.35,4.6]];
  for(let i=1;i<tiers.length;i++){
    const [x,w,y]=tiers[i-1],[nx,nw,ny]=tiers[i];
    for(const sign of [-1,1]){
      const a=[x,y,w*sign],b=[nx,ny,nw*sign],c=[nx,.25,sign*nw*.69],d=[x,.25,sign*w*.69];
      k.m(M.earthen).quad(a,b,c,d,[x,1,0]);
      stroke(k,[a,b],1.15,M.slip);
    }
    k.m(M.darkwood).quad([x,.6,-w*.73],[nx,.6,-nw*.73],[nx,.6,nw*.73],[x,.6,w*.73],[x,-1,0]);
  }
  for(const x of [-7,3,10])k.box(x,-3.2,1.7,6.4,1.3,.8,M.woodGold);
  baskets(k,-5,0,1.5);urn(k,3.6,0,1.4,.7);
  k.ribbon([7,1,-3],[12,6,1],1.2,M.reed);
  k.ribbon([7.3,1.3,-3],[4,.2,-5.5],2.25,M.wood);
}
export function worker(k) {
  k.box(-1.5,-.8,1.4,1.6,0,3.3,M.night);
  k.box(.5,-.5,1.3,1.6,0,3.1,M.night);
  elliptical(k,[[0,0,3,2.1,1.6],[-.1,0,7.4,1.7,1.5]],7,M.glaze);
  k.cyl(-.1,0,1.4,7.1,2.5,7,M.flame);
  k.cyl(-.1,0,3.2,9,1,8,M.reed,2.4);
  k.cyl(-.1,0,1.5,9.9,1.6,7,M.woodGold,1);
  stroke(k,[[1.2,6.3,.5],[2.7,4.7,1],[3.4,6.2,2.1]],1.3,M.earthen);
}
export function walk(k,path,width=7,y=7,rail=true) {
  // Planks face the local tangent and share a single edge at every join, including the bends.
  const points=[];
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3.15);
    for(let j=0;j<n;j++)points.push(a.map((v,d)=>v+(b[d]-v)*j/n));
  }
  points.push(path.at(-1));
  const edges=points.map((p,i)=>{
    const prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)];
    const dx=next[0]-prev[0],dz=next[1]-prev[1],len=Math.hypot(dx,dz)||1;
    return [-1,1].map(s=>[p[0]+s*dz/len*width*.5,y,p[1]-s*dx/len*width*.5]);
  });
  for(let i=1;i<edges.length;i++){
    const [a,b]=edges[i-1],[c,d]=edges[i];
    k.m(i%5===1?M.woodGold:M.wood).quad(a,b,d,c,[a[0],y-2,a[2]]);
    if(i%2===0)stroke(k,[a,b],.75,M.darkwood);
    for(const [p,q] of [[a,c],[b,d]]) k.m(M.darkwood).quad(p,q,[q[0],y-1.4,q[2]],[p[0],y-1.4,p[2]],[points[i][0],y-.4,points[i][1]]);
  }
  const posts=[];
  for(let i=0;i<edges.length;i+=6){
    for(const edge of edges[i]) k.cyl(edge[0],edge[2],.85,-.15,y+1.3,5,M.darkwood);
    const p=edges[i][0]; posts.push([p[0],p[2],y]);
  }
  if(rail&&posts.length>1)k.railing(posts,{m:M.darkwood,post:M.wood,rails:[.94],h:4.6,step:40,thick:1});
}

export function towerHome(k) {
  // Upper sleeping room remains above storm surge; the lower deck holds the net locker.
  pontoon(k,-11,-9,26,22,7);
  stainedPier(k,9,8,10);stainedPier(k,-8,-7,9);
  elliptical(k,[[0,0,8,9,8],[0,0,16,8.4,7.5],[0,0,18,10.6,9.3]],11,[M.glaze,M.woodGold]);
  elliptical(k,[[0,0,18,10.8,9.4],[0,0,27,9.2,8.3],[0,0,29,8.8,7.7]],11,[M.flame,M.slip]);
  elliptical(k,[[0,0,27.5,12,10.2],[-1,0,30,11,9.4],[-3,-1,35.5,4.5,4.1],[-2,-1,36.8,2.9,2.8]],11,[M.root,M.reed,M.woodGold]);
  for(const [dx,dz] of [[6,6.9],[-2,8.8],[9,2]]){
    k.box(dx-1.5,dz-.8,3,1.5,21,3.8,M.night);
    k.box(dx-1.6,dz-.7,3.2,1.65,20.7,.8,M.chalk);
  }
  k.box(-6.5,8.25,5.6,.95,18.8,7.5,M.patina);
  k.box(-6.8,8.4,1.45,1,18.2,7.1,M.rust);
  k.box(-6.4,8.8,5.6,.95,19.8,.85,M.bolt);
  k.ladder(10.3,4.2,8,23,3.3,M.darkwood,{rung:M.woodGold,step:2.8});
  k.railing([[-9,10.4,8],[-1,10.4,8],[3,10.4,8]],{m:M.darkwood,h:4.2,rails:[1],step:8});
  // A retired pump cover projects over the access ladder; two mismatched lugs hold it in place.
  k.m(M.iron).quad([3,25,7],[11,24.5,4],[13,22,7],[4,22.6,10],[6,18,5]);
  stroke(k,[[4,22,9],[3,19,8]],1,M.rust);stroke(k,[[12,22,7],[10,19,6]],1,M.rust);
  k.cyl(-1,0,1,34,7,6,M.darkwood);k.ribbon([-1,40,0],[4,39,1],2.2,M.lime);
  urn(k,-4,9.6,8,.77);
}
export function longhouse(k){
  pontoon(k,-18,-9,39,22,7);
  stainedPier(k,-14,7,8.6);stainedPier(k,15,-6,8.6);
  const panels=[[-13,5.8,7.8],[-9,8,10.5],[0,9,11.5],[9,8,10.5],[15,5.8,7.5]];
  const pt=([x,r,h],t)=>[x,11+h*Math.sin(Math.PI*t),r*Math.cos(Math.PI*t)];
  for(let i=1;i<panels.length;i++){
    for(let j=0;j<8;j++){
      const a=pt(panels[i-1],j/8),b=pt(panels[i],j/8),c=pt(panels[i],(j+1)/8),d=pt(panels[i-1],(j+1)/8);
      k.m(i===1?M.patina:(i===3?M.rust:M.glaze)).quad(a,b,c,d,[a[0],11,0]);
    }
  }
  for(const panel of panels)stroke(k,sample(12,t=>pt(panel,t)),1.35,M.reed);
  k.box(-14,-6,30,12,8,5,M.darkwood);
  const end=panels.at(-1);
  for(let j=0;j<10;j++) k.m(M.night).tri(pt(end,j/10),pt(end,(j+1)/10),[15,11,0],[14,11,0]);
  for(const z of [-4,0,4])k.box(15,z,1,1.1,9,7,M.woodGold);
  const posts=[[-10,7,17],[12,7,16.4],[-11,14,13.5],[10,14,12.9]];
  for(const [x,z,y] of posts)k.cyl(x,z,1,7,y-7,6,M.root);
  k.m(M.lime).quad([-10,17,7],[12,16.4,7],[10,12.9,14],[-11,13.5,14],[0,8,8]);
  const sheet=[[-14,21.5,4],[-5,22,4],[-5.5,17.3,9],[-8,16.8,9.1],[-10,15.2,10],[-14.5,17.1,8.9]];
  for(let j=1;j<sheet.length-1;j++) k.m(M.bolt).tri(sheet[0],sheet[j],sheet[j+1],[-9,11,0]);
  for(const off of [1.5,4,6.5])stroke(k,[[-14+off,21.7,4.1],[-14+off,17.4,8.8]],.85,M.iron);
  k.box(-4,10,8,2,8,2,M.darkwood);baskets(k,5,8,8);urn(k,-11,8,8,.75);
}
export function waterCart(k) {
  k.cylZ(-4,4,0,2.8,.6,6,M.darkwood);
  for(const z of [-3.7,3.2]){
    k.cylZ(z,z+.8,0,2.9,2.7,8,M.darkwood);
    k.cylZ(z-.1,z+1.1,0,2.9,1.7,8,M.woodGold);
  }
  k.box(-4.8,-2.8,9.6,5.6,3,1,M.wood);
  for(const z of [-2.3,2.3])stroke(k,[[3,4,z],[9,5.6,z]],1,M.darkwood);
  urn(k,-2,0,4,.65);urn(k,1.8,-.1,4,.48);
}
export function landing(k) {
  pontoon(k,-14,-11,29,23,7);
  for(const x of [-10,10]){
    k.cyl(x,-8,1.4,1,23,6,M.darkwood);
    k.cyl(x,-8,1.63,3.3,1.5,6,M.chalk);
    k.cyl(x,-8,1.25,22.3,2,6,M.glaze);
  }
  k.cable([-10,22,-8],[10,22,-8],{sag:2,width:1,material:M.reed});
  for(const [x,y] of [[-6,20.9],[-1,20],[4,20.3]]){
    k.m(M.lime).tri([x,y,-8],[x+3,y-.15,-8],[x+.6,y-4.7,-8],[x,y,-9]);
  }
  k.box(-10,6,8,2.4,8,2.9,M.woodGold);
  k.ladder(11,7,0,9,3.3,M.root,{rung:M.reed,step:2.6});
  for(const x of [7,12])k.cyl(x,10,1.2,7.6,2.3,6,M.darkwood);
}

export function reliefSkiff(k) {
  skiff(k);
  k.cyl(0,0,.85,1,24,6,M.darkwood);
  const head=[0,24,0], tack=[1,7,.3], clew=[-13,8,-1.2], belly=[-4.3,14,1.5];
  const bandA=[-5.3,17.4,-.5],bandB=[-10.7,10.8,-1];
  k.m(M.chalk).tri(head,bandA,belly,[0,13,-3]);
  k.m(M.lime).tri(bandA,bandB,belly,[0,13,-3]);
  k.m(M.reed).tri(bandB,clew,belly,[0,13,-3]);
  k.m(M.chalk).tri(head,belly,tack,[0,13,-3]);
  k.m(M.reed).tri(clew,tack,belly,[0,13,-3]);
  k.ribbon(clew,head,1.05,M.darkwood);k.ribbon(tack,clew,.95,M.wood);
  k.cable(head,[12,2,0],{sag:.8,width:.85,material:M.reed});
  k.cable(clew,[-14,3,-2],{sag:1,width:.8,material:M.darkwood});
}

export function drownedStop(k) {
  // An obsolete platform marker and a stair tread disappearing beneath the waterline.
  for(const x of [-6,5])k.box(x,-1.6,1.4,2,-1,22,M.oldStone);
  k.box(-9,-2,18,2.8,13,8,M.night);
  k.box(-9,-2.1,18,3,20.3,1.4,M.oldStone);
  k.wallZ(1, -6,-1,16,18,M.chalk,1,.2);
  k.wallZ(1,1,6,16,17,M.woodGold,1,.2);
  k.stairs(-4.5,-4,8,5,.95,2.2,M.oldStone,{descending:true,baseY:-2.1});
  k.railing([[-4,-4,2.6],[-4,6,-1.5]],{m:M.root,rails:[.9],h:3.5,step:5,thick:.85});
}
