import { M } from '../theme/palette.js';
import { TAU, elliptical, pipe, sample, stroke } from './forms.js';

export function handwheel(k,x=0,y=0,z=0,r=4) {
  const rim=sample(12,t=>[x+r*Math.cos(t*TAU),y+r*Math.sin(t*TAU),z]);
  stroke(k,rim,1.35,M.signal);
  for(let j=0;j<3;j++){
    const a=j*TAU/3;
    stroke(k,[[x,y,z],[x+r*Math.cos(a),y+r*Math.sin(a),z]],.95,M.signal);
  }
  k.cylZ(z-1,z+.6,x,y,.85,7,M.iron);
}

export function membrane(k) {
  // Three vertically removable cassettes have machined shoulders, slotted ceramic faces
  // and coolant ports. The middle unit is unlocked and pulled forward on its slide.
  k.box(-18,-9,39,21,0,3,M.iron);
  k.cylX(-20,21,6.7,-5,4.2,10,M.glaze);
  for(const z of [-6.8,9.9])k.cylX(-18.5,21,3.6,z,1.2,7,M.bolt);
  for(const [i,x] of [-14,-2.8,9].entries()){
    const z=[-2.6,2,-1.5][i], h=[25,29,22][i],w=[7.4,8.1,7.4][i],d=13;
    k.box(x-1,z-6.5,w+2,d+1,3.3,2.5,M.patina);
    k.box(x,z-6,w,d,5.5,h-5.5,M.iron);
    k.box(x+.55,z-6.4,w-1.1,1.3,7,h-5.8,M.patina);
    k.box(x+.5,z+5.5,w-1,1.8,7,h-5.8,i===1?M.enamel:M.metal);
    if(i!==1)k.box(x+.2,z-6,w-.4,d+.35,h-.8,2,M.enamel);
    // The shoulders and U-shaped pull handles retain their hard silhouette in a small view.
    pipe(k,[[x+.9,h+.2,z-2],[x+.9,h+3.6,z-2],[x+w-1,h+3.6,z-2],[x+w-1,h+.2,z-2]],.9,M.bolt,6);
    if(i===1){
      // The extracted middle cassette has lost its cover. Four cream ceramic pleats meet
      // a common collection lip; the two intact casings retain the horizontal inspection slots.
      const xFace=x+w+.24, bottom=8.8,top=h-.35;
      for(let j=0;j<4;j++){
        const a=z-5.1+j*3.04,crest=a+1.3,n=a+3.04;
        k.m(M.porcelain).quad([xFace,bottom,a],[xFace+1.65,bottom+.65,crest],[xFace+1.65,top,crest],[xFace,top-.9,a],[xFace-2,bottom,crest]);
        k.m(M.pleat).quad([xFace+1.65,bottom+.65,crest],[xFace,bottom,n],[xFace,top-.9,n],[xFace+1.65,top,crest],[xFace-2,bottom,crest]);
        k.m(M.porcelain).quad([x-.2,top+.8,a],[xFace,top-.9,a],[xFace+1.65,top,crest],[x-.2,top+1.4,crest],[x,bottom,crest]);
        // Cold seams cut the cream face into readable folds in the fixed isometric lighting.
        stroke(k,[[xFace+1.8,top-.8,crest],[xFace+1.8,top-6,crest],[xFace+1.45,bottom+2,crest+.35]],1.1,M.bolt);
        stroke(k,[[x-.05,top+1.5,crest],[xFace+.4,top+.6,crest]],1.05,M.pleat);
      }
      k.box(x+.4,z+7.2,w-.8,.9,8,top-8.4,M.porcelain);
      for(const dx of [1.2,4.65])for(const j of [0,1,2,3]){
        const yy=10+j*4.05+(dx>2?1.3:0);
        k.cylZ(z+8,z+8.3,x+dx+1,yy,1.3,6,M.clayDark);
      }
      k.box(x-.5,z+6.7,w+2.8,2.55,6.1,2.6,M.glaze);
      k.box(x+w-.2,z-5.5,2.6,14,6.2,2.45,M.patina);
    } else for(let j=0;j<4;j++){
      const yy=8.6+j*3.8;
      k.box(x+1.2,z+7.05,w-2.4,.75,yy,1.3,M.iron);
      k.box(x+w-.12,z-4.8,1,d-2.6,yy+1.2,1.05,M.metal);
    }
    k.cylZ(z+6.3,z+9.2,x+w/2,7.6,1.7,8,M.patina);
    k.cylZ(z+8.8,z+9.8,x+w/2,7.6,2.15,8,M.bolt);
  }
}
export function sightGauge(k,x,y,z) {
  k.box(x-2.7,z-1.2,5.4,2, y-1,18,M.iron);
  k.cyl(x,z,1.7,y,14.8,8,M.metal);
  k.cyl(x,z+.35,1.6,y+.3,8.8,8,M.pureWater);
  k.cyl(x,z+.35,1.7,y+9,1,8,M.chalk);
  for(const h of [0,14])k.cyl(x,z,2.55,y+h,1.6,9,M.rust);
  for(const h of [3,6.4,10.4])k.box(x+1.25,z+.8,1.6,1.1,y+h,.9,M.bolt);
}
export function valveTree(k) {
  k.cylX(-11,12,3.5,0,2.15,8,M.glaze);
  for(const x of [-7,0,7]){
    k.cyl(x,0,1.6,3,6,7,M.iron);
    k.cyl(x,0,2.3,5.8,1.2,7,M.enamel);
    k.cylZ(-.3,2.8,x,8.8,1,7,M.glaze);
    handwheel(k,x,8.8,3.1,2.7);
  }
  for(const x of [-10,11])k.cylX(x-1,x+.2,3.5,0,2.9,10,M.bolt);
}

