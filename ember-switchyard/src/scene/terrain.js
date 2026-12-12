import {F_EMIT,F_NOLINE,mulberry32} from '../core/kit.js';
import {M} from '../theme/palette.js';

export const paintGround = null; // The ravine is cut from mesh strata.

import { groundPoint } from '../core/framing.js';
export { groundPoint };
const plate=(k,ring,mat,ref)=>{k.m(mat);for(let i=1;i<ring.length-1;i++)k.tri(ring[0],ring[i],ring[i+1],ref);};
const coord=(s,v,t)=>groundPoint(s,t,t-v);
function silhouette(k,points,base,t,m){
  for(let i=1;i<points.length;i++){
    const [a,u]=points[i-1],[b,v]=points[i];
    k.m(m).quad(coord(a,u,t),coord(b,v,t),coord(b,base,t),coord(a,base,t),coord((a+b)/2,base,t-3));
  }
}
function face(k,points,t,m){plate(k,points.map(([s,v])=>coord(s,v,t)),m,coord(points[0][0],points[0][1],t-1));}
function hill(k,t,outline,base,mat){silhouette(k,outline,base,t,mat);}
export function landscape(k){
  k.f(F_EMIT|F_NOLINE);
  // The low solar disc sits behind two wind-sheared veils of ash.
  const sun=[-120,-125], n=64;
  const disk=(rx,ry,t,m)=>{const pts=Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n; return [sun[0]+rx*Math.cos(a),sun[1]+ry*Math.sin(a)];});
    face(k,pts,t,m);};
  disk(39,39,-312,M.halo);disk(32,32,-311,M.sun);
  const rnd=mulberry32(9902);
  for(const [cx,v,len,h] of [[-182,-149,150,5],[-133,-114,100,4],[15,-146,97,4],[147,-133,133,7],[-214,-92,97,4],[190,-105,75,3],[-10,-168,105,4]]){
    face(k,[[cx-len/2,v+h],[cx-len*.36,v+1],[cx-len*.14,v+1],[cx-len*.11,v],[cx+len*.18,v],[cx+len*.27,v+2],[cx+len/2,v+2.5],[cx+len*.26,v+h]],-306,M.plume);
  }
  const distant=[[-320,-84],[-264,-91],[-238,-104],[-213,-98],[-193,-103],[-177,-122],[-168,-119],[-142,-94],[-119,-85],[-94,-91],[-65,-82],[-44,-88],[-25,-99],[6,-103],[26,-119],[39,-113],[51,-129],[61,-124],[88,-99],[114,-92],[145,-102],[162,-98],[184,-117],[207,-145],[222,-132],[238,-137],[265,-107],[325,-87]];
  hill(k,-260,distant,15,M.ridge);
  for(let i=1;i<distant.length-1;i++){
    const [x,v]=distant[i];
    if(v<distant[i-1][1] && v<=distant[i+1][1]){
      face(k,[[x,v],[x+8,v+13],[x+12,v+15],[x+31,v+35],[x+7,v+22],[x+11,v+28],[x-5,v+16]],-259,M.ridgeShade);
      face(k,[[x-1,v+1],[x-4,v+9],[x-13,v+17],[x-10,v+11]],-258.9,M.ridgeLit);
    }
  }
  // The foundations of an older district now sit below the pumice shelf.
  // A broken cooling halo and its fallen feeder establish the former industrial scale.
  const ruin=(a,b,w,m=M.farIron,t=-239)=>k.ribbon(coord(...a,t),coord(...b,t),w,m);
  const axis=[-70,-91], tilt=-.28;
  const ringPoint=(radius,angle)=>{
    const u=Math.cos(angle)*radius, v=Math.sin(angle)*radius;
    return [axis[0]+u*.77+v*tilt,axis[1]+v*.87];
  };
  for(let j=0;j<30;j++){
    if(j>=18&&j<23)continue;
    const a=j*Math.PI/15,b=(j+1)*Math.PI/15;
    ruin(ringPoint(21,a),ringPoint(21,b),3.1,M.ridgeShade);
    ruin(ringPoint(16,a),ringPoint(16,b),1.6,M.ridgeShade);
    if(j%3===0)ruin(ringPoint(17,a),ringPoint(21,a),1.7,M.ridgeShade);
  }
  for(const j of [3,11,16,25,29]){
    const a=j*Math.PI/15;
    ruin(ringPoint(4.4,a),ringPoint(15.5,a),2,M.ridgeShade);
  }
  ruin([-86,-62],[-72,-92],4.2,M.ridgeShade);
  ruin([-58,-64],[-69,-89],2.7,M.ridgeShade);
  ruin([-105,-76],[-82,-78],3.2,M.ridgeShade);
  ruin([-105,-74],[-91,-72],1.4,M.ridgeShade);
  ruin([-55,-79],[-41,-71],2.6,M.ridgeShade);
  // The intact base survived as three concrete abutments below the broken head.
  for(const [s,v,h] of [[-98,-72,8],[-88,-73,10],[-48,-71,7]]){
    face(k,[[s-2,v],[s+2,v],[s+4,v+h],[s-3,v+h]],-238,M.ridgeShade);
  }
  const mid=[[-320,-53],[-264,-72],[-238,-68],[-212,-73],[-179,-84],[-157,-75],[-137,-71],[-112,-62],[-89,-66],[-73,-59],[-41,-64],[-22,-73],[12,-61],[33,-63],[52,-74],[78,-68],[103,-79],[121,-83],[144,-74],[173,-87],[187,-96],[209,-89],[226,-80],[252,-83],[287,-71],[320,-79]];
  hill(k,-230,mid,14,M.midhill);
  for(let i=1;i<mid.length-1;i++){
    const [s,v]=mid[i];if(i%2===0)face(k,[[s,v+2],[s+11,v+5],[s+27,v+17],[s+13,v+12],[s+17,v+16],[s+4,v+9]],-229,M.midcut);
  }
  // Silhouetted dead feeders on the far saddle establish the direction of supply.
  const posts=[[-229,-72,23],[-196,-77,19],[-156,-74,13],[-118,-64,10]];
  for(let i=0;i<posts.length;i++){
    const [s,v,h]=posts[i];
    const line=(a,b,w)=>k.ribbon(coord(...a,-225),coord(...b,-225),w,M.farIron);
    line([s-3,v+1],[s,v-h],1.2);line([s+2,v+1],[s,v-h],1);
    line([s-5,v-h+3],[s+4,v-h+3],1);
    if(i){const [ps,pv,ph]=posts[i-1];const a=[ps,pv-ph+3],b=[s,v-h+3],c=[(ps+s)/2,(a[1]+b[1])/2+3.5];line(a,c,1);line(c,b,1);}
  }
  // Dust ribbons follow the valley between the two ridges.
  for(let i=0;i<19;i++){
    const x=-265+rnd()*520,v=-60+rnd()*19,l=6+rnd()*21;
    face(k,[[x,v],[x+l*.8,v-1.5],[x+l,v-1],[x+l*.3,v+1]],-220,M.midcut);
  }
  k.f(0);
}
const bank=[[-273,4],[-233,17],[-209,19],[-186,28],[-167,26],[-150,36],[-123,40],[-96,33],[-77,38],[-58,34],[-31,42],[-16,51],[10,49],[33,56],[56,53],[80,47],[98,36],[111,33],[136,38],[157,29],[173,36],[206,37],[230,31],[265,40]];
function floorPoly(k,points,y,m){
  plate(k,points.map(([s,t])=>groundPoint(s,t,y)),m,[0,y-1,0]);
}
export function cliffTile(k,x=0,z=0,y=0){
  const p=[[-8,-8],[8,-8],[8,1],[6,4.3],[6.3,6.5],[1.8,6.3],[-1.3,8],[-5.7,7],[-8,4]];
  const pos=(i,h,scale=1)=>[x+p[i][0]*scale,y+h,z+p[i][1]*scale];
  plate(k,p.map((_,i)=>pos(i,0)),M.apron,[x,y-2,z]);
  for(let i=0;i<p.length;i++) {
    const j=(i+1)%p.length;
    for(const [a,b,sa,sb,m] of [[0,-1.5,1,1,M.crust],[-1.5,-4.7,1,.93,M.slate],[-4.7,-10,.93,.86,i%2?M.basalt:M.slate],[-10,-14,.86,.72,M.ink]]){
      k.m(m).quad(pos(i,a,sa),pos(j,a,sa),pos(j,b,sb),pos(i,b,sb),[x,y-7,z]);
    }
  }
  k.flat(x-6,z-5,8,1,y,M.crust);
  k.flat(x-2,z+1,5,1,y,M.basalt);
}
export function canyon(k){
  const rnd=mulberry32(1047);
  // Front and back edges are independent profiles; the front wall has real height.
  floorPoly(k,[[-320,-90],[320,-90],[320,190],[-320,190]],-48,M.deep);
  const rear=bank.map(([s],i)=>[s,-49+7*Math.sin(i*1.6)+4*Math.cos(i*.55)]);
  for(let i=1;i<bank.length;i++){
    const [a,v]=bank[i-1],[b,w]=bank[i],rb=rear[i][1],ra=rear[i-1][1];
    floorPoly(k,[[a,ra],[b,rb],[b,w],[a,v]],0,M.apron);
    floorPoly(k,[[a,ra],[b,rb],[b,rb+5],[a,ra+4]],.08,M.crust);
    const layer=[0,-2,-7,-15,-25,-47];
    for(let j=1;j<layer.length;j++){
      const ref=groundPoint((a+b)/2,(v+w)/2-5,layer[j]);
      k.m([M.lip,M.crust,M.basalt,M.slate,M.ink][j-1]).quad(groundPoint(a,v,layer[j-1]),groundPoint(b,w,layer[j-1]),groundPoint(b,w,layer[j]),groundPoint(a,v,layer[j]),ref);
    }
    for(let j=0;j<3;j++){
      const t=(j+.25+rnd()*.4)/3, s=a+(b-a)*t, d=v+(w-v)*t, low=10+rnd()*19;
      const right=Math.min(3+rnd()*4,b-s), dv=(w-v)/(b-a)*right;
      k.m(j%2?M.slate:M.basalt).tri(groundPoint(s,d+.18,-5),groundPoint(s+right,d+dv+.18,-8),groundPoint(s-2,d+1,-low),groundPoint(s,d-3,-11));
    }
    for(let j=0;j<3;j++){
      const start=.12+j*.23, end=Math.min(.97,start+.24), off=4+j*6;
      const facePt=(q,y)=>groundPoint(a+(b-a)*q,v+(w-v)*q+.24,y);
      k.m(j===0?M.crust:M.basalt).quad(facePt(start,-off),facePt(end,-off-1.8),facePt(end-.07,-off-2.8),facePt(start+.02,-off-1),groundPoint(a,v-4,-off));
    }
    if(i%3!==0){
      floorPoly(k,[[a,v-2],[a+5,v-4],[b,w-3],[b-3,w-1]],.1,M.crust);
    }
    // Flow in the undercut gorge runs parallel to the cliff and then breaks away.
    const av=v+6+Math.sin(i)*4,bv=w+6+Math.sin(i+1)*4;
    floorPoly(k,[[a,av],[b,bv],[b,bv+26],[a,av+26]],-36,M.scoria);
    floorPoly(k,[[a,av+5],[b,bv+5],[b,bv+17],[a,av+17]],-35.8,M.lava);
    floorPoly(k,[[a,av+10],[b,bv+8],[b-4,bv+12],[a+5,av+13]],-35.6,M.heat);
    floorPoly(k,[[a,av+17],[b-2,bv+15],[b-5,bv+18],[a+6,av+18]],-35.55,M.scoria);
  }
  // Solid rafts on the cooling flow interrupt the contours with sharp clinker rims.
  for(let i=2;i<bank.length-2;i+=2){
    const [s,t]=bank[i],d=t+16+5*Math.sin(i), w=4+(i%3)*2;
    floorPoly(k,[[s-w,d],[s-2,d-3],[s+w,d-4],[s+w+2,d-1],[s+1,d+3],[s-w,d+2]],-35.1,M.deep);
    floorPoly(k,[[s-w,d],[s-2,d-3],[s+w,d-4],[s+2,d-1]],-34.9,M.crust);
  }
  // A second, nearer bank occludes the flow in places and anchors the foreground.
  for(let i=1;i<bank.length;i++){
    const [a,av]=bank[i-1],[b,bv]=bank[i];
    const va=av+57+Math.sin(i*1.4)*9,vb=bv+57+Math.sin((i+1)*1.4)*9;
    floorPoly(k,[[a,va],[b,vb],[b,180],[a,180]],-16,M.deep);
    floorPoly(k,[[a,va],[b,vb],[b-3,vb+4],[a+5,va+5]],-15.9,M.basalt);
    const t=(va+vb)/2;
    floorPoly(k,[[a+1,t+11],[b-2,t+9],[b-6,t+12],[a+4,t+15]],-15.8,M.apron);
  }
  // A surviving abutment protrudes from the lower bank under the last bridge cassettes.
  const landing=[[10,101],[22,96],[38,92],[48,94],[51,100],[41,107],[37,127],[1,131],[-9,124]];
  floorPoly(k,landing,-16,M.deep);
  floorPoly(k,[[10,101],[22,96],[38,92],[48,94],[44,96],[25,98],[14,103]],-15.9,M.slate);
  for(const [shape,h,mat] of [
    [[[-151,8],[-142,10],[-131,18],[-120,20],[-112,26],[-100,26],[-91,30],[-95,31],[-105,29],[-116,29],[-128,24],[-135,22],[-144,16]],.25,M.crust],
    [[[-148,9],[-137,14],[-128,20],[-119,21],[-111,26],[-102,27],[-99,29],[-113,28],[-124,23],[-132,23],[-140,17]],.37,M.scale],
    [[[-142,13],[-132,17],[-127,20],[-119,22],[-113,25],[-121,23],[-129,22]],.46,M.rust]
  ])floorPoly(k,shape,h,mat);
  // A breach fan spread out from the failed side wall. Its crown overlays older dark talus.
  const fans=[
    [[-48,-6],[-30,-15],[-8,-9],[3,3],[16,14],[37,23],[56,35],[48,41],[24,39],[3,32],[-16,23],[-34,16]],
    [[-40,-4],[-25,-7],[-5,-2],[4,11],[23,21],[38,30],[29,33],[14,30],[-7,20],[-23,13]],
    [[-38,-2],[-24,-3],[-12,5],[0,15],[15,22],[13,25],[-4,19],[-18,12]]
  ];
  fans.forEach((shape,i)=>floorPoly(k,shape,.26+i*.11,[M.slag,M.basalt,M.crust][i]));
  const crustRun=[
    [[-170,-6],[-165,-7],[-161,2],[-165,9],[-161,14],[-153,19],[-145,26],[-143,33],[-149,32],[-152,25],[-163,21],[-171,15],[-174,8],[-169,3]],
    [[-168,-5],[-164,-5],[-163,2],[-167,9],[-164,16],[-154,20],[-149,26],[-148,30],[-151,27],[-156,23],[-166,19],[-171,13],[-171,7]],
    [[-168,2],[-165,2],[-168,9],[-166,15],[-160,18],[-164,17],[-169,13],[-170,9]]
  ];
  crustRun.forEach((shape,i)=>floorPoly(k,shape,.56+i*.08,[M.ash,M.scale,M.slag][i]));
  // Two generations of salt precipitation widen into the spill channel.
  for(const [poly,h,mat] of [
    [[[-166,-5],[-161,-9],[-148,-7],[-138,0],[-120,6],[-108,12],[-103,17],[-116,17],[-135,10],[-155,7],[-165,3]],.26,M.scale],
    [[[-161,-4],[-150,-5],[-138,2],[-122,7],[-110,13],[-117,14],[-134,9],[-152,4]],.38,M.ash],
    [[[-157,-3],[-149,-3],[-137,3],[-122,8],[-116,12],[-131,9],[-147,4]],.50,M.slag]
  ])floorPoly(k,poly,h,mat);
  const drift=(center,profile,h)=>{
    const [s,t]=center;
    const rim=profile.map(([ds,dt])=>groundPoint(s+ds,t+dt,.20));
    const crown=profile.map(([ds,dt],i)=>groundPoint(s+ds*.52-2,t+dt*.42+1,h*(.78+.13*(i%3))));
    const cap=groundPoint(s-2,t+1,h+1.1);
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length,c=groundPoint(s,t,.05);
      k.m([M.crust,M.slate,M.basalt,M.ash][i%4]).quad(rim[i],rim[j],crown[j],crown[i],c);
      k.m(i%4===2?M.slate:M.crust).tri(crown[i],crown[j],cap,c);
    }
  };
  const fanLip=[[-23,-3],[-15,-6],[-3,-7],[4,-6],[12,-2],[22,2],[18,4],[4,7],[-10,6],[-19,2]];
  drift([36,39],fanLip,4.8);
  drift([-54,4],fanLip.map(([s,t])=>[s*.68,t*.83]),4);
  drift([-121,17],fanLip.map(([s,t])=>[s*.66,t*.65]),1.6);
  // A shear crack intersects the cut edge; the smaller branch terminates beneath the approach.
  for(const [points,lift,material] of [
    [[[71,18],[78,21],[81,24],[86,24],[86,28],[96,31],[99,34],[102,36],[99,39],[94,32],[84,30],[83,26],[78,26]],.44,M.crust],
    [[[72,18],[80,22],[81,25],[86,25],[85,29],[95,31],[98,35],[101,36],[100,38],[96,35],[94,32],[83,30],[84,26],[79,26]],.59,M.ink],
    [[[85,28],[78,30],[74,35],[71,36],[75,31],[83,28]],.5,M.basalt]
  ])floorPoly(k,points,lift,material);
  // Broken sediment sheets on the working terrace; large tonal groups, short cuts only near their edges.
  for(let i=0;i<72;i++){
    const s=-255+rnd()*510,t=-40+rnd()*66,l=7+rnd()*24,w=1.4+rnd()*3.4;
    floorPoly(k,[[s,t],[s+l*.37,t-w],[s+l,t-w*.8],[s+l*.76,t],[s+l*.24,t+w*.3]],.1,i%4?M.basalt:M.crust);
  }
  k.f(0);
}
