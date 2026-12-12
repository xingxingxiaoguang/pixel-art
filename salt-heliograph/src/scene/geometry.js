// u points along the horizon, v advances over the salt bed; the result is regular Kit x/z.
import { groundXZ as ground, groundPoint as point } from '../core/framing.js';
export { ground, point };
export function floorPolygon(k, coords, height, mat) {
  const pts = coords.map(([u,v]) => point(u,v,height));
  const ref = [...pts[0]];
  ref[1]--;
  k.m(mat);
  for(let i=1;i<pts.length-1;i++) k.tri(pts[0],pts[i],pts[i+1],ref);
}
export function screenLine(k,x,z,y,du,dv,dh,width,mat) {
  const [dx,dz] = ground(du,dv);
  k.ribbon([x,y,z],[x+dx,y+dh,z+dz],width,mat);
}
export function prism(k,loop,y,h,mat,edge=mat) {
  const mid = loop.reduce((c,p)=>[c[0]+p[0]/loop.length,c[1]+p[1]/loop.length],[0,0]);
  const ref = [mid[0],y-h/2,mid[1]];
  k.m(mat);
  for(let i=1;i<loop.length-1;i++)
    k.tri([loop[0][0],y,loop[0][1]],[loop[i][0],y,loop[i][1]],[loop[i+1][0],y,loop[i+1][1]],ref);
  k.m(edge);
  for(let i=0;i<loop.length;i++) {
    const a=loop[i], b=loop[(i+1)%loop.length];
    k.quad([a[0],y-h,a[1]],[b[0],y-h,b[1]],[b[0],y,b[1]],[a[0],y,a[1]],ref);
  }
}
