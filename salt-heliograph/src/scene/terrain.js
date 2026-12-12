import { mulberry32 } from '../core/kit.js';
import { M } from '../theme/palette.js';
import { floorPolygon, point, ground, prism } from './geometry.js';

const channel = [[-302,20],[-241,22],[-184,24],[-145,28],[-115,20],[-80,28],[-65,32],[-43,30],[-23,39],[13,45],[30,48],[45,50],[63,62],[94,65],[126,76],[148,72],[179,79],[208,91],[244,91],[302,103]];
function faultAt(u) {
  const i=channel.findIndex(([p])=>p>=u);
  if(i<=0) return channel[i===0?0:channel.length-1][1];
  const [a,v]=channel[i-1], [b,w]=channel[i];
  return v+(w-v)*(u-a)/(b-a);
}
const runWidth = u => 12 + 3*Math.sin(u/27) + 3*Math.cos(u/17);

function cut(poly,a,b,c) {
  const result=[];
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length];
    const dp=p[0]*a+p[1]*b-c, dq=q[0]*a+q[1]*b-c;
    if(dp<=0) result.push(p);
    if((dp<0)!==(dq<0)) {
      const t=dp/(dp-dq);
      result.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);
    }
  }
  return result;
}

// Voronoi shrinkage cells share the same construction for the in-world tile and its plate.
function panCells(k, cx, cv, width, depth, columns, rows, seed, allowed, y=0) {
  const rnd=mulberry32(seed), points=[], sx=width/columns, sv=depth/rows;
  const x0=cx-width/2, v0=cv-depth/2;
  for(let j=-1;j<=rows;j++) for(let i=-1;i<=columns;i++) {
    points.push([x0+(i+.5+(rnd()-.5)*.92)*sx,v0+(j+.5+(rnd()-.5)*.88)*sv]);
  }
  for(const [u,v] of points) {
    if(!allowed(u,v)) continue;
    let poly=[[x0,v0],[x0+width,v0],[x0+width,v0+depth],[x0,v0+depth]];
    for(const [a,b] of points) {
      if((u===a && v===b)|| Math.abs(a-u)>sx*3 || Math.abs(b-v)>sv*3) continue;
      poly=cut(poly,a-u,b-v,(a*a+b*b-u*u-v*v)/2);
      if(!poly.length) break;
    }
    if(poly.length<3) continue;
    const shrink=.986-rnd()*.036;
    const cell=poly.map(([a,b])=>[u+(a-u)*shrink,v+(b-v)*shrink]);
    floorPolygon(k,cell,y+.11,rnd()<.25?M.shell:M.dust);
    if(rnd()<.26 && cell.length>3) {
      const [a,b,c]=cell;
      const rim=[a,b,[b[0]*.75+c[0]*.25,b[1]*.75+c[1]*.25]];
      rim.push([(a[0]+u*.11)/1.11,(a[1]+v*.11)/1.11]);
      floorPolygon(k,rim,y+.22,M.chalk);
    }
  }
}

