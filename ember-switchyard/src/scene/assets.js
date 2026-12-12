import {F_EMIT, F_NOLINE} from '../core/kit.js';
import {M} from '../theme/palette.js';

const dark = F_NOLINE;
function edge(k,a,b,w,m) { k.f(dark).ribbon(a,b,w,m).f(0); }

// Rib section lies in the yz plane. Each ruled segment retains true volume.
function rib(k,x,z,base,mirror,span,rise,m,segments=4) {
  const stations = [[span,0,4.1],[span-0.4,rise*.26,4.0],[span-3,rise*.56,3.3],
    [span*.60,rise*.82,2.8],[1.3,rise,2.6]];
  for(let i=1;i<=segments;i++){
    const ring=([off,h,w])=>[
      [x-2.0,base+h,z+(off-w/2)*mirror],[x+2.0,base+h,z+(off-w/2)*mirror],
      [x+2.0,base+h,z+(off+w/2)*mirror],[x-2.0,base+h,z+(off+w/2)*mirror]];
    const a=ring(stations[i-1]),b=ring(stations[i]);
    const c=a[0].map((v,j)=>(v+a[2][j]+b[0][j]+b[2][j])/4);
    for(let n=0;n<4;n++) k.m(m).quad(a[n],a[(n+1)%4],b[(n+1)%4],b[n],c);
    edge(k,a[2],b[2],1.2,M.brass);
  }
}
function knife(k,x,z,y,h,base,m){
  k.tbox(x-base/2,z-base/2,base,base,y,h,base*.48,base*.48,m);
}
export function bushing(k,x=0,z=0,y=0,h=14){
  k.cyl(x,z,2.5,y,h,8,M.ink);
  for(let i=0;i<4;i++) {
    const yy=y+2+i*(h-4)/4;
    k.cyl(x,z,4.1,yy,1.1,8,M.bone,3.8);
    k.cyl(x,z,3.7,yy+1.1,1.6,8,M.bone,1.5);
  }
  k.cyl(x,z,1.5,y+h-1,3,6,M.copper);
}
export function hall(k,x=0,z=0,y=0){
  const w=86, d=37;
  k.box(x-w/2-3,z-d/2-4,w+6,d+8,y,3,M.basalt);
  const side=z+d/2;
  const roof=(xx,off)=>[x+xx,y+65-Math.abs(off)*35/(d/2+1),z+off];
  // Two wall stubs flank the collapsed western bay. The back wall survives in the gap.
  k.box(x-43,z-18.5,86,3,y+3,27,M.ink);
  k.box(x-43,z-18.5,10.5,37,y+3,27,M.iron);
  k.box(x+8,z-18.5,35,37,y+3,27,M.iron);
  k.box(x-32.5,z-15.5,40.5,2.4,y+29,4.8,M.graphite);
  for(const [lo,hi] of [[-43,-32.5],[8,43]]){
    const windows=[-39,12,23,34].filter(n=>n>=lo&&n+5<hi)
      .map(n=>({kind:'window',at:x+n,w:5,y:5,h:15,glass:M.copper,frame:M.ink,frameW:1}));
    k.wallWithOpenings('z',side,x+lo,x+hi,y+3,25,M.graphite,windows,{skirt:{h:3,mat:M.basalt}});
    for(const o of windows){
      const c=o.at+2.5, zz=side+.55;
      k.m(M.copper).tri([o.at,y+23,zz],[o.at+5,y+23,zz],[c,y+27,zz],[c,y+22,zz-1]);
      k.f(F_NOLINE|F_EMIT).wallZ(zz,o.at+1,o.at+2,y+10,y+21,M.heat).f(0);
    }
  }
  k.gable(x-44,z-d/2-1,11.5,d+2,y+30,35,'x',M.ink,M.basalt,M.iron);
  k.gable(x+8,z-d/2-1,36,d+2,y+30,35,'x',M.ink,M.basalt,M.iron);
  // Torn roof sheeting folds toward the fault rather than spanning the exposed valve hall.
  k.m(M.slate).tri(roof(-32.5,-19),roof(-32.5,0),roof(-18,-12),[x,y,z]);
  k.m(M.ink).tri(roof(8,-19),roof(8,0),roof(1,-9),[x,y,z]);
  k.m(M.iron).tri(roof(8,0),roof(8,16),[x+1,y+43,z+8],[x,y,z]);
  for(const [a,b] of [[roof(-32.5,0),roof(-21,-10)],[roof(7,0),[x-1,y+47,z+5]]])edge(k,a,b,2,M.graphite);
  for(let i=0;i<6;i++){
    const xx=x-41+i*16.4;
    for(const sign of [-1,1]){
      k.tbox(xx-3.5,z+sign*23-3.5,7,7,y+3,11,1,1,M.graphite);
      const segments=i===1?(sign===1?1:3):i===2?(sign===1?0:2):4;
      if(segments)rib(k,xx,z,y+8,sign,23,60,M.graphite,segments);
      if(segments>0)k.box(xx-3,z+sign*20.5-2.5,6,5,y+22,2,M.copper);
    }
    if(i!==1&&i!==2)knife(k,xx,z,y+67,i===0||i===5?15:7,3.7,M.ink);
  }
  for(const [start,len] of [[-43,11],[8,35]])k.box(x+start,z-1.5,len,3,y+64,3,M.copper);
  for(const xx of [-38,14,29]){
    for(const off of [5,11,16])edge(k,roof(xx,off),roof(xx+4,off),1.1,M.copper);
    edge(k,roof(xx+3,2),roof(xx+3,7),1,M.graphite);
  }
  // The severed truss at the west edge folded inward. Across the open sector,
  // only the burnt ends of the older phase leads survive.
  const torn=(points,material)=>{
    const p=points.map(([xx,yy,zz])=>[x+xx,y+yy,z+zz]);
    k.m(material).tri(p[0],p[1],p[2],[x,y,z-9]);
  };
  torn([[-32.5,57,4],[-32.5,32,18],[-27,23,23]],M.rust);
  torn([[-32.5,57,4],[-27,23,23],[-30,45,12]],M.slate);
  torn([[9,56,4],[8,32,18],[3,28,19]],M.iron);
  for(const [dx,from,to] of [[-29,36,22],[-25,23,8],[5,44,30]]){
    k.f(F_NOLINE).cable([x+dx,y+from,z+12],[x+dx+2.5,y+to,z+16],{sag:4,width:1.1,material:M.ink}).f(0);
  }
  // High-voltage valve modules in the ripped-open bay. Braided optical links and
  // laminated phase busbars remain visible between the two independent columns.
  valveStack(k,x-21,z+2,y+4);
  finBank(k,x-12,z+20,y+4);
  const terminals=[[-21,2,53],[-12,20,36]];
  for(const [dx,dz,hh] of terminals){
    k.cyl(x+dx,z+dz,2.5,y+hh-1,2.2,8,M.ceramic);
    k.cyl(x+dx,z+dz,1.3,y+hh+1,2.6,8,M.copper);
  }
  // A braced, right-angled field jumper steps between terminals of unequal height.
  k.cylX(x-21,x-12,y+56,z+2,1.65,6,M.brass);
  k.cylZ(z+2,z+19.8,x-12,y+56,1.3,6,M.copper);
  k.cyl(x-12,z+19.8,1.35,y+39,17,6,M.copper);
  for(const dz of [6,15])k.cylZ(z+dz,z+dz+1.8,x-12,y+56,1.95,6,M.graphite);
  // The live bypass comes over the intact footing; the dead busbar sags at the other end.
  for(const dx of [-24,0,20,39]) {
    k.box(x+dx-1,z+21,2,3,y+9,9,M.iron);
    k.cyl(x+dx,z+22,2.4,y+18,1.7,6,M.ceramic);
  }
  k.cylX(x-22,x+40,y+20,z+22,1.4,6,M.copper);
  edge(k,[x-21,y+31,z+5],[x-21,y+20,z+22],2,M.brass);
  edge(k,[x-35,y+47,z+11],[x-29,y+38,z+13],2.6,M.iron);
  k.f(F_NOLINE).cable([x-29,y+38,z+13],[x-25,y+12,z+20],{sag:5,width:1.7,material:M.ink}).f(0);
  k.cylX(x-35,x-30.3,y+45,z+11,2.8,8,M.slag);
  k.cylX(x-31.2,x-29.6,y+45,z+11,3.4,8,M.iron);
  k.cylX(x-29.5,x-28.2,y+44.5,z+11.1,2.6,7,M.rust);
  k.cyl(x-28.5,z+11.3,1.4,y+40.5,3.1,6,M.slag,1.0);
  k.octa(x-28.5,y+40.6,z+11.3,1.3,1.6,1.2,M.copper);
  // The remaining roof skin is peeled in one large patch. Oxide runs downhill
  // from each exposed fastener and ends before crossing the intact eastern rib.
  const roofPatch=(outline,mat,lift)=>{
    const pp=outline.map(([xx,off])=>{const p=roof(xx,off);p[1]+=lift;return p;});
    for(let i=1;i<pp.length-1;i++)k.m(mat).tri(pp[0],pp[i],pp[i+1],[x,y,z]);
  };
  roofPatch([[9,4],[13,5],[15,7],[19,7],[18,10],[21,13],[18,16],[15,13],[12,14],[13,10],[10,8]],M.rust,.34);
  roofPatch([[10,4],[12,5],[15,7],[14,9],[17,12],[15,11],[13,12],[12,8]],M.slag,.55);
  roofPatch([[17,8],[20,8],[18,10],[19,11],[16,10]],M.graphite,.62);
  for(const [xx,off,run] of [[10,6,5],[17,12,4],[32,4,3],[37,11,4]]){
    roofPatch([[xx,off],[xx+1.3,off+.4],[xx+2.1,off+run],[xx+.6,off+run-.8]],M.slate,.56);
  }
  // Portal in the eastern gable, with a stepped lancet and lightning glyph.
  const front=x+43.4;
  for(const [s,b,h,m] of [[13,5,27,M.ink],[10,5,23,M.brass],[8,5,21,M.ink]]){
    const xp=front+(13-s)*.1;
    k.wallX(xp,z-s,z+s,y+b,y+b+h,m);
    k.m(m).tri([xp+.12,y+b+h,z-s],[xp+.12,y+b+h,z+s],[xp+.12,y+b+h+s*1.5,z],[xp-1,y+b+h,z]);
  }
  for (const dz of [-4,4]) {
    k.f(F_EMIT|F_NOLINE).wallX(front+1.1,z+dz-.7,z+dz+.7,y+9,y+25,M.heat).f(0);
  }
  // Bank of phase windows around the copper synchronising wheel; axis faces the gable.
  const wheelX=x+44.6, centerY=y+42;
  for(const [distance,r,mat] of [[0,11.5,M.copper],[.6,10.0,M.ink],[1,8.4,M.brass],[1.5,7.2,M.ink]]){
    k.cylX(wheelX+distance,wheelX+distance+.7,centerY,z,r,16,mat);
  }
  for(let j=0;j<8;j++){
    const angle=j*Math.PI/4;
    const pt=(r,a)=>[wheelX+2.35,centerY+r*Math.sin(a),z+r*Math.cos(a)];
    k.f(F_EMIT|F_NOLINE).m(j%2?M.heat:M.copper).quad(pt(2.9,angle+.11),pt(7.1,angle+.11),pt(7.1,angle+.61),pt(2.9,angle+.61),[wheelX,centerY,z]).f(0);
  }
  k.cylX(wheelX+2,wheelX+3.4,centerY,z,2.5,8,M.glow);
  // The old glazed register lost two lower sectors during the flashover.
  for(const sector of [4,5]){
    const angle=sector*Math.PI/4;
    const pt=(r,a)=>[wheelX+2.65,centerY+r*Math.sin(a),z+r*Math.cos(a)];
    k.m(M.slag).quad(pt(3.2,angle+.1),pt(7.1,angle+.1),pt(7.1,angle+.64),pt(3.2,angle+.64),[wheelX,centerY,z]);
  }
  for(const sign of [-1,1]){
    k.box(x+43.5,z+sign*16-1.5,3,3,y+2,25,M.graphite);
    knife(k,x+45,z+sign*16,y+27,9,3,M.brass);
  }
  // Fractures radiate out from the destroyed western bus, through the blank gable.
  for(const sideSign of [-1,1]){
    const xa=x+43.6,sg=sideSign;
    const seam=[[z+sg*15,y+31],[z+sg*12,y+33],[z+sg*15,y+37],[z+sg*11,y+40]];
    for(let i=1;i<seam.length;i++){
      const [za,ya]=seam[i-1],[zb,yb]=seam[i];
      edge(k,[xa,ya,za],[xa,yb,zb],1.3,M.slag);
    }
  }
  k.box(x+43,z-13,6,26,y+2,3,M.graphite);
  for(let j=0;j<3;j++)k.box(x+49+j*2,z-12,2,24,y,3-j,M.ash);
}
export function coil(k,x=0,z=0,y=0){
  k.box(x-11,z-9,22,18,y,3,M.basalt);
  k.tbox(x-8,z-7,16,14,y+3,7,2,2,M.iron);
  k.cyl(x,z,6,y+8,21,10,M.ink);
  for(let i=0;i<6;i++) {
    k.cyl(x,z,8,y+10+i*3,1.7,10,M.copper,8.3);
  }
  k.cyl(x,z,7,y+28,2.4,10,M.brass,5.8);
  bushing(k,x,z,y+30,12);
  k.cyl(x,z,1.2,y+42,5,6,M.ink);
}
export function well(k,x=0,z=0,y=0){
  k.cyl(x,z,19,y,4,10,M.basalt);
  k.cyl(x,z,15.5,y+4,5,10,M.rust,14.5);
  k.cyl(x,z,12.8,y+9,2,12,M.heat);
  k.cyl(x,z,12.4,y+11,13,10,M.iron,10);
  k.cyl(x,z,11.8,y+23,3,10,M.copper);
  for(const angle of [.1,.58,1.03,1.5,2.0]){
    const point=(r,h,a)=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)];
    edge(k,point(12.8,12,angle),point(10.6,22,angle),1.4,M.graphite);
  }
  k.cylZ(z+10.5,z+13,x,y+17,3.5,10,M.brass);
  k.cylZ(z+13,z+13.7,x,y+17,2.5,10,M.ink);
  edge(k,[x,y+17,z+13.9],[x+1.3,y+18.4,z+13.9],1,M.bone);
  k.cyl(x,z,7.2,y+26,5,8,M.ink);
  k.cyl(x,z,7.0,y+30,2.3,8,M.bone);
  k.cyl(x,z,5.2,y+31,1.5,8,M.ink);
  for(const [dx,dz] of [[-15,-7],[13,-7],[-2,14.5]]){
    k.box(x+dx-2,z+dz-2,4,4,y+4,26,M.graphite);
    edge(k,[x+dx,y+28,z+dz],[x,y+47,z],3.6,M.iron);
    edge(k,[x+dx,y+29,z+dz],[x,y+45,z],1,M.brass);
  }
  k.cyl(x,z,2,y+40,10,6,M.copper);
  // The ruptured western collar retains its dry mineral lip; its hot twin feeds the live return.
  k.cylX(x-19,x+12,y+13.2,z+5.4,2.6,8,M.graphite);
  for(const dx of [-15,-10,7])k.cylX(x+dx,x+dx+1.7,y+13.2,z+5.4,3.6,8,M.ceramic);
  k.cylZ(z+4,z+14,x-15,y+13.2,2.1,8,M.copper);
  k.cyl(x-15,z+14,2.1,y+3,10.2,8,M.ceramic);
  valve(k,x-11,z+10.5,y+2.2);
  condenser(k,x+15,z-4,y+1.3);
  k.cylX(x+8,x+18,y+18.3,z-7.2,1.4,8,M.copper);
  for(const [dx,dz,h] of [[-16,14.6,2.5],[-14.6,15.9,1.4],[-12.8,17.1,.8]]){
    k.cyl(x+dx,z+dz,2.4,y+.1,h,6,M.scale,2.1);
  }
}
export function pylon(k,x=0,z=0,y=0){
  for(const sign of [-1,1]){
    k.box(x+sign*8-2.5,z-3,5,6,y,3,M.ash);
    edge(k,[x+sign*8,y+3,z],[x+sign*1.6,y+48,z],3,M.ink);
    edge(k,[x+sign*7,y+5,z],[x-sign*4.2,y+25,z],1.2,M.graphite);
    edge(k,[x+sign*4,y+25,z],[x-sign*1.5,y+42,z],1,M.iron);
  }
  for(const [h,span] of [[39,16],[49,10]]){
    edge(k,[x-span,y+h,z],[x+span,y+h,z],2.8,M.ink);
    edge(k,[x-span,y+h,z],[x,y+h-6,z],1.4,M.graphite);
    edge(k,[x+span,y+h,z],[x,y+h-6,z],1.4,M.graphite);
    for(const s of [-1,1]) bushing(k,x+s*span,z,y+h,7);
  }
  knife(k,x,z,y+48,13,3.2,M.iron);
}
export function pipeTile(k,x=0,z=0,y=0){
  k.box(x-8,z-5,16,10,y,1.4,M.slate);
  k.box(x-2,z-4,4,8,y+1.4,3,M.basalt);
  k.cylX(x-8,x+8,y+6.2,z,3,8,M.copper);
  k.cylX(x-1.6,x+.8,y+6.2,z,3.9,8,M.iron);
}
export function roadTile(k,x=0,z=0,y=0){
  k.box(x-8,z-8,16,16,y,2,M.basalt);
  for(let i=0;i<4;i++){
    k.box(x-7.7+i*4,z-7.7,3.6,15.4,y+2,.6,i%3===1?M.graphite:M.iron);
  }
  for(const dx of [-5.4,-1.8,1.8,5.4])for(const dz of [-4,1.8])
    k.flat(x+dx-.6,z+dz-1.1,1.2,2.8,y+2.75,M.ink);
  for(const sign of [-1,1])k.flat(x-6,z+sign*5.7,8,1,y+2.8,M.brass);
}
export function drainTile(k,x=0,z=0,y=0){
  k.box(x-8,z-6,16,12,y,2,M.basalt);
  k.flat(x-8,z-3,16,6,y+2.1,M.lava);
  k.flat(x-6,z-1,10,2,y+2.1,M.heat,.13);
  for(const s of [-1,1])k.box(x-8,z+s*4-1.3,16,2.6,y+2,1.8,M.ash);
  for(const off of [-6,5])k.box(x+off,z-4,1.4,8,y+4,1.2,M.iron);
}
export function trolley(k,x=0,z=0,y=0){
  for(const dx of [-5.2,5.2])for(const dz of [-3.8,3.8]){
    k.cylZ(z+dz-.8,z+dz+.8,x+dx,y+2,2.4,8,M.ink);
  }
  k.box(x-8,z-4.5,16,9,y+3,2,M.graphite);
  k.cylX(x-5.8,x+5.8,y+8,z,3.5,8,M.bone);
  for(const off of [-4.8,3.3])k.cylX(x+off,x+off+1.6,y+8,z,3.8,8,M.rust);
  edge(k,[x+6,y+5,z+4],[x+11,y+11,z+4],1.4,M.brass);
  edge(k,[x+10,y+10,z+4],[x+10,y+10,z-3],1.4,M.brass);
}
export function valve(k,x=0,z=0,y=0){
  k.cyl(x,z,4.4,y,2,10,M.basalt);
  k.cyl(x,z,2.6,y+2,10,8,M.copper);
  k.cylX(x-5,x+5,y+4,z,2.3,8,M.iron);
  const cy=y+14, r=5;
  for(let i=0;i<10;i++){
    const pt=a=>[x+Math.cos(a)*r,cy+Math.sin(a)*r,z+1.5];
    edge(k,pt(i*2*Math.PI/10),pt((i+1)*2*Math.PI/10),1.6,M.copper);
    if(i%3===0)edge(k,[x,cy,z+1.5],pt(i*2*Math.PI/10),1.2,M.brass);
  }
}
export function shard(k,x=0,z=0,y=0,h=20){
  for(const [dx,dz,ht,rad] of [[-4,0,.7,4],[1,-2,1,5],[4,4,.43,3]]){
    const by=y-.3,top=[x+dx-2,by+h*ht,z+dz-1];
    const ring=Array.from({length:5},(_,i)=>[x+dx+rad*Math.cos(i*1.256),by,z+dz+rad*Math.sin(i*1.256)]);
    for(let i=0;i<5;i++){
      k.m(i===1?M.slate:M.basalt).tri(ring[i],ring[(i+1)%5],top,[x+dx,by+2,z+dz]);
    }
  }
}
export function lichen(k,x=0,z=0,y=0){
  for(const [dx,dz,s,h] of [[-3,-1,3,2],[1,-3,2.8,2.8],[3,1,2.5,1.6],[-1,3,2,1.2]]){
    k.cyl(x+dx,z+dz,s,y,h,6,M.reed,s*.9);
    k.cyl(x+dx,z+dz,s*.95,y+h-.2,.6,6,M.lichen,s*.75);
  }
}
export function grass(k,x=0,z=0,y=0){
  for(const [dx,dz,h,a] of [[-3,0,6,-3],[-1,-1,9,-2],[0,1,5,1],[2,1,7,3],[0,-2,6,1]]){
    edge(k,[x+dx,y,z+dz],[x+dx+a,y+h,z+dz],1.4,M.reed);
    edge(k,[x+dx+a,y+h,z+dz],[x+dx+a*1.6,y+h+1.2,z+dz],1,M.lichen);
  }
}
export function worker(k,x=0,z=0,y=0,pose='carry'){
  const body=pose==='crouch'?2.2:4.4;
  for(const dx of [-1.5,1.2]){
    k.box(x+dx-.75,z-1.1,1.5,2.1,y,body,M.ink);
    k.box(x+dx-.8,z-.5,1.6,2.5,y,1.4,M.iron);
  }
  k.tbox(x-2.7,z-1.8,5.4,3.6,y+body-.6,5.8,.7,.3,M.bone);
  const shoulder=y+body+4.3;
  k.box(x-1.6,z-1.5,3.3,3.2,shoulder+.4,3.1,M.rust);
  k.box(x-2,z-1.8,4.2,3.8,shoulder+3.1,1.45,M.bone);
  k.wallZ(z+1.75,x-.4,x+1.4,shoulder+1.2,shoulder+2.3,M.ink);
  k.f(F_NOLINE).wallZ(z+1.85,x-1.6,x+1.2,shoulder-.5,shoulder+.7,M.copper).f(0);
  k.cyl(x-1.4,z-2.1,1.7,y+body+.8,4.6,6,M.copper);
  edge(k,[x-2,y+body+3.2,z+.1],[x-3.3,y+body+.4,z+1.6],1.6,M.ash);
  if(pose==='signal'){
    edge(k,[x+2,shoulder,z],[x+4.8,shoulder+2.7,z],2,M.bone);
    edge(k,[x+4.8,shoulder+2.7,z],[x+4.6,shoulder+6.1,z],1.5,M.copper);
    k.cylZ(z-.3,z+.8,x+4.6,shoulder+7.4,2,6,M.heat);
  }else{
    edge(k,[x+2,shoulder,z+.8],[x+3.6,shoulder-2.3,z+2.6],1.9,M.bone);
    edge(k,[x+3.6,shoulder-2.3,z+2.6],[x+4.7,shoulder-1.9,z+4.5],1.4,M.copper);
  }
}
export function rectifier(k,x=0,z=0,y=0){
  k.tbox(x-11,z-11,22,22,y,8,1.5,1.5,M.basalt);
  k.tbox(x-8,z-8,16,16,y+8,38,1.8,1.8,M.ink);
  for(const off of [-5,0,5]){
    edge(k,[x+off,y+10,z+8.2],[x+off*.8,y+44,z+6.7],1.6,M.brass);
  }
  for(const s of [-1,1])for(const p of [-1,1]){
    edge(k,[x+s*9,y+3,z+p*9],[x+s*6.7,y+58,z+p*6.7],3,M.graphite);
    knife(k,x+s*6.7,z+p*6.7,y+56,14,2.8,M.iron);
  }
  for(const [h,r] of [[41,8],[46,9],[51,9],[56,8]]){
    k.cyl(x,z,r,y+h,2,10,M.copper,r-.7);
    k.cyl(x,z,r-.7,y+h+2,1,10,M.brass,r-2);
  }
  k.cyl(x,z,4.5,y+44,18,8,M.ink);
  k.cyl(x,z,3.2,y+62,6,8,M.bone);
  k.cyl(x,z,4.8,y+66,3,10,M.fin,3.8);
  k.cyl(x,z,1.1,y+69,10,8,M.ceramic);
  const ring=(angle,r,hh)=>[x+Math.cos(angle)*r,y+hh,z+Math.sin(angle)*r];
  for(let n=0;n<16;n++){
    if(n===3||n===4)continue;
    const a=n*Math.PI/8,b=(n+1)*Math.PI/8;
    k.m(n%5===0?M.graphite:M.fin).quad(ring(a,7.3,76),ring(b,7.3,76),ring(b,5.7,76.3),ring(a,5.7,76.3),[x,y+72,z]);
    k.m(M.iron).quad(ring(a,7.3,76),ring(b,7.3,76),ring(b,6.7,74.2),ring(a,6.7,74.2),[x,y+75,z]);
    if(n%5===0)edge(k,ring(a,1,71),ring(a,6.9,75),1.3,M.graphite);
  }
  knife(k,x,z,y+77,11,2.8,M.iron);
}

