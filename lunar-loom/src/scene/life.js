import { M } from '../theme/palette.js';
import { beam,box,face,ink,mark,oct,patch,pipe,sectionRing,sidePatch,stencil,sweep,wire } from './forms.js';

export function person(k,P) {
 for(const b of [-1.35,1.2]){
   beam(k,P,[0,b,1],[.4,b,4.8],1.65,M.gun);
   box(k,P,-.9,b-.9,.2,2.7,1.7,1.3,M.iron);
 }
 sweep(k,P,-1.7,1.6,oct(0,6.5,4.5,4.8,.8),M.ivory,M.ivory);
 box(k,P,-2,-1.1,4.3,1.1,2.6,4.9,M.oxide);
 for(const b of [-2.5,2.5]) {
   beam(k,P,[0,b,7.8],[1.4,b+.2,5],1.4,M.panel);
   beam(k,P,[1.4,b+.2,5],[2.3,b,5.3],1.2,M.gun);
 }
 sweep(k,P,-1,1.5,oct(0,9.8,4.4,3.9,1),M.pale,M.pale);
 sweep(k,P,1.45,1.83,oct(0,9.9,3.9,2.5,.6),M.black,M.black);
 k.f(ink);mark(k,P,[1.87,-1,10.3],[1.87,.3,10.5],.7,M.lamp);k.f(0);
}
export function airlock(k,P) {
 const rim=oct(0,11,25,22,4),hole=oct(0,11,17,16,2.4);
 sweep(k,P,-10,5,oct(0,11,29,24,4.6),[M.gun,M.iron,M.panel,M.iron,M.ivory,M.panel,M.gun,M.iron],M.gun);
 sectionRing(k,P,4.9,8,rim,hole,M.panel,M.steel,M.rubber);
 sectionRing(k,P,4.95,7.6,oct(0,11,17,16,2.4),oct(0,11,14,13.4,2),M.oxide,M.iron,M.iron);
 sweep(k,P,4,5.7,oct(0,11,14,13.4,2),M.iron,M.steel);
 mark(k,P,[5.89,0,4.8],[5.89,0,17.4],1.1,M.black);
 for(const b of [-4,3]){mark(k,P,[6,b,10],[6,b+2,10],1.4,M.pane);}
 for(const b of [-9.6,9.6]) {
  mark(k,P,[8.05,b,8],[8.05,b,14],1.35,M.gun);
  mark(k,P,[8.15,b,10],[8.15,b,12],1.4,M.orange);
 }
 box(k,P,7,-10,.1,9,20,1.3,M.steel,M.gun);
 for(const a of [9,11,13,15])patch(k,P,a,-8.8,.7,17.4,1.5,M.gun);
 k.f(ink);mark(k,P,[8.1,-5.7,19.4],[8.1,5.7,19.4],1.4,M.lamp);k.f(0);
}
export function refuge(k,P) {
 const hull=[[-19,0],[19,0],[21,4],[20,17],[14,24],[0,28],[-14,25],[-21,18],[-23,7]];
 sweep(k,P,-40,18,hull,[M.black,M.gun,M.panel,M.panel,M.ivory,M.ivory,M.steel,M.iron,M.iron],M.panel);
 for(const a of [-37,-23,-8,10]){
   const outer=hull.map(([b,y])=>[b*1.035,(y-12)*1.05+12]);
   sectionRing(k,P,a,a+2.1,outer,hull,M.steel,M.iron,M.iron);
 }
 // The last pressure shell is buried up to the sill. The face can be changed without rebuilding the rock.
 const E=(a,b,h)=>P(19+a,b,h-.2);airlock(k,E);
 for(const [a,h,w,t] of [[-34,6,9,6],[-21,10,13,4],[-9,5,15,7]]) {
   sidePatch(k,P,a,20.8,h,w,t,M.repair,1.5);
   for(const x of [1,w-2])sidePatch(k,P,a+x,20.96,h+.8,1,1,M.steel);
 }
 for(const a of [-33,-18,-4]) {
   sidePatch(k,P,a,20.9,14.5,7.5,2.9,M.black,.7);
   k.f(ink);sidePatch(k,P,a+1,21,15.2,4.6,.9,M.lamp);k.f(0);
 }
 // Bolted repair foil sits over the roof's stress seam, following the two sloping planes.
 for(const [a,l] of [[-28,9],[-2,12]])face(k,P,[[a,-9,26.4],[a+l,-9,26.4],[a+l+2,1,28.5],[a+1,1,28.5]],M.repair,[a,0,12]);
}
export function neck(k,P) {
 const outer=oct(0,6,13,13,3),inner=oct(0,6,11.6,11.6,2.4);
 sweep(k,P,-12,12,inner,M.rubber,M.gun);
 for(let a=-11.5;a<=12;a+=3.7)sectionRing(k,P,a,a+1.3,outer,inner,M.steel,M.iron,M.iron);
}
export function supplies(k,P) {
 box(k,P,-7,-5,.3,14,10,2,M.gun,M.iron);
 for(const b of [-2.5,2.7]) {
   pipe(k,P,-6,6,b,4.7,2.7,M.panel,12);
   for(const x of [-4.4,3.4])pipe(k,P,x,x+.95,b,4.7,2.9,M.repair,10);
   pipe(k,P,6,7.2,b,4.7,1.05,M.oxide,8);
 }
}
export function seedling(k,P) {
 box(k,P,-3,-2,.2,6,4,1.5,M.gun,M.black);
 for(const [a,b,h] of [[-4,1,4],[1,-3,5],[-1,2,7],[3,1,5]]){
   beam(k,P,[0,0,1.5],[a*.56,b*.6,h*.74],.7,M.repair);
   face(k,P,[[a*.3,b*.4,2],[a*.55-1.4,b*.65,h*.72],[a,b,h],[a*.63+1.4,b*.65,h*.64]],a<0?M.leaf:M.wilt,[0,-5,2]);
 }
}
export function nursery(k,P) {
 sweep(k,P,-15,15,oct(0,2,13,4,1.2),M.steel,M.gun);
 for(const a of [-8,1,9])seedling(k,(x,b,h)=>P(a+x,b,h+3.2));
 for(const a of [-15,-5,6,15]) {
   const arc=[[-6,3],[-6,8],[-3.5,12],[3.5,12],[6,8],[6,3]];
   for(let i=1;i<arc.length;i++)beam(k,P,[a,...arc[i-1]],[a,...arc[i]],.95,M.steel);
 }
 for(const b of [-3.6,3.6])beam(k,P,[-15,b,12],[15,b,12],.9,M.panel);
 for(const b of [-6,6])beam(k,P,[-15,b,4],[15,b,4],1.05,M.iron);
 face(k,P,[[-15,-6,4],[15,-6,4],[15,-6,8],[-15,-6,8]],M.pane,[0,0,4]);
}

