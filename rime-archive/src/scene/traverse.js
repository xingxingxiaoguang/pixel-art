import { M } from '../theme/palette.js';
import { acrossX, poly, ribbon } from './geometry.js';
import { cassette } from './station.js';
export function bridgeBay(k) {
  k.box(-6,-8,12,16,.5,1.3,M.metal);
  for(let z=-7;z<8;z+=3) k.box(-5.8,z,11.6,1.7,1.8,.45,M.steel);
  for(const x of [-6,6]) {
    k.box(x-.65,-8,1.3,16,-1,3.2,M.deep);
    k.box(x-.74,-8,1.5,16,5.7,1.2,M.oxide);
    k.box(x-.78,-8,1.56,2.4,5.71,1.23,M.orange);
    for(const z of [-8,0,8]) k.box(x-.6,z-.55,1.2,1.1,2.1,3.8,M.corrosion);
    for(const [a,b] of [[-8,0],[8,0]]) ribbon(k,[x,2.4,a],[x,5.8,b],1,M.steel);
  }
}
export function grate(k){
  k.box(-8,-8,16,16,-1.2,1.2,M.metal);
  for(let z=-7;z<8;z+=3) k.box(-7,z,14,1.65,0,.45,M.steel);
  for(const x of [-8,7]) k.box(x,-8,1,16,0,.6,M.deep);
}
export function crawler(k) {
  // Wheels share one visible continuous belt on each side.
  for(const x of [-7.1,4.6]) {
    const belt=[[-13,2],[-11,0],[10,0],[13,3],[13,5],[10,7],[-9,7],[-13,5]];
    acrossX(k,x,x+2.8,belt,[M.black,M.black,M.black,M.deep,M.deep,M.metal,M.deep,M.deep],M.black);
    for(const z of [-8,-3,2,7]) {
      k.cylX(x+.05,x+2.95,3.2,z,2.2,10,M.steel);
      k.cylX(x+.02,x+3.08,3.2,z,.85,8,M.metal);
    }
    for(let z=-9;z<11;z+=3) {
      k.box(x,z,2.8,1.2,6.8,.55,M.metal);
      k.box(x,z,2.8,.9,.2,.6,M.metal);
    }
  }
  k.box(-6.4,-11,12.8,23,5.8,2.5,M.red);
  const cabin=[[-1,8],[.5,16],[3,18],[8,17],[12,12],[12,8]];
  acrossX(k,-6,6,cabin,[M.orange,M.chalk,M.chalk,M.lens,M.orange,M.orange],M.orange);
  for(const x of [-6.1,6.1])
    poly(k,[[x,10,1],[x,15.5,1.7],[x,16.7,3.5],[x,16,7.1],[x,12,10],[x,10,10]],M.deep,[0,12,5]);
  k.box(-4,12,8,1.2,8.2,1.4,M.deep);
  for(const x of [-5,3.8]) k.box(x,12.3,1.3,.65,9.9,1.4,M.gold);
  k.box(-5.5,-10,11,7,8.3,3.2,M.metal);
  k.flat(-4,-8.5,6,2,11.5,M.chalk);
  k.box(-5,-10,1.2,7,11.4,.8,M.red); k.box(3,-10,1.2,7,11.4,.8,M.red);
  ribbon(k,[-5.5,11,-5],[-7,25,-7],1,M.deep);
}
export function sled(k){
  for(const x of [-4,4]) {
    k.box(x-1,-7,2,14,.4,.8,M.deep);
    ribbon(k,[x,.7,7],[x,2,9],1.4,M.metal);
  }
  k.box(-5,-6,10,12,1.4,1.2,M.steel);
  cassette(k);
}

// The elevated exchanger uses a travelling rail, a two-leg sling and a suspended cassette.
export function exchange(k) {
  // Four grouted feet survive on different snow levels; only the buried runners span the yard.
  for(const x of [-16,15]) for(const z of [-7,6]) k.tbox(x-2.9,z-2.4,5.8,5.2,-1.2,3,.4,.3,M.glacier);
  k.box(-6,-5,14,9,-.6,1.75,M.metal);
  for(const x of [-4,1,5]) k.box(x,-5.1,1,9.2,1.15,.45,M.patina);
  for(const z of [-7.5,8.5]) k.box(-18,z,37,1,.14,.8,M.steel);
  for(const x of [-16,16]) {
    for(const z of [-6,6]) {
      k.box(x-1.7,z-2,3.4,4,1.6,1.25,M.metal);
      ribbon(k,[x,2,z],[x,22.5,0],2.4,M.oxide);
      ribbon(k,[x,4.2,z*.91],[x,7.1,z*.75],2.6,M.chalk);
    }
    ribbon(k,[x,10,-3.9],[x,10,3.9],1,M.metal);
  }
  k.box(-18,-1.6,37,3.2,22,2.2,M.red);
  k.box(-18,-2,37,4,24.2,1.1,M.patina);
  k.box(-16,-2,7,4,24.24,1.1,M.oxide);
  k.box(2,-2,9,4,24.24,1.1,M.orange);
  k.box(-.5,-2.7,7,5.4,21.7,4.2,M.deep);
  k.cylZ(-3.1,3.1,3,25.8,2.35,12,M.steel);
  k.box(2.5,-.5,1,1,13.2,8.4,M.deep);
  ribbon(k,[3,13.4,0],[-3,9,2],1.1,M.black);
  ribbon(k,[3,13.4,0],[9,9,.7],1.1,M.black);
  k.tbox(-4,-3,14,7,4,5,.5,.4,M.orange);
  k.flat(-1.8,-2,6,2.2,9,M.chalk);
  for(const x of [-2,6.4]) k.box(x,3.55,1.45,.6,4.2,4.3,M.deep);
  k.box(13,5,5,5,1.8,4,M.metal);
  k.flat(13.8,5.6,3.2,2.2,5.8,M.lens);
}