export function stainedPier(k,x=0,z=0,h=16) {
  // Four blocks repeat the historical tide datum even where the old steelwork has collapsed.
  k.tbox(x-2.25,z-2.25,4.5,4.5,-1,h,0,0,M.oldStone);
  k.box(x-2.37,z-2.37,4.74,4.74,-.2,3.6,M.iron);
  k.box(x-2.40,z-2.40,4.8,4.8,3.4,2.9,M.algae);
  k.box(x-2.41,z-2.41,4.82,4.82,6.3,1.15,M.tideline);
  k.box(x-2.4,z-2.4,2.4,1.3,7.45,1.2,M.tideline);
  k.box(x-2.8,z-2.8,5.6,5.6,h-1,1.8,M.rust);
}

export function rib(k,x,y,z,r,h,from,to,lean=0,metal=M.rust) {
  const pts=sample(15,t=>{
    const a=from+(to-from)*t;
    return [x+lean*Math.sin(a),y+h*Math.sin(a),z+r*Math.cos(a)];
  });
  pipe(k,pts,1.9,metal,6);
}

export function wreck(k) {
  // The cradle ripped free of its rear anchors. The lower edge now crosses the water plane.
  const sections=[[-29,13,-3],[-17,11,-3],[-5,8,-2],[7,3,0],[19,-3,1],[28,-8,2]];
  const point=(section,a,expand=0)=>{
    const [x,y,z]=section;
    return [x+4*Math.sin(a), y+(17+expand)*Math.sin(a), z+(12+expand)*Math.cos(a)];
  };
  for(let i=0;i<sections.length-1;i++){
    const s=sections[i],n=sections[i+1];
    const band=i<2?[10,11,12,13]:i===2?[11,12]:[2,3,4,5];
    for(const j of band){
      const a=j*Math.PI/14,b=(j+1)*Math.PI/14;
      k.m(i===0?M.rust:(i===3?M.algae:M.patina)).quad(point(s,a),point(n,a),point(n,b),point(s,b),[s[0],s[1],s[2]]);
    }
  }
  for(let i=0;i<sections.length;i++){
    const [x,y,z]=sections[i],start=[.32,1.26,1.67,.2,.05,0][i],end=[3.13,3.03,2.95,1.86,2.35,2.6][i];
    rib(k,x,y,z,12,17,start,end,4,i===2?M.enamel:(i%2?M.iron:M.rust));
  }
  pipe(k,[[-36,15,-11],[-29,15,-11],[-13,12,-10],[0,8,-9],[15,2,-7],[29,-2,-5]],2.15,M.glaze);
  for(const [x,y,z] of sections.slice(0,4)) {
    k.box(x-1,z-11,2,18,y-1.5,1.8,M.rust);
    stroke(k,[[x,y,z+10],[x+1.4,y+4.2,z+11],[x+3.3,y+3.3,z+12]],1,M.bolt);
  }
  stainedPier(k,-26,-8,12);stainedPier(k,-26,9,12);
  k.box(-24,4,21,4.5,3.3,2.4,M.algae);
  // Roots coil over the old cradle and split below the salt line.
  for(const [a,b,z] of [[-21,3,2],[-30,-5,-3],[-16,12,5]]){
    const curve=[[-29,17,-1],[a-2,17.5,z-1],[a,13,z+3],[a+2,10,z+7],[b,2,z+10],[b+2,.2,z+12]];
    pipe(k,curve,[2.2,2.2,2.1,1.7,1.35,.8],M.root,6);
    stroke(k,[curve[3],[a+5,5,z+11],[a+9,.2,z+16]],1.6,M.root);
  }
  // One side tore away as a plate, preserving only two corners of the rusted rim;
  // a loose domed end-cap and bolt holes remain above the water at the deep end.
  const plates=[
    [[-18,12,10],[-7,9,11],[-9,6,11.6],[-14,8,11.4],[-16,4.1,12.5],[-21,5.3,12]],
    [[-7,16,-12],[6,11,-9],[14,6,-6],[14,2,-3],[5,4,-4],[-1,9,-8],[-5,8,-9]]
  ];
  for(const [j,plate] of plates.entries()){
    const mid=plate.reduce((a,p)=>p.map((v,i)=>a[i]+v/plate.length),[0,0,0]);
    for(let i=0;i<plate.length;i++)k.m(j?M.rust:M.patina).tri(plate[i],plate[(i+1)%plate.length],mid,[mid[0],mid[1]-2,mid[2]-3]);
    stroke(k,plate.slice(2),1.15,M.bolt);
  }
  const radial=(a,r)=>[24+Math.cos(a)*r*.72,2.75+Math.cos(a)*r*.41,8+Math.sin(a)*r];
  for(let j=0;j<14;j++){
    const a=j*TAU/14,b=(j+1)*TAU/14;
    if(j===2||j===3)continue;
    k.m(j%4?M.patina:M.rust).quad(radial(a,8.2),radial(b,8.2),radial(b,12),radial(a,12),[24,-5,8]);
    if(j%3===0)stroke(k,[radial(a,9.2),radial(a,10.5)],1.25,M.bolt);
  }
  // Runoff streaks drip from a wet tide band down the oldest surviving jacket.
  for(const x of [-19,-15,-12])stroke(k,[[x,8.7,11.6],[x+.8,6,11.9],[x+1,4.9,12.25]],1.2,M.rust);
  elliptical(k,[[4,1,-1.2,7,4.5],[4,1,.55,6.5,4]],9,M.algae);
}

