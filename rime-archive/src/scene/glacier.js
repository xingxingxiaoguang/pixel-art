import { M } from '../theme/palette.js';
import { screenGround as S, face, poly, ribbon } from './geometry.js';
import { mulberry32 } from '../core/kit.js';

const limit=390;
const lip = s=>35-.094*s+5.4*Math.sin((s+30)/29)+2.1*Math.sin(s/9)+1.5*Math.cos(s/4.9);
const fissure = s=>33+7*Math.cos((s-48)/58)+3*Math.sin(s/8.5);
const shelf = (s,near)=>near?lip(s)+fissure(s):lip(s);
function stretch(k,pts,mat,y=0) { face(k,pts.map(([s,t])=>S(s,t,y)),mat); }
export function ground(k) {
  const points=[];
  const rand=mulberry32(92);
  for(let s=-limit;s<limit;s+=9+Math.floor(rand()*9)) points.push(s);
  points.push(limit);
  for(const near of [false,true]) {
    for(let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i],ta=shelf(a,near),tb=shelf(b,near);
      stretch(k,[[a,near?230:-70],[b,near?230:-70],[b,tb],[a,ta]],M.snow);
      for(const [yt,yb,mt] of [
        [0,-1.5,M.chalk],[-1.5,-5,M.glassIce],[-5,-12,M.ice],[-12,-21,M.glacier],[-21,-45,M.blue]
      ]) {
        const at=(s,t,y)=>S(s,t+(near?-1:1)*(-y*.08),y);
        const ref=S(a,ta+(near?8:-8),yt-3);
        k.m(mt).quad(at(a,ta,yt),at(b,tb,yt),at(b,tb,yb),at(a,ta,yb),ref);
      }
      if(!near) {
        const y=-4-rand()*5;
        const wall=(f,h)=>S(a+(b-a)*f,ta+(tb-ta)*f+(-h)*.08+.11,h);
        poly(k,[wall(.03,y),wall(.81,y-.1),wall(.55,y-1.4),wall(.07,y-1)],i%3?M.glassIce:M.glacier,S(a,ta-3,-4));
        if(i%3!==0) poly(k,[wall(.16,-1.8),wall(.47,-1.9),wall(.29,-9.8),wall(.24,-11.7)],M.glassIce,S(a,ta-4,-6));
      }
      if(near) {
        const inward=.85+(i%4)*.14;
        stretch(k,[[a,ta],[b,tb],[b,tb+inward],[a,ta+1.35]],M.ice,.17);
        if(i%3===0) stretch(k,[[a+1,ta+inward+.5],[b-1,tb+inward+.5],[b-5,tb+inward+2],[a+2,ta+3.4]],M.wind,.19);
      }
      if(i%4===0) stretch(k,[[a,ta],[b,tb],[b-2,tb+(near?2:-2)],[a+3,ta+(near?3:-2)]],M.wind,.11);
    }
  }
  stretch(k,[[-limit,-70],[limit,-70],[limit,230],[-limit,230]],M.water,-16.8);
  // Chipped plates and drifting fragments sit inside open water beneath the scarps.
  for(let i=0;i<44;i++) {
    const s=-300+rand()*600,t=lip(s)+rand()*fissure(s),w=4+rand()*13;
    stretch(k,[[s-w,t],[s-w/3,t-1.7],[s+w,t-1],[s+w*.4,t+1.2],[s-w*.75,t+2]],i%5?M.waterLight:M.ice,-16.64);
  }
  for(let i=0;i<158;i++) {
    const s=-282+rand()*564,t=-67+rand()*231,len=4+rand()*20;
    if(t>lip(s)-7&&t<lip(s)+fissure(s)+5) continue;
    const fat=rand()>.8?1.8:.75;
    stretch(k,[[s,t],[s+len*.32,t-.35],[s+len,t+.4],[s+len*.4,t+fat]],i%5?M.wind:M.chalk,.07+i*.0001);
  }
  // Wind-scoured ice plates and branching cracks are broad designed marks.
  const patches=[
    [[-184,91],[-167,85],[-148,87],[-131,84],[-121,86],[-149,91],[-163,90]],
    [[-158,-24],[-150,-30],[-134,-28],[-115,-32],[-107,-30],[-129,-24],[-144,-25]],
    [[7,7],[21,2],[38,3],[50,0],[58,.6],[39,6],[28,5],[17,7]],
    [[93,103],[114,97],[128,98],[137,97],[135,99],[115,102]]
  ];
  for(const patch of patches) stretch(k,patch,M.wind,.27);
  for(const points of [
    [[-173,90],[-166,87],[-155,88],[-152,87],[-156,90],[-162,90]],
    [[-154,-28],[-144,-31],[-133,-29],[-121,-30],[-127,-27],[-139,-27]],
    [[10,6],[20,3],[31,4],[36,4],[29,5.2],[19,4.7]]
  ]) stretch(k,points,M.glacier,.31);
  const cracks=[
    [[-210,13],[-179,7],[-147,9],[-138,3],[-126,2]],
    [[-171,7],[-164,1],[-151,-1]],
    [[-166,72],[-136,73],[-111,66],[-94,67],[-77,58]],
    [[-113,66],[-117,60],[-102,54]],
    [[121,64],[141,63],[154,58],[175,60],[199,51]],
    [[166,-26],[148,-24],[132,-27],[107,-25]],
    [[45,102],[69,99],[88,101],[111,94],[126,95]],
    [[-75,-48],[-45,-48],[-36,-52],[-8,-51]]
  ];
  for(const path of cracks) for(let i=1;i<path.length;i++) {
    const [a,b]=path[i-1],[c,d]=path[i];
    stretch(k,[[a,b],[c,d],[c-1,d+.6],[a+1,b+1.1]],M.glacier,.14);
  }
}
export function distance(k) {
  const backdrop=(u,t,v)=>S(u,v,v-t);
  const silhouette=(ridge,depth,base,mat)=>{
    for(let i=1;i<ridge.length;i++) {
      const [a,b]=ridge[i-1],[c,d]=ridge[i];
      poly(k,[[a,base],[a,b],[c,d],[c,base]].map(([s,t])=>backdrop(s,t,depth)),mat,S(a,depth-10));
    }
  };
  const far=[[-390,-78],[-277,-84],[-237,-102],[-221,-99],[-197,-111],[-188,-108],[-160,-102],[-140,-104],[-116,-91],[-85,-94],[-63,-89],[-43,-91],[-31,-88],[-3,-94],[12,-103],[28,-101],[47,-112],[58,-110],[78,-100],[96,-105],[116,-98],[146,-93],[191,-97],[222,-104],[260,-88],[390,-78]];
  silhouette(far,-111,-68,M.skyfar);
  const near=[[-390,-72],[-252,-79],[-226,-86],[-196,-81],[-166,-84],[-151,-78],[-118,-88],[-95,-89],[-79,-82],[-50,-84],[-21,-80],[14,-87],[38,-84],[62,-88],[89,-83],[109,-86],[136,-82],[161,-89],[192,-94],[214,-89],[239,-82],[282,-87],[390,-71]];
  silhouette(near,-100,-68,M.skymid);
  for(let i=1;i<far.length-1;i++) if(far[i][1]<far[i-1][1]&&far[i][1]<far[i+1][1]) {
    const [s,t]=far[i];
    poly(k,[[s-11,t+5],[s,t],[s+6,t+2],[s+13,t+8],[s+3,t+4],[s-1,t+7],[s-2,t+3]].map(([u,y])=>backdrop(u,y,-110)),M.skysnow,S(s,-117));
  }
  const line=(a,b,c,d,tint)=>poly(k,[[a,b],[c,b],[c-5,d],[a+3,d]].map(([s,t])=>backdrop(s,t,-116)),tint,S(a,-122));
  const sun=[];
  for(let i=0;i<48;i++) sun.push(backdrop(122+11*Math.cos(i*Math.PI/24),-109+11*Math.sin(i*Math.PI/24),-118));
  poly(k,sun,M.sun,S(125,-124));
  for(const [a,b,c,d] of [[-217,-113,-152,-111],[-145,-113,-114,-112],[-110,-101,-72,-100],[81,-107,143,-106],[102,-104,169,-103],[14,-120,47,-119]]) line(a,b,c,d,M.cloud);
  // Distant snow shelves overlap in long, wind-cut wedges; their contour varies along the horizon.
  const bank=[[-390,-72],[-270,-74],[-230,-70],[-207,-75],[-182,-73],[-136,-77],[-112,-72],[-84,-75],[-53,-73],[-24,-77],[16,-72],[37,-75],[71,-71],[100,-73],[133,-70],[162,-76],[182,-75],[222,-72],[390,-73]];
  for(let i=1;i<bank.length;i++){
    const [a,b]=bank[i-1],[c,d]=bank[i];
    stretch(k,[[a,b],[c,d],[c,-68],[a,-68]],i%3?M.wind:M.glassIce,.12);
    stretch(k,[[a,b],[c,d],[c-3,d+.8],[a+6,b+1.2]],M.snow,.2);
  }
  for(const [a,b,c,d] of [[-228,-65,-164,-63],[-169,-62,-110,-61],[-81,-66,-18,-64],[-25,-59,20,-58],[36,-67,85,-65],[65,-62,123,-61],[100,-66,161,-65],[175,-60,222,-58]]) {
    stretch(k,[[a,b],[c-8,b-.5],[c,d],[a+16,d-.3]],M.wind,.22);
  }
}
export function iceBlock(k) {
  const contour=[[-12,-6],[-5,-10],[8,-7],[13,0],[9,6],[-3,9],[-11,5]];
  const c=[0,4,0];
  for(let i=0;i<contour.length;i++) {
    const a=contour[i],b=contour[(i+1)%contour.length];
    const p=(v,y,n=1)=>[v[0]*n,y,v[1]*n];
    const h=v=>7+.08*v[0]+.12*v[1];
    for(const [low,high,mat] of [[0,2,M.glacier],[2,4,M.ice],[4,5,M.glassIce]]) k.m(mat).quad(p(a,low),p(b,low),p(b,high),p(a,high),c);
    k.m(M.ice).quad(p(a,5),p(b,5),p(b,h(b),.97),p(a,h(a),.97),c);
    k.m(M.snow).tri(p(a,h(a),.97),p(b,h(b),.97),[0,8.1,0],c);
  }
}
export function snowTile(k){
  k.box(-8,-8,16,16,-2,2,M.glassIce);
  k.flat(-8,-8,16,16,0,M.snow);
  face(k,[[-7,.12,3],[-2,.12,1],[4,.12,0],[6,.12,.5],[-3,.12,2.5]],M.wind);
}
export function lichen(k) {
  for(const [x,z,r,seed] of [[0,0,3.6,45],[3,1,2.4,7],[-2,-2,2.1,22]]) k.rock(x,.5,z,r,1.9,r*.7,M.metal,seed);
  for(const [x,z,r] of [[-1,-.4,1.6],[2,1,1.3],[-2,-1.8,.8]]) k.rock(x,1.45,z,r,.74,r,M.lichen,46);
  for(const [x,z,h] of [[3,1,3],[4,.6,4.3],[4.8,.5,2.8],[-3,-.8,2.5]]) ribbon(k,[x,0,z],[x+1.1,h,z],1,M.moss);
}