// A coil is withdrawn toward the visible sill; its dark receiver stays open during the lift.
function cooler(k,x,z,y,loaded){
  k.box(x-5.3,z-4,10.6,9,y,2,M.basalt);
  k.box(x-4.5,z-3.9,9,4,y+2,9,M.graphite);
  if(!loaded){
    k.box(x-3.5,z-1.2,7,5.4,y+2.1,.9,M.ink);
    for(const dx of [-3,3]) k.box(x+dx-.5,z-1.2,1,6.2,y+2.8,1.2,M.copper);
    return;
  }
  k.cylZ(z-2,z+4,x,y+7,4.6,10,M.ink);
  for(const dz of [-1.8,.3,2.4])k.cylZ(z+dz,z+dz+1.0,x,y+7,5.6,10,M.copper);
  k.cylZ(z+4,z+5.3,x,y+7,5,10,M.brass);
  k.cylZ(z+5.3,z+5.8,x,y+7,3.7,10,M.ink);
  for(const phase of [0,2.094,4.188]){
    const p=(a,r)=>[x+r*Math.cos(a),y+7+r*Math.sin(a),z+6];
    k.m(M.ash).tri(p(phase,1),p(phase-.36,3.4),p(phase+.4,2.7),[x,y+7,z]);
  }
}
export function serviceBay(k,x=0,z=0,y=0){
  k.box(x-23,z-10,46,23,y,2.3,M.slate);
  k.box(x-22,z-8.3,44,15,y+2.3,3,M.iron);
  for(const [dx,loaded] of [[-14,true],[0,true],[14,false]])cooler(k,x+dx,z,y+5.3,loaded);
  // Gantry with an open span, trolley, and clipped caution pennant.
  for(const dx of [-20,19]){
    k.tbox(x+dx-2.4,z-7,4.8,5.2,y+5,19,1,1,M.graphite);
    edge(k,[x+dx-3,y+3,z+3],[x+dx,y+21,z-4],2.1,M.iron);
  }
  k.box(x-23,z-6,45,3.8,y+24,3.8,M.brass);
  k.box(x-23,z-6,45,3.8,y+25.5,1,M.copper);
  k.box(x+13.2,z-6.5,7,17,y+23.5,3.6,M.iron);
  k.cylX(x+13.2,x+20.1,y+23.3,z+8.8,2.8,8,M.copper);
  for(const dx of [-12,-3,6])edge(k,[x+dx,y+24.4,z-2],[x+dx+3,y+27,z-2],1.7,M.ink);
  for(const dx of [-18,0]) bushing(k,x+dx,z-6,y+15,6);
  k.cylX(x-22,x+15,y+18,z-6,1.6,6,M.copper);
}
export function liftedCore(k,x=0,z=0,y=0){
  k.cylX(x-6,x+6,y+3.4,z,3.3,8,M.bone);
  for(const dx of [-5.8,-3.8,2.6,4.6])k.cylX(x+dx,x+dx+1,y+3.4,z,3.9,8,M.copper);
  for(const dx of [-4.7,4.7])edge(k,[x+dx,y+5,z],[x,y+10.6,z],1.1,M.ink);
  k.cyl(x,z,.9,y+10,2.2,6,M.brass);
}
export function lockpost(k,x=0,z=0,y=0){
  k.box(x-2.8,z-2.4,5.6,4.8,y,1.6,M.slate);
  k.box(x-.8,z-1,1.6,2,y+1.6,11,M.iron);
  k.box(x-4,z-1.5,8,3,y+10,6,M.brass);
  k.wallZ(z+1.5,x-3.5,x+3.5,y+11,y+15,M.rust);
  k.f(F_EMIT|F_NOLINE).wallZ(z+1.8,x-2.3,x+2.3,y+12.9,y+14.1,M.glow).f(0);
}
export function bridgeSpan(k,x=0,z=0,y=0){
  // The cassette mounts along the z axis. Its two rails share 16-unit anchors.
  const x0=x-5.5, z0=z-8;
  for(const dx of [-5.4,4.1]){
    k.box(x+dx,z0,1.4,16,y-2.5,2.8,M.iron);
    edge(k,[x+dx,y-2.5,z0],[x+dx,y+1.8,z0+8],1.3,M.ash);
    edge(k,[x+dx,y+1.8,z0+8],[x+dx,y-2.5,z0+16],1.3,M.ash);
  }
  for(let n=0;n<4;n++)k.box(x0,z0+n*4,11,3.6,y,1.6,M.graphite);
  k.railing([[x+5.3,z0,y+1.6],[x+5.3,z0+16,y+1.6]],{h:6,step:8,rails:[1],thick:1.2,m:M.brass,post:M.iron});
}