export function crustTile(k,x,z) {
  const u=x-z,v=(x+z)/2;
  const contour=[[-12,-12],[12,-12],[12,12],[-12,12]].map(([a,b])=>[x+a,z+b]);
  prism(k,contour,0,3,M.fossil,M.fossil);
  // The rhombus is divided at its own edges, enabling a 24 × 24 Kit-grid tile.
  const tile=[[u,v-12],[u+24,v],[u,v+12],[u-24,v]];
  const seeds=[[u-9,v-2],[u+1,v-6],[u+9,v-1],[u+4,v+5],[u-6,v+5]];
  for(const [a,b] of seeds){
    let cell=tile;
    for(const [c,d] of seeds) if(a!==c||b!==d) cell=cut(cell,c-a,d-b,(c*c+d*d-a*a-b*b)/2);
    if(cell.length) floorPolygon(k,cell.map(([c,d])=>[a+(c-a)*.91,b+(d-b)*.91]),.09,M.chalk);
  }
}
export function ledge(k,x,z) {
  const contour=[[-10,-7],[5,-9],[12,-4],[8,5],[-1,9],[-12,3]].map(([a,b])=>[x+a,z+b]);
  const expand=(s)=>contour.map(([a,b])=>[x+(a-x)*s,z+(b-z)*s]);
  prism(k,expand(1.08),2.4,3,M.fossil);
  prism(k,expand(1.01),3.7,1.4,M.halite);
  prism(k,expand(.98),5.9,2.3,M.sand);
  prism(k,expand(1.03),7.1,1.25,M.chalk);
  k.rock(x-1,7.4,z+1,4,.9,2.8,M.halite,59);
}
export function saltGrass(k,x,z) {
  const rnd=mulberry32(37);
  for(const [ox,oz,s] of [[0,0,1],[4,1,.7],[-2,3,.6]]){
    const a=x+ox,b=z+oz;
    k.rock(a,.4,b,s*3,.9,s*2,M.sage,62);
    for(let j=0;j<7;j++){
      const angle=j*2.4,dx=Math.cos(angle)*s*3.9,dz=Math.sin(angle)*s*2.9,h=(3+rnd()*4)*s;
      k.ribbon([a,0,b],[a+dx,h,b+dz],1.2,j%3===0?M.grass:M.moss);
      if(j===0||j===4) k.ribbon([a+dx,h,b+dz],[a+dx+.7,h+2*s,b+dz],1.8,M.sage);
    }
  }
}
export function landscape(k){
  const left=-302,right=302;
  floorPolygon(k,[[left,-88],[right,-88],[right,218],[left,218]],-9,M.sand);
  const strata=(u,top,lo,hi,mat)=>{
    const j=channel.findIndex(([a])=>a===u),[b,vb]=channel[j+1];
    const v=top(u), w=top(b);
    const p0=point(u,v,hi),p1=point(b,w,hi),p2=point(b,w,lo),p3=point(u,v,lo);
    k.m(mat).quad(p0,p1,p2,p3,point((u+b)/2,(v+w)/2-9,(hi+lo)/2));
  };
  for(let i=0;i<channel.length-1;i++){
    const [u,v]=channel[i],[b,w]=channel[i+1];
    const g=runWidth(u),h=runWidth(b);
    floorPolygon(k,[[u,-85],[b,-85],[b,w],[u,v]],0,M.shell);
    floorPolygon(k,[[u,v+g],[b,w+h],[b,218],[u,218]],-.5,M.sand);
    floorPolygon(k,[[u,v+1],[b,w+1],[b,w+h],[u,v+g]],-5.4,M.brine);
    floorPolygon(k,[[u,v+3.3],[b,w+3.5],[b,w+5],[u,v+5.4]],-5.1,M.brineLight);
    floorPolygon(k,[[u,v-3],[b,w-2.3],[b,w],[u,v]],.05,M.chalk);
    strata(u,faultAt,-2.3,0,M.halite);
    strata(u,faultAt,-3.6,-2.3,M.fossil);
    strata(u,faultAt,-5.6,-3.6,M.shell);
    floorPolygon(k,[[u,v+g],[b,w+h],[b,w+h+2],[u,v+g+3]],-.32,M.halite);
  }
  panCells(k,0,-13,490,138,23,16,144,(u,v)=>v<faultAt(u)-12 &&
    (v< -56+5*Math.sin(u/34) || Math.abs(u+145+(v+11)*.8)<42 || Math.abs(u-116-(v-2)*.7)<72));
  panCells(k,0,112,490,148,23,16,145,(u,v)=>v>faultAt(u)+runWidth(u)+12,-.45);
  // Wind-polished salt bands narrow toward the evaporating horizon.
  const rnd=mulberry32(74);
  for(let i=0;i<37;i++){
    const u=-244+i%12*44+rnd()*15, v=-78+Math.floor(i/12)*5+rnd()*2, len=19+rnd()*50;
    floorPolygon(k,[[u,v],[u+len*.66,v-.4],[u+len,v+.5],[u+len*.21,v+1.4]],.32,i%4?M.chalk:M.dust);
  }
  for(const [u,v] of [[-141,41],[-164,46],[160,99],[180,100],[-191,8],[97,88],[85,93]]){
    const [x,z]=ground(u,v);
    if(u===-141||u===160||u===-191) ledge(k,x,z);
    else saltGrass(k,x,z);
  }
  for(const [u,v] of [[-182,49],[-174,45],[-160,47],[-124,47],[131,105],[119,99],[166,111],[107,92],[-202,14],[-89,56]])
    saltGrass(k,...ground(u,v));
}
export function distance(k) {
  const ridges=[
    [[-269,-84],[-244,-88],[-239,-92],[-218,-92],[-210,-89],[-189,-88],[-173,-84],[-144,-83],[-128,-81]],
    [[12,-83],[37,-86],[64,-89],[86,-88],[96,-90],[116,-91],[137,-87],[163,-86],[170,-83]],
    [[116,-83],[134,-86],[146,-91],[156,-93],[181,-93],[187,-96],[201,-96],[212,-92],[239,-92],[249,-86],[260,-83]]
  ];
  for(const ridge of ridges){
    for(let i=1;i<ridge.length;i++){
      const [u,a]=ridge[i-1],[v,b]=ridge[i];
      floorPolygon(k,[[u,a],[v,b],[v,-80],[u,-80]],0,M.farSalt);
      if(b<a-2) floorPolygon(k,[[u,a],[v,b],[v+4,-80],[u+2,-81]],.1,M.distant);
    }
  }
  // Surviving deck spans from the pre-evaporation port stand behind the salt horizon.
  for(const [u,v,dh] of [[-232,-82,13],[-210,-82,13],[-188,-82,13],[-166,-82,11]]){
    const [x,z]=ground(u,v);
    k.ribbon([x,0,z],point(u+1,v,dh),1.8,M.distant);
    k.ribbon(point(u-3,v,dh-1),point(u+3,v,dh-1),1.8,M.distant);
    if(u<-190)k.ribbon(point(u,v,dh),point(u+22,v,dh),2,M.distant);
    if(u===-188)k.ribbon(point(u,v,dh),point(u+13,v,dh-3),1.8,M.distant);
  }
  for(const [u,v,h] of [[93,-84,8],[109,-84,5],[-149,-84,5]]){
    const [x,z]=ground(u,v);
    k.vq(x,z,1.15,0,h,M.distant);
    k.ribbon(point(u-2,v,h-1.5),point(u+3,v,h-1.5),1,M.distant);
  }
}