// The pre-fracture line ends in a bent, riveted cantilever where the far foundation was lost.
export function brokenRail(k) {
  for(const z of [-15,-8,0,8]) k.box(-8,z,16,2.3,.2,1.6,M.metal);
  for(const x of [-5.8,5.8]) {
    k.box(x-.6,-16,1.2,27,1.7,1.9,M.deep);
    k.box(x-1,-16,2,27,3.55,.65,M.steel);
    ribbon(k,[x,3.7,11],[x+1,2.5,15],1.6,M.metal);
    ribbon(k,[x+1,2.5,15],[x+.4,-1,19.4],1.5,M.steel);
  }
  k.tbox(-8,-13,3,4,0,7,.5,.3,M.orange);
  k.box(-8,-13,3,4,3.1,1.8,M.chalk);
}
export function salvage(k) {
  k.box(-6,-6,13,12,1.3,2,M.red);
  for(const z of [-4.6,4.6]) {
    k.cylX(-7.5,7.5,1.8,z,1.05,10,M.black);
    for(const x of [-7,6]) k.cylX(x,x+1.15,2,z,1.9,12,M.metal);
  }
  k.cyl(0,0,5.2,3.2,2.6,20,M.black);
  k.cyl(0,0,6,5.8,1.05,20,M.chalk);
  k.cyl(0,0,1.7,6.85,1,10,M.orange);
  for(let i=0;i<5;i++) {
    const a=i*2*Math.PI/5;
    k.cyl(3.8*Math.cos(a),3.8*Math.sin(a),1.1,6.87,.17,8,M.deep);
  }
  let last=[5,5,2];
  for(const p of [[7,.5,6],[14,.3,8],[16,.2,6],[14,.3,4],[19,.28,1],[25,.2,.5]]) {
    ribbon(k,last,p,1.35,M.black);last=p;
  }
}

// One bridge unit retains the load-bearing deck; the sheared handrail is bypassed with a cable.
export function damagedBridge(k) {
  for(const x of [-6,6]) k.box(x-.7,-8,1.4,16,-1,3,M.corrosion);
  k.box(-6,-8,12,16,.4,1.1,M.black);
  for(const [z,slant] of [[-7,0],[-4.5,.5],[-2,1.4],[1.2,.3],[4.6,0],[6.5,0]]) {
    k.m(M.steel).quad([-5.7,1.85,z], [5.7,1.85,z+slant],[5.7,1.85,z+slant+1.5],[-5.7,1.85,z+1.5], [0,0,0]);
  }
  k.box(-5.4,-3.4,4.8,7.5,1.9,.45,M.patina);
  for(const z of [-7.5,7.5]) {
    k.box(5.4,z-.5,1.2,1.1,2,5,M.corrosion);
    k.box(-6.7,z-.5,1.3,1.1,2,4.5,M.oxide);
  }
  k.cable([6,6.8,-8],[6,6.8,8],{sag:1.9,width:1.3,material:M.gold});
  for(const [a,b] of [[[-6,6.5,-8],[-7,5,-3]], [[-7,5,-3],[-10,1.3,-1]], [[-6,6.6,8],[-8,5,4]]]) ribbon(k,a,b,1.6,M.corrosion);
}

// The old railway's mass remains in the chasm: one flange is pinned to the far bank,
// the open web twists toward the water, and the loose end has shed its deck.
export function railWreck(k) {
  const nodes=[[9,-10,1.3],[5,-3,-1.5],[0,4,-6.4],[-4,11,-12.6],[-9.5,16,-11.2],[-13.5,18,-7.3]];
  const point=(s,t,y)=>[t+s/2,y,t-s/2];
  const corner=(i,side,h)=>{
    const [u,v,y]=nodes[i],roll=Math.max(0,i-1)*.38;
    return point(u+side*4.75,v+side*.7,y+h+roll*side);
  };
  for(const side of [-1,1]){
    for(let i=0;i<nodes.length-1;i++) {
      ribbon(k,corner(i,side,0),corner(i+1,side,0),2,M.corrosion);
      ribbon(k,corner(i,side,5.1),corner(i+1,side,5.1),1.55,i===0?M.wind:M.patina);
      ribbon(k,corner(i,side,i%2?0:5),corner(i+1,side,i%2?5:0),1.28,M.oxide);
    }
    ribbon(k,corner(5,side,4.9),point(-17+side*4.5,18,-5-side*2),1.25,M.metal);
  }
  for(const i of [0,1,2,4]) {
    ribbon(k,corner(i,-1,.7),corner(i,1,.7),1.6,M.metal);
    if(i<2) {
      const q=[corner(i,-1,1.2),corner(i,1,1.2),corner(i+1,1,1.2),corner(i+1,-1,1.2)];
      k.m(i===0?M.patina:M.corrosion).quad(...q,[0,-18,0]);
    }
  }
}
