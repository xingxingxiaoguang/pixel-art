import { M } from '../theme/palette.js';
import { beam,box,ink,mark,oct,patch,pipe,sidePatch,stencil,sweep,wire } from './forms.js';

export function insulator(k,P){
 box(k,P,-6,-4,.1,12,8,2.1,M.iron,M.gun);
 for(const b of [-2.2,2.2]){
  pipe(k,P,-4.8,4.8,b,5.2,1.8,M.steel);
  for(const a of [-3.6,-1.2,1.2,3.6])pipe(k,P,a-.55,a+.55,b,5.2,3.4,M.ivory);
 }
}
export function switchbox(k,P){
 box(k,P,-9,-6,0,18,12,2,M.iron);sweep(k,P,-8,7,oct(0,8.5,10.5,13,1.6),M.repair,M.gun);
 for(const b of [-3.3,0,3.3]){pipe(k,P,7,8.3,b,9.5,1.25,M.panel);}
 sidePatch(k,P,-7,5.4,5,8.5,4.7,M.black);
 k.f(ink);sidePatch(k,P,-6.1,5.53,7.6,5.8,.8,M.cyan);k.f(0);
 for(const a of [2.3,4.8])sidePatch(k,P,a,5.5,3.8,1.1,5,M.gun);
}
export function gantry(k,P){
 // Two feet are separated in depth. The broken truss rises behind the machine, with the winch over the trench.
 for(const b of [-10,9]){
  box(k,P,-16,b-4,-1,16,9,3.4,M.panel,M.gun);
  beam(k,P,[-13,b,2],[-5,b,57],4.2,M.iron);
  beam(k,P,[-2,b,2],[-5,b,57],4.5,M.steel);
  for(let z=5;z<42;z+=8)beam(k,P,[-12+z*.125,b,z],[-2.4-z*.04,b,z+7],1.8,M.iron);
 }
 for(const h of [14,32,48,54])beam(k,P,[-6,-10,h],[-6,9,h],2.8,M.steel);
 for(const b of [-8,7]){
  beam(k,P,[-15,b,55],[37,b,48],4,M.steel);
  beam(k,P,[-15,b,62],[38,b,53],2.7,M.panel);
  for(let x=-14;x<34;x+=8)beam(k,P,[x,b,60-(x+14)*.16],[x+6,b,54-(x+14)*.13],2,M.iron);
 }
 for(const x of [-11,3,15,28,35])beam(k,P,[x,-8,55-(x+11)*.14],[x,7,55-(x+11)*.14],1.9,M.iron);
 sweep(k,P,-18,-6,oct(0,57,22,14,3),M.panel,M.gun);
 box(k,P,19,-5,46,10,11,5,M.orange,M.iron);
 for(const a of [21,27])mark(k,P,[a,2,47],[a-1,2,21],1.05,M.gun);
 beam(k,P,[18,2,20],[28,2,20],2,M.iron);
}
export function liftBed(k,P){
 sweep(k,P,-15,15,oct(0,4.5,21,5,1.9),M.panel,M.iron);
 for(const a of [-12,9])for(const b of [-9.2,7])box(k,P,a,b,.5,5,3,2.8,M.black);
 for(const b of [-9,9])beam(k,P,[-13,b,7],[13,b,7],1.1,M.iron);
}
export function streetDeck(k,P,a,b,h,w,d){
 box(k,P,a,b,h-2,w,d,2,M.steel,M.gun);
 for(let s=a+2.4;s<a+w-1;s+=3.2)patch(k,P,s,b+.5,.7,d-1,h+.07,M.gun);
 for(let x=a+3;x<a+w-1;x+=11) {
   beam(k,P,[x,b+d,h],[x,b+d,h+5.1],.94,M.steel);
   mark(k,P,[x,b+d,h+5],[Math.min(a+w,x+10),b+d,h+5],.9,M.panel);
 }
}

// A counterbalanced cantilever, seen broadside to the press. The two booms are deep open trusses
// and the hook only drops to the height of the liner being removed.
export function derrick(k,P) {
 for(const b of [-9,8]){
  box(k,P,-21,b-4,-1,32,9,4,M.panel,M.iron);
  beam(k,P,[-18,b,2],[-6,b,72],5.4,M.iron);
  beam(k,P,[8,b,2],[-4,b,72],5.1,M.steel);
  for(const h of [12,26,40,55])beam(k,P,[-18+h*.17,b,h],[8-h*.155,b,h+9],2.2,M.iron);
  beam(k,P,[-9,b,72],[-2,b,84],5,M.steel);
 }
 for(const h of [17,41,60,73])beam(k,P,[-6,-9,h],[-6,8,h],3.0,M.iron);
 // Boom has a deep balancing tail and tapers to a fork that carries two independent sheaves.
 const top=a=>78-.17*a;
 for(const b of [-8,7]){
  beam(k,P,[-27,b,top(-27)], [55,b,top(55)],3.8,M.steel);
  beam(k,P,[-27,b,top(-27)-11],[55,b,top(55)-6],4.4,M.iron);
  for(let a=-24;a<52;a+=11)beam(k,P,[a,b,top(a)-10],[a+8.2,b,top(a+8.2)-1],2.7,M.panel);
 }
 for(const a of [-24,-6,12,30,50])beam(k,P,[a,-8,top(a)],[a,7,top(a)],2,M.iron);
 sweep(k,P,-30,-17,oct(0,78,25,16,3),[M.black,M.gun,M.gun,M.iron,M.panel,M.steel,M.iron,M.black],M.iron);
 for(const a of [-29,-25,-21])sectionRingLocal(k,P,a);
 box(k,P,43,-4,63.3,10,8,6.3,M.orange,M.iron);
 for(const a of [44,50]) {
  mark(k,P,[a,.5,64.5],[a,.5,36],1.05,M.gun);
  mark(k,P,[a,.5,36],[47,.5,32],1.1,M.steel);
 }
 // Vacancy in the tower is large enough to see the far ridge through it.
 for(let h=12;h<55;h+=4)beam(k,P,[2-h*.11,9.9,h],[5-h*.11,9.9,h],.85,M.steel);
}
function sectionRingLocal(k,P,a){
 box(k,P,a,-12.4,78,1.1,24.8,5.8,M.steel,M.iron);
}