export function shelter(k,x=0,z=0,y=0){
  k.box(x-14,z-8,28,16,y,1.5,M.basalt);
  const a=[x-15,y+16,z-9],b=[x+14,y+15,z-9],c=[x+13,y+12,z+9],
    d=[x-14,y+11,z+9],ridgeA=[x-13,y+21,z-1],ridgeB=[x+9,y+18,z+1];
  for(const p of [a,b,c,d]){
    edge(k,[p[0],y,p[2]],p,1.6,M.iron);
    k.box(p[0]-.9,p[2]-.9,1.8,1.8,y,3,M.graphite);
  }
  const below=[x,y,z];
  k.m(M.ash).quad(a,b,ridgeB,ridgeA,below);
  k.m(M.brass).tri(d,c,ridgeA,below);
  k.m(M.ash).tri(c,ridgeB,ridgeA,below);
  edge(k,ridgeA,ridgeB,1,M.bone);
  // Two broad repair patches are cut on the leading edge, matching field canvas.
  const lerp=(u,v,t)=>u.map((w,i)=>w+(v[i]-w)*t);
  for(const i of [.23,.36]){
    const ca=lerp(d,c,i),cb=lerp(d,c,i+.05);
    const aa=lerp(ca,ridgeA,.54),ab=lerp(cb,ridgeA,.54);
    k.m(M.copper).quad(ca,cb,ab.map((n,j)=>n+(j===1?.18:0)),aa.map((n,j)=>n+(j===1?.18:0)),below);
  }
  for(const p of [a,c]){
    const to=[p[0]+(p===a?-5:5),y+.7,p[2]+(p===a?-4:4)];
    edge(k,p,to,1,M.iron);
    k.cyl(to[0],to[2],1.1,y,2.2,5,M.copper);
  }
}
export function filterRack(k,x=0,z=0,y=0){
  for(const dx of [-4.5,4.5])k.box(x+dx-1,z-5,2,10,y,3.4,M.iron);
  for(const [dz,h] of [[-3,3.6],[2.5,3.6],[0,7.7]]){
    k.cylX(x-5.8,x+5.8,y+h,z+dz,2.7,8,M.bone);
    for(const dx of [-4.5,3.2])k.cylX(x+dx,x+dx+1.3,y+h,z+dz,2.9,8,M.copper);
  }
}
export function windFlag(k,x=0,z=0,y=0){
  k.cyl(x,z,2.4,y,1.8,6,M.slate);k.cyl(x,z,.8,y,17,6,M.bone);
  const a=[x,y+16,z],b=[x-4,y+15,z+1],c=[x-7,y+16,z+2],d=[x-12,y+13,z+3];
  const low=(p,down)=>[p[0],p[1]-down,p[2]+.1];
  k.m(M.copper).quad(a,b,low(b,3.5),low(a,4),[x,y,z-3]);
  k.m(M.bone).quad(b,c,low(c,2.3),low(b,3.5),[x,y,z-3]);
  k.m(M.copper).tri(c,d,low(c,2.3),[x,y,z-3]);
}
export function lampBench(k,x=0,z=0,y=0){
  for(const dx of [-4,4])k.box(x+dx-.8,z-2.7,1.6,5.4,y,4.7,M.iron);
  k.box(x-6,z-3.5,12,7,y+4.7,1.3,M.graphite);
  k.box(x-3.5,z-2.4,5,3.2,y+6,.7,M.bone);
  k.cyl(x+3.8,z+1.4,1.4,y+6,1.5,6,M.copper);
  k.f(F_EMIT).cyl(x+3.8,z+1.4,1,y+7.5,2.7,6,M.glow).f(0);
  k.cyl(x+3.8,z+1.4,1.6,y+10.2,1.1,6,M.ink);
}

