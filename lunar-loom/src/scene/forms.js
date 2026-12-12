import { ShapeUtils,Vector2 } from 'three';
import { F_NOLINE,F_EMIT } from '../core/kit.js';
import { M } from '../theme/palette.js';

import {groundPoint as worldPoint, localBasis as basis} from '../core/framing.js';
export const TAU=Math.PI*2;
export const ink=F_EMIT|F_NOLINE;
export {worldPoint,basis};
export const triangulate=p=>ShapeUtils.triangulateShape(p.map(q=>new Vector2(...q)),[]);
export const center=p=>p[0].map((_,i)=>p.reduce((s,q)=>s+q[i],0)/p.length);
export function face(k,P,points,m,inside) {
  k.m(m);const vertices=points.map(q=>P(...q)),ref=P(...inside);
  for(let i=1;i<points.length-1;i++)k.tri(vertices[0],vertices[i],vertices[i+1],ref);
}
export function mark(k,P,start,end,w,m) {k.ribbon(P(...start),P(...end),w,m);}
export function wire(k,P,a,b,sag,width,m) {k.cable(P(...a),P(...b),{sag,width,material:m});}
// Cross-sections are ordered in width/height; a is the length along the machine.
export function sweep(k,P,a0,a1,profile,materials,endM,options={}) {
  const mid=center(profile),before=profile.map(([b,h])=>[a0,b,h]),after=profile.map(([b,h],i)=>[a1+(options.fracture?.[i]??0),b,h]);
  const triangles=triangulate(profile);
  for(const q of triangles){
    if(options.start!==false)face(k,P,q.map(i=>before[i]),endM,[(a0+a1)/2,...mid]);
    if(options.end!==false)face(k,P,q.map(i=>after[i]),endM,[(a0+a1)/2,...mid]);
  }
  const sign=ShapeUtils.isClockWise(profile.map(p=>new Vector2(...p)))?-1:1;
  for(let i=0;i<profile.length;i++){
    const j=(i+1)%profile.length,[b,h]=profile[i],[bb,hh]=profile[j];
    const ref=[(a0+a1)/2,(b+bb)/2-sign*(hh-h)*.05,(h+hh)/2+sign*(bb-b)*.05];
    face(k,P,[before[i],before[j],after[j],after[i]],Array.isArray(materials)?materials[i]:materials,ref);
  }
}
export function box(k,P,a,b,h,w,d,t,m,side=m) {
  sweep(k,P,a,a+w,[[b,h],[b+d,h],[b+d,h+t],[b,h+t]],[side,side,m,side],side);
}
export function patch(k,P,a,b,w,d,h,m,bevel=0) {
  face(k,P,[[a+bevel,b,h],[a+w,b,h],[a+w,b+d-bevel,h],[a+w-bevel,b+d,h],[a,b+d,h],[a,b+bevel,h]],m,[a+w/2,b+d/2,h-2]);
}
export function sidePatch(k,P,a,b,h,w,t,m,cut=0) {
  face(k,P,[[a+cut,b,h],[a+w,b,h],[a+w,b,h+t-cut],[a+w-cut,b,h+t],[a,b,h+t],[a,b,h+cut]],m,[a+w/2,b-1,h+t/2]);
}
export function endPatch(k,P,a,b,h,w,t,m) {
  face(k,P,[[a,b,h],[a,b+w,h],[a,b+w,h+t],[a,b,h+t]],m,[a-1,b+w/2,h+t/2]);
}
export function sectionRing(k,P,a0,a1,outer,inner,front,skin,lining,cut=[]){
  const n=outer.length;
  for(let i=0;i<n;i++){
    const j=(i+1)%n, r=[(outer[i][0]+outer[j][0]+inner[i][0]+inner[j][0])/4,(outer[i][1]+outer[j][1]+inner[i][1]+inner[j][1])/4];
    const q=(n,p)=>[a1+(cut[n]??0),...p[n]];
    const start=(n,p)=>[a0,...p[n]];
    const rref=[(a0+a1)/2,...r];
    face(k,P,[q(i,outer),q(j,outer),q(j,inner),q(i,inner)],front,rref);
    face(k,P,[start(i,outer),start(j,outer),start(j,inner),start(i,inner)],front,rref);
    face(k,P,[start(i,outer),start(j,outer),q(j,outer),q(i,outer)],Array.isArray(skin)?skin[i]:skin,rref);
    face(k,P,[start(i,inner),start(j,inner),q(j,inner),q(i,inner)],lining,rref);
  }
}
export function oct(b,h,w,d,bevel){
 const x=w/2,y=d/2,f=bevel;
 return [[b-x+f,h-y],[b+x-f,h-y],[b+x,h-y+f],[b+x,h+y-f],[b+x-f,h+y],[b-x+f,h+y],[b-x,h+y-f],[b-x,h-y+f]];
}
export function pipe(k,P,a0,a1,b,h,r,m,n=10,r2=r){
 const prof=Array.from({length:n},(_,i)=>{const t=(i+.5)*TAU/n;return [b+r*Math.cos(t),h+r*Math.sin(t)];});
 if(r2===r){sweep(k,P,a0,a1,prof,m,m);return;}
 const inner=prof.map(([y,z])=>[b+(y-b)*r2/r,h+(z-h)*r2/r]);
 for(let i=0;i<n;i++){const j=(i+1)%n;face(k,P,[[a0,...prof[i]],[a0,...prof[j]],[a1,...inner[j]],[a1,...inner[i]]],m,[(a0+a1)/2,b,h]);}
 face(k,P,inner.map(p=>[a1,...p]),m,[a0,b,h]);
}
export function beam(k,P,a,b,width,m){
  const A=P(...a),B=P(...b),d=B.map((x,i)=>x-A[i]),cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],unit=p=>p.map(x=>x/(Math.hypot(...p)||1));
  const v=unit(cross(d,Math.abs(d[1])>Math.hypot(d[0],d[2])*4?[1,0,0]:[0,1,0])),w=unit(cross(d,v));
  const mat=Array.isArray(m)?m:[m,m,m,m];
  const pts=base=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>base.map((x,i)=>x+width*.5*(v[i]*s+w[i]*t)));
  const pp=pts(A),qq=pts(B),inside=A.map((x,i)=>(x+B[i])/2);
  for(let i=0;i<4;i++){const j=(i+1)%4;k.m(mat[i]).quad(pp[i],pp[j],qq[j],qq[i],inside);}
  k.m(mat[0]).quad(...pp,inside).quad(...qq,inside);
}
export const stencilFont={
 '0':['111','101','101','101','111'],'7':['111','001','010','010','010'],'R':['110','101','110','101','101'],'4':['101','101','111','001','001'],
 '2':['111','001','111','100','111'],'A':['010','101','111','101','101'],'L':['100','100','100','100','111'],'3':['111','001','011','001','111']
};
export function stencil(k,P,plane,a,b,h,text,scale,m){
 for(let ix=0;ix<text.length;ix++){
  const glyph=stencilFont[text[ix]];if(!glyph)continue;
  glyph.forEach((row,j)=>[...row].forEach((on,i)=>{
    if(on!=='1')return;const x=(ix*4+i)*scale;
    if(plane==='side')sidePatch(k,P,a+x,b,h+(4-j)*scale,scale,scale,m);
    else if(plane==='top')patch(k,P,a+x,b+j*scale,scale,scale,h,m);
    else endPatch(k,P,a,b+x,h+(4-j)*scale,scale,scale,m);
  }));
 }
}
export function rock(k,u,v,h,rise,width,seed,m){
 const [x,,z]=worldPoint(u,v,h);k.rock(x,h+rise*.25,z,width*.7,rise,width*.52,m,seed);
}