// Pressure from the far shelf drives these clear plates up through the snow.
export function pressureRidge(k) {
  for(const [x,z,w,d,h] of [[-6,1,10,5,15],[4,-2,9,5.3,20],[10,4,7,4,10],[-12,5,7,4,7]]) {
    const p=(dx,dy,dz)=>[x+dx,dy,z+dz];
    const base=[p(-w,0,-d),p(w*.65,0,-d*.8),p(w,0,d*.6),p(-w*.76,0,d)];
    const peak=[p(-w*.62,h*.8,-d*.3),p(w*.41,h,-d*.17),p(w*.65,h*.72,d*.14),p(-w*.47,h*.6,d*.24)];
    const center=p(0,3,0);
    for(let i=0;i<4;i++) k.m([M.glacier,M.glassIce,M.ice,M.glacier][i]).quad(base[i],base[(i+1)%4],peak[(i+1)%4],peak[i],center);
    k.m(M.snow).quad(...peak,center);
    const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
    for(const [bottom,top] of [[.23,.31],[.68,.73]]) {
      const quad=[blend(base[2],peak[2],bottom),blend(base[3],peak[3],bottom+.03),blend(base[3],peak[3],top+.03),blend(base[2],peak[2],top)];
      quad.forEach(v=>v[2]+=.1);
      k.m(M.glassIce).quad(...quad,center);
    }
  }
}