// Porcelain-isolated semiconductor decks. A clean face with three wafer stages
// distinguishes the line-frequency converter from the burnt passive hardware.
export function valveStack(k,x=0,z=0,y=0){
  k.box(x-7.4,z-6.4,14.8,12.8,y,2.5,M.graphite);
  for(const dx of [-4.7,4.7])for(const dz of [-3.5,3.5]){
    k.cyl(x+dx,z+dz,1.1,y+2.5,43,6,M.iron);
    k.cyl(x+dx,z+dz,2.1,y+3.4,3.4,7,M.ceramic);
  }
  for(const h of [9,22,35]){
    k.box(x-6.5,z-5.3,13,10.6,y+h,1.8,M.copper);
    k.box(x-4.8,z-3.7,9.6,7.4,y+h+1.8,7,M.ink);
    if(h===22){
      // Two cast-ceramic thyristor jackets; the inspection window faces the bay.
      for(const dx of [-3.2,3.2]){
        k.cyl(x+dx,z+2.4,2.9,y+h+2.2,4.6,8,M.ceramic,2.4);
        k.cyl(x+dx,z+2.4,2.5,y+h+5.4,1.7,8,M.glass);
      }
      k.box(x-5.7,z-3.8,11.4,7.6,y+h+7.4,1.3,M.iron);
    }else{
      for(const dy of [2.0,5.3])
        k.box(x-6.5,z-4.7,13,9.4,y+h+dy,1.2,h===35?M.fin:M.graphite);
      k.box(x-6.0,z+4.5,12,1.0,y+h+1.5,1.6,M.ceramic);
    }
    k.f(F_EMIT|F_NOLINE).wallZ(z+4.9,x+2,x+4.2,y+h+4,y+h+5.1,M.relay).f(0);
    for(const dx of [-3.2,3.2])
      k.cyl(x+dx,z,2.7,y+h+8.2,2.6,8,M.ceramic,1.6);
  }
  k.cyl(x,z,4.5,y+44,2.5,10,M.glass,3.7);
  k.cyl(x,z,1.7,y+46.5,3.2,8,M.brass);
  edge(k,[x-5.9,y+39,z+5],[x-5.9,y+18,z+5],1,M.copper);
}
export function finBank(k,x=0,z=0,y=0){
  k.box(x-7,z-4.8,14,9.6,y,2,M.iron);
  k.cyl(x,z,3.7,y+2,27,8,M.ink);
  for(let i=0;i<8;i++){
    const yy=y+4+i*3.1;
    k.box(x-7.2,z-4.8,14.4,9.6,yy,1.25,i%3?M.graphite:M.fin);
    k.box(x-5.6,z-3.5,11.2,7,yy+1.25,.7,M.graphite);
  }
  for(const dx of [-5.5,5.5]){
    k.cyl(x+dx,z-3,1.5,y+2,27,6,M.copper);
    k.cyl(x+dx,z-3,2.2,y+26,2.5,6,M.ceramic);
  }
  k.cylX(x-5.5,x+5.5,y+29,z-3,1.45,8,M.copper);
}

