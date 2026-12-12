import { mulberry32 } from '../core/kit.js';
import { M } from '../theme/palette.js';
import { basis,face,worldPoint,rock,mark,sweep,patch } from './forms.js';
export const paintGround=null;
const identity=worldPoint;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), smooth=(a,b,x)=>{const y=clamp((x-a)/(b-a),0,1); return y*y*(3-2*y);};
const ridge=(x,m,w)=>Math.exp(-(((x-m)/w)**2));
const craters=[[34,39,179,70,26],[-178,81,55,22,15],[175,-43,62,25,12],[198,83,48,18,11],[-52,-64,27,12,8],[53,123,24,9,7],[-250,-19,38,13,8]];
function cup(u,v,x,z,rx,rz,drop) {
 const a=Math.atan2((v-z)/rz,(u-x)/rx), r=Math.hypot((u-x)/rx,(v-z)/rz)*(1+.031*Math.sin(3*a+.4)+.03*Math.cos(5*a-.9));
 if(r>1.4)return 0;
 const floor=-drop*(1-smooth(.49,.91,r));
 const bench=drop*.18*(1-smooth(.50,.56,r)) * smooth(.37,.44,r);
 return floor+bench+drop*.36*ridge(r,.94,.075)+drop*.09*ridge(r,1.05,.09);
}
const peaks=[[-310,9],[-257,13],[-233,18],[-207,15],[-184,39],[-173,44],[-159,41],[-131,16],[-106,14],[-89,16],[-78,27],[-65,32],[-50,22],[-29,15],[-8,11],[16,12],[40,17],[66,24],[82,22],[96,19],[109,34],[121,36],[139,33],[157,45],[170,47],[182,52],[203,46],[224,39],[249,23],[278,31],[320,22]];
function crest(u){
 let i=1;while(i<peaks.length-1&&u>peaks[i][0])i++;
 const [x,a]=peaks[i-1],[y,b]=peaks[i],t=clamp((u-x)/(y-x),0,1);
 return a+(b-a)*t+0.45*Math.sin(u*.68)+1.1*Math.sin(u*.19);
}
export function elevation(u,v) {
 let h=3*Math.sin(u*.019-v*.032)+1.2*Math.sin(v*.105+u*.008)+1.4*Math.cos((u+v)*.047);
 for(const args of craters)h+=cup(u,v,...args);
 // A single thrust escarpment runs below the distant station, with eroded saddles between plateaux.
 const divide=-68+6*Math.sin(u*.031)+3*Math.sin(u*.073);
 const d=v-divide, ridgeH=crest(u)*.19*Math.exp(-(d*d)/(d>0?95:180));
 h+=ridgeH*(.82+.18*Math.cos((u-d*1.5)*.21));
 // 闸前挖平一段坡肩。取高、表面法线和落脚点都从同一地貌读取。
 const apron=(1-smooth(30,46,Math.abs(u+112)))*(1-smooth(7,15,Math.abs(v-68)));
 return h-Math.max(0,h-4.8)*apron;
}
export function landscape(k) {
 const rng=mulberry32(917);const cells=[];
 // Shared vertices ensure that raking sunlight travels continuously across the rim into the work pit.
 const pts=[];
 for(let j=0;j<=73;j++){
  const row=[];for(let i=0;i<=99;i++){
   const u=-345+i*7+(i%99===0?0:(rng()-.5)*3.1),v=-69+j*3.55+(j%73===0?0:(rng()-.5)*.80)+(7*Math.sin(u*.031)+2.4*Math.sin(u*.070))*Math.exp(-j*.11);
   row.push([u,v,elevation(u,v)]);
  }pts.push(row);
 }
 for(let j=0;j<pts.length-1;j++)for(let i=0;i<pts[j].length-1;i++){
  const a=pts[j][i],b=pts[j][i+1],c=pts[j+1][i+1],d=pts[j+1][i];
  for(const f of ((i+j)%3?[ [a,b,c],[a,c,d] ]:[ [a,b,d],[b,c,d] ])){
   const [u,v,h]=f[0];const rise=Math.max(...f.map(p=>p[2]))-Math.min(...f.map(p=>p[2]));
   let mat=v<-65 ? M.farrock : h < -17 ? M.ash : M.mare;
   // Interpolate regolith normals across the tessellation; exposed high scarps retain a small angular component.
   const first=k.nor.length;
   face(k,identity,f,mat,[u,v,h-70]);
   for(let j=first;j<k.nor.length;j+=3){
     const wx=k.pos[j]/k.scale[0],wz=k.pos[j+2]/k.scale[2],x=wx-wz,z=(wx+wz)/2;
     const gU=(elevation(x+2,z)-elevation(x-2,z))/4,gV=(elevation(x,z+2)-elevation(x,z-2))/4;
     const m=k.scale[1]/k.scale[0],n=[-(gU+.5*gV)*m,1,(gU-.5*gV)*m],len=Math.hypot(...n);
     const blend=v< -68?.23:rise>4.8?.17:.04;const o=n.map((q,i)=>q/len*(1-blend)+k.nor[j+i]*blend);
     const l=Math.hypot(...o);for(let i=0;i<3;i++)k.nor[j+i]=o[i]/l;
   }
  }
 }
 // Ejecta is concentrated in rays from the impact and along exposed layers.
 const scars=mulberry32(15672);
 for(let i=0;i<178;i++) {
   const u=scars()*595-297,v=scars()*247-84;
   if(v< -65 && i%2)continue;
   const w=3+scars()**2*24,angle=-.18+.26*Math.sin(u*.011+v*.041),ax=w*Math.cos(angle),az=w*Math.sin(angle);
   const hh=(x,z)=>[x,z,elevation(x,z)+.43];
   const m=i%5===0?M.tuff:i%4===0?M.basalt:M.ash;
   face(k,identity,[hh(u,v),hh(u+ax*.7,v+az-.5),hh(u+ax,v+az),hh(u+ax*.34,v+az+.7)],m,[u,v,-70]);
 }
 const clusters=[[-258,81,16],[-221,35,10],[-183,67,8],[-89,99,9],[-27,116,8],[88,90,8],[166,75,10],[218,42,12],[163,-54,14],[84,-69,12],[-31,-62,9],[-168,-79,8]];
 for(const [u,v,n] of clusters)for(let i=0;i<n;i++){
  const x=u+(scars()-.5)*32,z=v+(scars()-.5)*14,s=2+scars()**2*5.3;
  rock(k,x,z,elevation(x,z),s*.55,s,i+181,(i%4?M.basalt:M.strata));
 }
}
function bluff(k,P,len,height,depth,seed) {
 const rnd=mulberry32(seed);let prev;
 for(let i=0;i<12;i++){
  const t=i/11,x=(t-.5)*len;
  const r=(Math.sin(t*Math.PI)**.35), h=1+r*(height*(.72+rnd()*.28)), sl=(rnd()-.5)*2.5;
  const prof=[[x,-depth*.65,0],[x,-depth*.34,h*.73],[x,sl,h],[x,depth*.19,h*.79],[x,depth*.22,h*.62],[x,depth*.37,h*.54],[x,depth*.37,h*.40],[x,depth*.45,h*.30],[x,depth*.52,0]];
  if(prev)for(let j=0;j<prof.length-1;j++)face(k,P,[prev[j],prof[j],prof[j+1],prev[j+1]],[M.mare,M.strata,M.shale,M.basalt,M.tuff,M.basalt,M.shale,M.basalt][j],[(x+prev[j][0])/2,-2,-15]); prev=prof;
 }
}
export function bluffAsset(k,P){bluff(k,P,56,15,19,522);}
export function regolith(k,P){
 sweep(k,P,-12,12,[[-12,-2],[12,-2],[12,0],[-12,0]],[M.basalt,M.ash,M.mare,M.ash],M.ash);
 for(const [a,b,w] of [[-9,-5,8],[-3,3,12],[-6,6,5]])face(k,P,[[a,b,.2],[a+w,b-1,.2],[a+w-2,b+.5,.2],[a+1,b+1,.2]],M.strata,[a,b,-5]);
}
export function craterAsset(k,P) {
 const radii=[0,.43,.59,.78,.88,1,1.17], heights=[-5,-4.7,-3.1,.7,4.8,2.6,0],n=38;
 const pt=(i,j)=>{const a=i*Math.PI*2/n,r=radii[j]*(1+.035*Math.sin(5*a)+.025*Math.sin(3*a));return[33*r*Math.cos(a),25*r*Math.sin(a),heights[j]];};
 for(let j=1;j<radii.length;j++)for(let i=0;i<n;i++)face(k,P,[pt(i,j-1),pt(i+1,j-1),pt(i+1,j),pt(i,j)],[M.ash,M.mare,M.basalt,M.strata,M.shale,M.mare][j-1],[0,0,-14]);
}
export function shelves(k) {
 for(const [u,v,l,ang,h,d,s] of [[-220,116,115,.24,22,24,11],[170,138,139,-.26,23,30,25],[-175,22,100,-.37,11,24,81],[154,-53,70,-.26,12,30,91]]){
  const P=basis(u,v,elevation(u,v)-3,ang);bluff(k,P,l,h,d,s);
 }
}