// Spindrift lodges against the upwind wall. The steep lee lip hides the lower courses, and
// the outer swash tapers into a low, asymmetric tongue rather than making a display plinth.
export function drift(k,x=0,z=0,length=30,depth=18,height=8) {
  const stations=[[-.5,.22,.04],[-.36,.75,.46],[-.13,1,.96],[.12,.87,1],[.35,.48,.51],[.53,.15,.025]];
  const row=([u,d,h])=>[[x+u*length,0,z-depth*d*.45],[x+u*length+1.9,height*h,z-depth*d*.17],[x+u*length+3.4,height*h*.66,z+depth*d*.08],[x+u*length+4.5,.08,z+depth*d*.63]];
  for(let i=1;i<stations.length;i++){
    const a=row(stations[i-1]),b=row(stations[i]);
    for(let j=0;j<3;j++) k.m([M.ice,M.wind,M.snow][j]).quad(a[j],b[j],b[j+1],a[j+1],[x,-3,z]);
  }
}
export function tornSleeve(k){
  // Fibrous foil lining is visible between the two cuffs; the conductor doubles back under the snow.
  k.cylX(-9,-2,2.2,0,2.2,9,M.corrosion);
  k.cylX(-8,-6.3,2.2,0,2.6,9,M.patina);
  k.cylX(3,8,1.9,.6,1.9,9,M.oxide);
  k.cylX(5,6,1.9,.6,2.2,9,M.patina);
  for(const [a,b] of [[[0,1.4,-1],[3.5,3,.6]],[[-2,2,-.2],[0,1.4,-1]],[[8,1.7,1.2],[13,.7,3.4]]]) ribbon(k,a,b,1.15,M.black);
  poly(k,[[-1.8,2.6,.5],[1,2,2],[4.2,.6,5],[1.5,.6,4.3]],M.insulation,[0,0,0]);
}
