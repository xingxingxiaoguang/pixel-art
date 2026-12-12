import { M } from '../theme/palette.js';
import { acrossX, poly, ribbon } from './geometry.js';

export function habitat(k) {
  const sec=[[-11,0],[-11,6],[-8.5,13],[-4,17],[3,18],[8.5,14],[11,7],[11,0]];
  acrossX(k,-14,15,sec,[M.corrosion,M.oxide,M.patina,M.wind,M.patina,M.oxide,M.corrosion,M.black],M.oxide);
  for(const x of [-12,0,12]) {
    for(let i=1;i<7;i++) {
      const [a,b]=sec[i-1],[c,d]=sec[i];
      k.m(M.red).quad([x,b+.2,a],[x+1,b+.2,a],[x+1,d+.2,c],[x,d+.2,c],[0,5,0]);
    }
  }
  k.wallWithOpenings('x',15,-8,8,0,11,M.orange,[{kind:'door',at:-5,w:9,h:10,frame:M.red,fill:M.black}]);
  k.wallX(15,-3,2,5,9,M.gold,1,.5);
  k.wallX(15,-2,2,5.2,6,M.lamp,1,.58);
  k.box(15,-6,4,11,0,1.6,M.steel);
  k.cyl(-8,-2,1.4,16,8,8,M.metal);
  k.cyl(-8,-2,2,23,1.4,8,M.steel);
  poly(k,[[-9,18.3,2],[-3,18.3,2],[0,15.1,8],[-6,14.9,8.3]],M.corrosion,[0,5,0]);
  poly(k,[[2,17.8,3.8],[10,17.9,3.7],[11,16.1,6.8],[5,16.7,6.7]],M.wind,[0,5,0]);
}
export function receiver(k) {
  k.tbox(-6,-6,12,12,0,2.5,1,1,M.steel);
  k.cyl(0,0,2,2.5,22,8,M.black);
  for(const [x,z] of [[-6,-4],[5,-4],[0,6]]) ribbon(k,[x,1,z],[0,14,0],1.4,M.steel);
  k.cyl(0,0,2.6,8,3,8,M.orange);
  k.box(-2,-2,4,4,23,3,M.red);
  const point=(r,a)=>[r*Math.cos(a),26+r*Math.sin(a)*.61+r*r*.025,1-r*Math.sin(a)*.7+r*r*.016];
  const hub=[0,26,1], n=20;
  for(let i=0;i<n;i++) {
    const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n;
    k.m(i%4===0?M.steel:M.chalk).tri(hub,point(13,a),point(13,b),[0,20,-4]);
    ribbon(k,point(13,a),point(13,b),1,M.deep);
  }
  for(const i of [1,8,15]) ribbon(k,point(12,i*2*Math.PI/n),[0,40,9],1,M.metal);
  k.box(-1,8,2,2,39,3,M.gold);
}
export function cassette(k) {
  k.box(-7,-4,14,8,0,2,M.black);
  k.tbox(-7,-4,14,8,2,5,.6,.5,M.orange);
  k.flat(-4.5,-3.1,8,2.5,7,M.chalk);
  for(const x of [-5,4]) k.box(x,3.7,1.5,.6,2,4,M.deep);
  k.box(6,-2,1,4,5,2,M.red);
}
export function marker(k){
  k.box(-2,-2,4,4,0,1.2,M.deep);
  k.box(-.6,-.6,1.2,1.2,1,17,M.orange);
  for(const y of [3,8,13]) k.box(-.68,-.68,1.36,1.36,y,2,M.chalk);
  poly(k,[[0,18,0],[9,14,1],[5,13,1.3],[0,14,0]],M.red,[0,12,-3]);
}
export function surveyor(k) {
  for(const x of [-1.7,.3]) k.box(x,0,1.5,2,0,3.5,M.deep);
  k.tbox(-2.2,-1.2,4.4,3,2.8,3.9,.2,0,M.orange);
  k.rock(0,7.2,0,2.25,2,2.1,M.chalk,17);
  k.box(-1.1,1.4,2.4,.7,6.7,1.4,M.black);
  k.box(-1.7,-2.5,3,1.5,3.5,2.8,M.steel);
}

export function corer(k) {
  k.box(-6,-5,13,11,0,1.5,M.metal);
  for(const [x,z] of [[-8,-4],[7,-5],[1,7]]) {
    k.box(x-2,z-1.2,4,2.4,0,.9,M.deep);
    ribbon(k,[x,1,z],[0,24,0],1.65,M.steel);
    ribbon(k,[x*.84,4.7,z*.84],[x*.72,7.1,z*.72],2.3,M.orange);
  }
  k.cyl(0,0,1.85,1,15,8,M.black);
  k.cyl(0,0,2.8,13,4,8,M.orange); k.cyl(0,0,1.35,17,7.8,8,M.metal);
  k.box(-3,-1.7,6,3.4,23.7,2.5,M.orange);
  k.cable([0,24,0],[5,7,-4],{sag:4,width:1,material:M.deep});
  for(let i=0;i<3;i++) k.cylX(-3,7,1.85,-7-i*1.9,.85,8,M.lens);
  k.box(-3,-13,2,7,0,1.2,M.red); k.box(5,-13,2,7,0,1.2,M.red);
}

