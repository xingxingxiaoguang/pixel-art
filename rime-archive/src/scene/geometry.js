import { Kit, F_NOLINE } from '../core/kit.js';
import { G, V } from '../config.js';
export { groundPoint as screenGround } from '../core/framing.js';
export function place(world, make, x,z,y=0,yaw=0,scale=1,cast=true) {
  const k=new Kit();
  make(k);
  const mesh=world.addMesh(k,cast);
  mesh.position.set(x*G,y*V,z*G);
  mesh.rotation.y=yaw;
  mesh.scale.setScalar(scale);
  const kind = Object.entries(world.kinds ?? {}).find(([key, [fn]]) => fn === make)?.[0];
  if (kind) mesh.name = kind + ' @ ' + Math.round(x-z) + ',' + Math.round((x+z)/2);
  return mesh;
}
export function poly(k,pts,mat,ref) {
  k.m(mat);
  for(let i=1;i<pts.length-1;i++) k.tri(pts[0],pts[i],pts[i+1],ref);
}
export function face(k,pts,m) {
  const a=pts[0];
  poly(k,pts,m,[a[0],a[1]-1,a[2]]);
}
export function ribbon(k,a,b,w,mat) { k.f(F_NOLINE).ribbon(a,b,w,mat).f(0); }
export function acrossX(k,xa,xb,section,mats,cap) {
  const c=[(xa+xb)/2,10,0];
  for(let i=0;i<section.length;i++) {
    const j=(i+1)%section.length;
    const [z,y]=section[i],[z1,y1]=section[j];
    k.m(mats[i]??cap).quad([xa,y,z],[xb,y,z],[xb,y1,z1],[xa,y1,z1],c);
  }
  for(const x of [xa,xb]) poly(k,section.map(([z,y])=>[x,y,z]),cap,c);
}