// Side manifold condenses the return flow through a three-pass U-bend.
export function condenser(k,x=0,z=0,y=0){
  k.box(x-9,z-6,18,12,y,1.5,M.slate);
  for(const dx of [-6.5,6.5])k.box(x+dx-1,z-5.5,2,11,y+1.5,2,M.iron);
  k.cylZ(z-4.4,z+4.4,x-6.2,y+7.7,3.2,10,M.graphite);
  k.cylZ(z-4.4,z+4.4,x+6.2,y+7.7,3.2,10,M.graphite);
  for(const dz of [-3.6,0,3.6]){
    k.cylX(x-6.2,x+6.2,y+6.6,z+dz,1.4,6,M.ceramic);
    k.cylX(x-6.2,x+6.2,y+10.6,z+dz,1.2,6,M.glass);
    k.cyl(x+6.2,z+dz,1.6,y+6,5,6,M.copper);
  }
  for(const dx of [-6.3,6.3]){
    k.cyl(x+dx,z-3.2,1.5,y+10,7,6,M.iron);
    k.cyl(x+dx,z-3.2,2.4,y+15.6,1.4,8,M.copper);
  }
  k.cylX(x-6.3,x+6.3,y+17,z-3.2,1.5,8,M.copper);
}
export function fusedBreaker(k,x=0,z=0,y=0){
  // A buckled cabinet lies on its back. The exposed throat lost two of its three ceramic discs.
  const panel=[[x-12,y+1,z-6],[x+11,y+1,z-5],[x+9,y+6,z+5],[x-10,y+8,z+4]];
  k.m(M.ink).quad(...panel,[x,y-3,z]);
  const flange=[[x-10,y+8,z+4],[x-4,y+11,z+3],[x+1,y+7,z+4],[x+5,y+7,z+6],[x+11,y+1,z+9],[x-10,y,z+8]];
  for(let j=1;j<flange.length-1;j++)k.m(j===3?M.slag:M.rust).tri(flange[0],flange[j],flange[j+1],[x,y,z-2]);
  k.cylX(x-8,x+8,y+6.4,z-.7,2.4,8,M.ink);
  for(const off of [-7.5,-5.2,-2.9,1.6]){
    k.cylX(x+off,x+off+1.1,y+6.4,z-.7,4.1,8,M.ceramic);
  }
  edge(k,[x+6,y+6.4,z-.7],[x+12,y+4,z-3.5],1.7,M.copper);
  for(const [dx,dz,to] of [[-8,6,5],[-3,5,8],[4,2,6]]){
    k.f(F_NOLINE).cable([x+dx,y+7,z+dz],[x+dx+to,y+.4,z+dz+8],{sag:1.6,width:1.2,material:M.ink}).f(0);
  }
}