// Crew occupy two truncated pressure cells off a common lock gallery. Most of the shell is
// banked in impact fill; these are the exposed egress fronts, built to two different sill levels.
export function quarters(k,P,level=0) {
 const h=level;
 const body=[[-22,h-1],[22,h-1],[23,h+3],[22,h+19],[16,h+25],[-18,h+25],[-23,h+18]];
 sweep(k,P,-22,16,body,[M.gun,M.iron,M.panel,M.ivory,M.panel,M.steel,M.gun],M.iron);
 for(const b of [-20,17])box(k,P,7,b,h+1.5,12,3.9,17.4,M.steel,M.iron);
 // Separate window returns stand proud of the wall, with shadows from their own projecting brow.
 for(const b of [-14.8,1.6]){
  const frame=oct(b+5,h+15,12,6.8,1.2);
  sweep(k,P,16,17,frame,M.gun,M.black);
  k.f(ink);for(const [db,w] of [[.6,3.6],[5.3,3.5]]){
   face(k,P,[[17.15,b+db,h+13.05],[17.15,b+db+w,h+13.05],[17.15,b+db+w,h+16.45],[17.15,b+db,h+16.45]],M.lamp,[16,b,h+15]);
  }k.f(0);
  box(k,P,16,b-.6,h+18.2,4.1,12.3,1.7,M.panel,M.steel);
 }
 // Worn skirts and an emergency plate fastened over the previously punched cabin.
 for(const b of [-14,7]) {
  sweep(k,P,16.05,16.48,oct(b,h+7.5,9.4,5.8,.9),M.repair,M.repair);
  for(const dz of [-3.6,3.6])mark(k,P,[16.65,b+dz,h+5.5],[16.65,b+dz,h+6.4],.95,M.steel);
 }
 for(const a of [-17,-10,6]) {box(k,P,a,-17,h+25,1.4,33,1.0,M.steel,M.iron);}
 box(k,P,-12,-12,h+25.3,16,17,2.2,M.ivory,M.steel);
 for(const a of [-10,-7,-4,-1,2])patch(k,P,a,-10,1.25,13,h+27.55,M.iron);
 pipe(k,P,-26,18,22.9,h+9,1.5,M.steel);
 for(const a of [-15,-1,11])pipe(k,P,a,a+1.4,22.9,h+9,2.15,M.oxide);
}
export function lockCourt(k,P){
 // Thick outer jaw, a two-part ivory leaf, a pressure seam, wheel hub and two recessed amber lamps.
 const shoulder=[[-16,0],[16,0],[17,3],[17,19],[12,24],[-12,24],[-17,19],[-17,3]];
 sweep(k,P,-12,4,shoulder,M.panel,M.steel);
 const r=oct(0,12,29,22.6,3.8),inner=oct(0,12,21,17.8,2.8);
 sectionRing(k,P,4,9,r,inner,M.ivory,M.panel,M.black);
 sectionRing(k,P,4.3,7.1,inner,oct(0,12,18,15.3,2.1),M.rubber,M.iron,M.iron);
 sweep(k,P,4.0,5.4,oct(0,12,17.2,15,1.8),M.iron,M.ivory);
 for(const b of [-7.3,.7]){
   face(k,P,[[5.65,b,6.4],[5.65,b+5.8,6.4],[5.65,b+5.8,17.9],[5.65,b,17.9]],M.panel,[4,b,12]);
   face(k,P,[[5.8,b+.6,13.8],[5.8,b+4.8,13.8],[5.8,b+4.8,16],[5.8,b+.6,16]],M.pane,[4,b,12]);
 }
 mark(k,P,[6,-.3,5.1],[6,-.3,19],1.1,M.gun);
 pipe(k,P,5.8,7.2,1,11.4,2.3,M.orange,8);
 for(const b of [-12.4,11.0]) {
  mark(k,P,[9.14,b,7.2],[9.14,b+1,17.2],1.9,M.gun);
  k.f(ink);mark(k,P,[9.25,b,10.8],[9.25,b+.5,14.5],1.5,M.lamp);k.f(0);
 }
 box(k,P,6,-13,0,11.5,26,1.9,M.steel,M.gun);
 for(let a=8;a<17;a+=3)patch(k,P,a,-12,1.0,24,2.02,M.gun);
 box(k,P,4,-19,3,9,3.3,12.8,M.repair,M.gun);
}