// A half-buried passive vault. Its exposed mouth takes the same cassette sled as the main ark.
export function vault(k) {
  const profile=[[-13,0],[-11,7],[-6,13],[-1,16],[5,16],[10,10],[12,0]];
  acrossX(k,-16,14,profile,[M.ice,M.wind,M.snow,M.snow,M.chalk,M.glassIce,M.glacier],M.glacier);
  const faceAt=(x,coords,mat)=>poly(k,coords.map(([z,y])=>[x,y,z]),mat,[x-5,4,0]);
  faceAt(14.1,[[-8,0],[-8,7],[-4,12],[3,12],[8,7],[8,0]],M.orange);
  faceAt(14.3,[[-6,0],[-6,7],[-3,10],[2,10],[6,6],[6,0]],M.black);
  faceAt(14.5,[[-3,1],[-3,7],[2,7],[2,1]],M.gold);
  faceAt(14.7,[[-3,1],[-3,6.5],[-2,6.5],[-2,1]],M.red);
  k.box(14,-7,6,14,0,.8,M.steel);
  for(const z of [-4,3]) k.box(14,z,8,1.25,.8,.5,M.deep);
  k.cyl(-9,-1,1.6,14,5,8,M.metal);
  k.cyl(-9,-1,2.3,18,1.5,8,M.red);
}

// This exposed vault was forced apart on the same seam as the old transport line.
export function splitVault(k) {
  const section=[[-13,.1],[-12,7],[-7,14],[-1,17],[5,16],[10,9],[12,.1]];
  const colors=[M.glacier,M.ice,M.wind,M.snow,M.wind,M.glacier,M.deep];
  acrossX(k,-18,-8,section,colors,M.corrosion);
  for(let i=1;i<section.length;i++) {
    const [z,y]=section[i-1],[zz,yy]=section[i];
    const cut=[-3,0,-5,-2,-3,2,0];
    k.m(colors[i-1]).quad([-8,y,z],[cut[i-1],y+.35,z], [cut[i],yy+.35,zz],[-8,yy,zz],[-11,4,0]);
  }
  for(const x of [5,11]) {
    ribbon(k,[x,1,-8],[x+1,11,-4],2,M.metal);
    ribbon(k,[x+1,11,-4],[x+3.5,14,2],1.65,M.corrosion);
  }
  k.box(-1,-2,14,6,.25,3,M.black);
  for(const x of [0,4,8]) k.box(x,-1.6,2.7,4.7,3,4,M.patina);
  // Angular fragments of the thrown door curl away from the exposed drawers.
  poly(k,[[12,.4,1],[20,.6,4],[17,5,9],[11,6,6]],M.patina,[12,0,0]);
  poly(k,[[11,6,6],[17,5,9],[16,3,12],[10,3.2,9]],M.oxide,[12,2,0]);
  for(const [x,z,w,h] of [[1,5,3,17],[-3,9,2.6,11],[5,7,1.6,8]]) {
    const a=[x-w,0,z],b=[x+w,0,z],c=[x,0,z+w],t=[x+4,h,z-.7];
    k.m(M.ice).tri(a,b,t,[x,1,z+.5]);k.m(M.glassIce).tri(b,c,t,[x,1,z+.1]);k.m(M.glacier).tri(c,a,t,[x,1,z+.1]);
  }
}
export function deadArray(k) {
  // An ice-loaded troposcatter reflector folded onto the old elevated feeder.
  const toe=[-9,0,0],rear=[3,0,-9],knee=[2,18,-2],head=[10,30,-1];
  for(const [a,b,w] of [[toe,knee,3],[rear,knee,2.6],[[-2,0,7],knee,2.2],[knee,head,3.8]]) ribbon(k,a,b,w,M.skyiron);
  for(const [x,z] of [[-9,0],[3,-9],[-2,7]]) k.box(x-2,z-2,4,4,0,2,M.skymid);
  const p=(r,a)=>{
    const sag=Math.max(0,Math.sin(a-1.1));
    return [11+r*Math.cos(a)*.92+r*Math.sin(a)*.48+sag*r*.24,28+r*Math.sin(a)*.65-r*Math.cos(a)*.26+.006*r*r-sag*r*.28,-2-r*Math.sin(a)*.62+.010*r*r];
  };
  const n=21,rad=22;
  for(let i=0;i<n;i++) {
    const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;
    const lost=i>5&&i<13;
    if(!lost && i%5!==2) {
      k.m(i%4===0?M.skyiron:M.skymid).quad(p(rad*.30,a),p(rad*.30,b),p(rad,b),p(rad,a),[5,15,-20]);
    }
    if(i%2===0) ribbon(k,p(0,a),p(lost?rad*(i===8?.9:.48):rad,a),1.35,M.skyiron);
    if(!lost) ribbon(k,p(rad,a),p(rad,b),1.6,M.skyiron);
  }
  // Torn feeder trunk stretches in the leeward direction, leaving a visible break in its lattice.
  const back=[7,16,-6],end=[39,1,1],front=[40,1,5];
  ribbon(k,back,end,2.1,M.skyiron); ribbon(k,[8,21,-5],front,2.1,M.skymid);
  for(let i=0;i<6;i++){
    const x=8+i*5,y=17-i*2.55;
    ribbon(k,[x,y,-5+i],[x+5,y+1.25,-4+i],1,M.skyiron);
  }
}
