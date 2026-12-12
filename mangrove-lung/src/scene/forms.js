import { M } from '../theme/palette.js';
export const TAU = 2 * Math.PI;
import { groundXZ as groundPoint } from '../core/framing.js';
export const range = n => Array.from({length:n}, (_, i) => i);
export const sample = (n, fn) => range(n+1).map(i => fn(i/n));
export function stroke(k, pts, width, mat) {
  for (let i=1; i<pts.length; i++) k.ribbon(pts[i-1], pts[i], width, mat);
}
export function pipe(k, pts, r, mat, sides=7) {
  const rings=pts.map((p,i) => {
    const prev=pts[Math.max(0,i-1)], next=pts[Math.min(pts.length-1,i+1)];
    const direction=next.map((v,j)=>v-prev[j]);
    const len=Math.hypot(...direction)||1;
    const [a,b,c]=direction.map(v=>v/len);
    const across=Math.hypot(a,c);
    const u=across>0.0001 ? [c/across,0,-a/across] : [1,0,0];
    const v=[b*u[2],c*u[0]-a*u[2],-b*u[0]];
    const radius=Array.isArray(r)?r[i]:r;
    return range(sides).map(j=>p.map((pos,axis)=>pos+radius*(u[axis]*Math.cos(TAU*j/sides)+v[axis]*Math.sin(TAU*j/sides))));
  });
  k.m(mat);
  for(let i=1;i<pts.length;i++) for(let j=0;j<sides;j++){
    const n=(j+1)%sides;
    k.quad(rings[i-1][j],rings[i-1][n],rings[i][n],rings[i][j],pts[i-1]);
  }
  const last=rings.length-1;
  for(let j=0;j<sides;j++) k.tri(rings[last][j],rings[last][(j+1)%sides],pts[last],pts[last-1]);
}
export function elliptical(k, layers, n, mat, opts={}) {
  // Each section has center x/z, elevation, and plan radii. The same meridians join every ring.
  const rings=layers.map(([cx,cz,y,rx,rz])=>range(n).map(j=>{
    const a=TAU*j/n+(opts.twist??0), d=opts.radius?.(a)??1;
    return [cx+rx*Math.cos(a)*d,y,cz+rz*Math.sin(a)*d];
  }));
  for(let i=1;i<layers.length;i++) for(let j=0;j<n;j++){
    const next=(j+1)%n, [x,z,y]=layers[i-1];
    k.m(Array.isArray(mat)?mat[i-1]:mat).quad(rings[i-1][j],rings[i-1][next],rings[i][next],rings[i][j],[x,y,z]);
  }
  const last=rings.length-1, [x,z,y]=layers[last];
  k.m(opts.cap??(Array.isArray(mat)?mat[mat.length-1]:mat));
  for(let j=0;j<n;j++) k.tri(rings[last][j],rings[last][(j+1)%n],[x,y,z],[x,y-1,z]);
  return rings[last];
}
export function wave(k,x,z,s=1) {
  // Long strokes parallel to the horizon, joined into short pairs on the leeward side.
  const fromScreen=(u,v)=>{const [dx,dz]=groundPoint(u*s,v*s);return [x+dx,.17,z+dz]};
  stroke(k,[fromScreen(-7,0),fromScreen(0,0),fromScreen(3,-1),fromScreen(8,-1)],1,M.current);
  stroke(k,[fromScreen(3,2),fromScreen(8,2)],1,M.foam);
}

// Mount a reusable subassembly into its parent while preserving the native-pixel geometry.
export function mount(k, build, x, y, z) {
  const offset=k.pos.length;
  build(k);
  for(let i=offset;i<k.pos.length;i+=3){
    k.pos[i]+=x*k.scale[0];k.pos[i+1]+=y*k.scale[1];k.pos[i+2]+=z*k.scale[2];
  }
}

export { groundPoint };