// The salt pan uses layered mesh sections and polygonal crust.
export const paintGround = null;

// Collapsed roof of the buried brine gallery. A raised hinge on the intact bank reveals three strata.
// The shaft face and hanging optical trunk pass in front of the dropped slab.
export function subsidence(k,x,z) {
  const offU=x-z,offV=(x+z)/2;
  const P=(u,v,h)=>point(offU+u,offV+v,h);
  const cut=[[-54,-36,0,0],[-45,-30,2,1],[-31,-21,6,3],[-23,-12,8,5],[-15,-12,8,6],[-4,-6,11,8],[2,1,13,9],[18,5,10,6],[21,11,11,4],[38,18,8,3],[43,25,5,2],[59,31,2,1],[68,38,0,0]];
  for(let i=1;i<cut.length;i++) {
    const [u,v,w,h]=cut[i-1],[a,b,q,j]=cut[i];
    const ref=P((u+a)/2,(v+b)/2-25,0);
    // Width fractions follow both bank contours. A moist grey ledge steps down into a thin brine ribbon.
    function band(from,to,y,mat){
      k.m(mat).quad(P(u,v+w*from,y),P(a,b+q*from,y),P(a,b+q*to,y),P(u,v+w*to,y),P(u,v,-2));
    }
    band(-1,1,.71,M.innerMud);
    band(-1,-.60,.75,M.deepMud);
    band(-.49,-.16,.78,M.brineDark);
    band(-.27,-.17,.81,M.brineLight);
    band(.57,1,.79,M.fossil);
    k.m(M.fossil).quad(P(u,v-w+.5,1.2),P(a,b-q+.5,1.2),P(a,b-q+.5,1.2+j*.60),P(u,v-w+.5,1.2+h*.60),ref);
    k.m(M.primer).quad(P(u,v-w+.5,1.2+h*.60),P(a,b-q+.5,1.2+j*.60),P(a,b-q+.5,1.2+j*.80),P(u,v-w+.5,1.2+h*.80),ref);
    k.m(M.chalk).quad(P(u,v-w+.5,1.2+h*.80),P(a,b-q+.5,1.2+j*.80),P(a,b-q+.5,1.2+j),P(u,v-w+.5,1.2+h),ref);
    k.m(i%3===0?M.sand:M.shell).quad(P(u,v-w-9,.65),P(a,b-q-9,.65),P(a,b-q+.5,1.2+j),P(u,v-w+.5,1.2+h),P(u,v,-4));
    k.m(M.halite).quad(P(u,v+w,.9),P(a,b+q,.9),P(a,b+q+2.6,1.9),P(u,v+w+2.5,1.9),P(u,v,-1));
    if(i===5||i===7||i===9) {
      k.m(M.sand).tri(P(u,v+w,1.2),P(a,b+q,1.3),P(a-5,b+q-5,1.7),P(u,v,-2));
    }
  }
  // Calved blocks preserve their top crust. Their sun-facing cut faces are visible inside the sag.
  for(const [u,v,w,h] of [[-26,-11,11,2.8],[-9,-6,12,3.4],[11,6,14,3.2],[28,12,8,2.2],[39,19,8,1.8]]){
    const footprint=[[-w/2,-1.7],[w*.1,-2.6],[w*.5,-.9],[w*.38,1.9],[-w*.33,2.6]];
    const top=footprint.map(([a,b])=>P(u+a,v+b,h+a*.075));
    const inside=P(u,v,h-.65);
    k.m(M.shell);for(let i=1;i<top.length-1;i++)k.tri(top[0],top[i],top[i+1],inside);
    for(let i=0;i<5;i++){
      const j=(i+1)%5,a=top[i],b=top[j];
      k.m(M.primer).quad(a,b,[b[0],.8,b[2]],[a[0],.8,a[2]],inside);
    }
  }
  k.cable(P(-21,-22,8.3),P(18,12,9),{sag:6,width:1.25,material:M.primer});
}