export function backwashTower(k) {
  // The old standpipe carries a patched pressure vessel above the surviving membrane hall.
  for(const [x,z] of [[-5,-4],[5,-4],[0,5]]){
    pipe(k,[[x*.55,0,z*.55],[x,14,z],[x,29,z]],[1.55,1.4,1.35],M.iron,6);
  }
  for(const [x,z] of [[-5,-4],[5,-4]])stroke(k,[[0,3,5],[x,12,z],[0,23,5]],1.65,M.rust);
  elliptical(k,[[0,0,24,4,4],[0,0,27,7,7],[0,0,41,7,7],[0,0,45,4.4,4.4]],12,[M.rust,M.glaze,M.patina]);
  for(const y of [28,37,40])k.cyl(0,0,7.45,y,1.6,12,y===37?M.signal:M.bolt);
  k.cyl(0,0,2.3,44,6,8,M.rust);
  k.cyl(0,0,3.3,49,1.4,8,M.bolt);
  pipe(k,[[3,25,2],[7,24,6],[8,17,8],[8,11,8],[13,8,8]],1.75,M.patina);
  k.ladder(-6.2,4,3,30,3.3,M.rust,{rung:M.bolt,step:3});
}

export function pumpGantry(k) {
  // Cross-braced remnant of the elevated raw-water main. One side has dropped into the estuary.
  for(const [x,h] of [[-19,23],[3,23],[23,10]]){
    stainedPier(k,x,-4,h);stainedPier(k,x,7,h);
    k.box(x-2,-7,4,17,h,2.7,M.rust);
  }
  const points=[[-27,27,0],[-17,27,0],[-6,27,0],[4,27,0],[12,24,.6],[19,15,2.5],[25,12,3]];
  pipe(k,points,3.45,M.patina,9);
  for(const x of [-19,-8,2])k.cylX(x,x+1.5,27,0,4.2,9,M.rust);
  for(const [x,z,h] of [[-19,6,23],[3,6,23]]) {
    stroke(k,[[x,8,z],[x+10,16,z],[x,22,z]],1.7,M.rust);
    stroke(k,[[x+1,8,z],[x+11,21,z]],1.35,M.iron);
  }
}

export function foundation(k,rx=25,rz=20) {
  // The original clarifier wall doubles as a breakwater. Arc gaps open directly onto the inlet and bridge.
  const n=18;
  const point=(i,r,y)=>[Math.cos(i*TAU/n)*rx*r,y,Math.sin(i*TAU/n)*rz*r];
  for(let i=0;i<n;i++){
    if([0,1,4,5,12,13].includes(i))continue;
    const height=[7,7,6,4,3,3,8,13,11,10,9,7,4,3,8,13,9,8][i];
    for(const [lo,hi,mat] of [[-.5,3,M.iron],[3,6,M.algae],[6,7.4,M.tideline],[7.4,height,M.oldStone]]){
      if(lo>=height)continue;
      const top=Math.min(height,hi);
      k.m(mat).quad(point(i,1,lo),point(i+1,1,lo),point(i+1,1,top),point(i,1,top),[0,lo,0]);
      k.m(mat).quad(point(i,.92,lo),point(i+1,.92,lo),point(i+1,.92,top),point(i,.92,top),point(i,1.4,lo));
    }
    k.m(M.oldStone).quad(point(i,1,height),point(i+1,1,height),point(i+1,.92,height),point(i,.92,height),[0,height-1,0]);
    if(i===7||i===15)stroke(k,[point(i,.95,height),point(i+.12,.95,height+3),point(i+.55,.96,height+3.6)],1.05,M.rust);
  }
}

export function pressureDial(k,x=0,y=0,z=0,r=3) {
  k.cylZ(z-1.4,z+.5,x,y,r,12,M.iron);
  k.cylZ(z+.41,z+.85,x,y,r*.79,11,M.enamel);
  stroke(k,[[x-.4,y-.5,z+.89],[x+r*.45,y+r*.48,z+.89]],1.1,M.iron);
}
