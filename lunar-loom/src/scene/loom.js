import { M } from '../theme/palette.js';
import { basis,beam,box,face,ink,mark,oct,patch,pipe,sectionRing,sidePatch,stencil,sweep,wire } from './forms.js';

const tray=[[-31,14],[30,14],[32,18],[32,25],[25,28],[18,28],[16,24],[-16,24],[-19,29],[-28,29],[-32,25],[-32,18]];
const armor=[[-33,18],[-28,14],[27,14],[34,20],[34,43],[30,56],[17,64],[-18,64],[-31,57],[-35,44]];
const socket=oct(0,39,56,37,7),socketCore=oct(0,39,44,25,5);
const statorOuter=oct(0,39,61,44,8),statorInner=oct(0,39,45,27,5.5);
const section=oct(0,28,69,36,7), bore=oct(0,28,53,22,5);
const fracture=[6,-2,4,0,-7,-12,4,3];
const damagedFace=[[-29,12],[-14,12],[-10,16],[-2,14],[11,15],[16,13],[29,17],[33,22],[31,25],[20,24],[16,27],[-15,26],[-21,30],[-29,27]];

export function guide(k,P) {
 sweep(k,P,-16,16,tray,[M.black,M.gun,M.iron,M.iron,M.steel,M.steel,M.gun,M.black,M.panel,M.gun,M.gun,M.gun],M.steel);
 for(const b of [-14,13]) box(k,P,-16,b,24.2,32,2.7,2.4,M.steel,M.iron);
}
export function shoe(k,P) {
 const prof=[[-26,-1],[25,-1],[25,4],[12,5],[8,15],[-8,15],[-13,5],[-26,4]];
 sweep(k,P,-5,5,prof,[M.black,M.iron,M.panel,M.iron,M.steel,M.steel,M.panel,M.iron],M.iron);
 for(const b of [-23,19])box(k,P,-6,b,-1,12,4,2,M.iron);
}
export function coilPack(k,P,a=0) {
 sectionRing(k,P,a,a+12.8,socket,socketCore,M.black,M.gun,M.black);
 for(const x of [1,4.0,7.0,10.0]){
   sectionRing(k,P,a+x,a+x+1.8,statorOuter,statorInner,M.copper,
      [M.oxide,M.copper,M.coil,M.coil,M.coil,M.copper,M.copper,M.oxide],M.oxide);
 }
 for(const b of [-25.2,23.2]) {
   box(k,P,a-1,b,17,15,3.7,4.8,M.steel,M.iron);
   box(k,P,a+1,b,57.5,11,3.3,1.9,M.panel,M.steel);
 }
 box(k,P,a+3.1,-4,59.8,6.4,8,2.6,M.panel,M.iron);
}
export function cartridge(k,P) {
 pipe(k,P,-9,9,0,6,4.6,M.rubber,12);
 for(const x of [-8,-5.3,-2.6,.1,2.8,5.5])pipe(k,P,x,x+1.8,0,6,5.9,M.coil,12);
 for(const x of [-10,8.6])pipe(k,P,x,x+1.3,0,6,7.3,M.steel,12);
 for(const x of [-8,6])sweep(k,P,x,x+2,[[-6.2,0],[6.2,0],[4.1,5],[-4.1,5]],M.iron,M.gun);
}
export function brokenGuide(k,P) {
 sweep(k,P,-21,20,damagedFace,
    [M.gun,M.iron,M.gun,M.iron,M.black,M.iron,M.steel,M.panel,M.iron,M.black,M.gun,M.panel,M.iron,M.gun],M.oxide,
    {fracture:[3,-1,-2,-3,4,2,4,-3,2,-4,1,4,-2,-1]});
 for(const [b,t] of [[-20,25],[-13,24],[12,23],[23,24]]){
   pipe(k,P,19,24+(b%4),b,t,1.3,M.copper,7);
   mark(k,P,[22,b,t],[27+(b%3),b+2,t-3.5],1,M.copper);
 }
}
export function shuttle(k,P) {
 const hull=oct(0,5.9,16,9,2.8);
 sweep(k,P,-18,14,hull,[M.black,M.gun,M.steel,M.panel,M.ivory,M.panel,M.iron,M.black],M.gun);
 sweep(k,P,12,20,oct(0,5.1,12,6,2.4),M.steel,M.gun);
 for(const a of [-12,7])for(const b of [-8,6])box(k,P,a,b,1.8,5,3,1.7,M.black);
 sweep(k,P,-12,1,oct(0,12,13,8.6,2.6),[M.gun,M.iron,M.pane,M.pane,M.repair,M.iron,M.iron,M.gun],M.pane);
 for(const a of [-12,-7,.2])sectionRing(k,P,a,a+.8,oct(0,12,13.7,9,2.7),oct(0,12,12.3,8,2.4),M.steel,M.steel,M.steel);
 box(k,P,3,-5,10,9,10,2,M.panel);
 for(const a of [4.5,7.7,10.5])box(k,P,a,-4,12,1.3,8,1.2,M.iron);
 sidePatch(k,P,-16,8.14,5,9,2.2,M.orange);k.f(ink);
 endLamp(k,P,20.3,-4,5);endLamp(k,P,20.3,3,5);k.f(0);
}
function endLamp(k,P,a,b,h){face(k,P,[[a,b,h],[a,b+2,h],[a,b+2,h+1],[a,b,h+1]],M.lamp,[a-1,b,h]);}
function underframe(k,P) {
 for(const b of [-22,19]){
   box(k,P,0,b,2,305,4.7,4.1,M.iron,M.gun);
   box(k,P,0,b,12.6,311,4.7,4.1,M.steel,M.black);
   for(let a=0;a<298;a+=21){
     beam(k,P,[a,b+2.7,5.4],[a+18,b+2.7,13],3.1,M.iron);
     beam(k,P,[a+18,b+2.7,5.4],[a+18,b+2.7,13],2.6,M.gun);
   }
 }
 for(const a of [10,53,108,150,195,237,277]) {
   const foot=(x,y,h)=>P(a+x,y,h-7);
   shoe(k,foot);
 }
}
function shroud(k,P) {
 sweep(k,P,1,144,armor,[M.gun,M.black,M.iron,M.gun,M.panel,M.ivory,M.ivory,M.panel,M.steel,M.gun],M.gun,{fracture:[1,-2,1,-5,-14,-11,4,-2,5,5]});
 // Separate overhead panels read as a massive loading cover. Edges step away where the impact removed a full corner.
 for(const [lo,hi,jag] of [[5,30,0],[32,70,0],[72,110,0],[112,139,1]]){
   const outer=[[-19,63],[17,63],[19,64.3],[14,66],[-16,66],[-20,65.1]];
   sweep(k,P,lo,hi,outer,[M.iron,M.steel,M.panel,M.ivory,M.pale,M.steel],M.steel,{fracture:jag?[0,-9,-12,-6,2,0]:undefined});
   for(const b of [-16,13])patch(k,P,lo+2,b,3,1.4,66.1,M.iron);
 }
 // A sun-faded inspection stripe continues over the crown and steps down the battered flank.
 for(const a of [31,35,39]) {
   patch(k,P,a,-15,2.3,29,66.14,M.orange);
   sidePatch(k,P,a,34.1,21,2.3,21,M.oxide);
 }
 // Shadow pocket and service panels on the near flank.
 sidePatch(k,P,47,34.14,20,65,19,M.iron,2.5);
 for(const [a,w] of [[49,15],[66.7,11],[79,19],[100,11]]) {
   sidePatch(k,P,a,34.3,22,w,14,M.panel,1.5);
   sidePatch(k,P,a+1,34.44,22,w-3,1,M.oxide);
   sidePatch(k,P,a+w-4,34.46,30,2,3,M.gun);
 }
 stencil(k,P,'side',12,34.35,26,'07',2.25,M.ivory);
 for(const a of [2,44,114,128]) {
   sweep(k,P,a,a+2.5,[[-35,16],[34,16],[36,20],[36,40],[34,46],[31,46],[33,41],[33,20],[-35,19]],M.gun,M.steel);
 }
 // A torn skin has peeled back from the upper deck. The bare longitudinal web is visible underneath.
 face(k,P,[[123,-12,66],[145,-11,67],[153,-7,76],[145,1,77],[129,7,66]],M.ivory,[134,-2,53]);
 face(k,P,[[126,8,66],[144,2,77],[143,4,77],[128,10,66]],M.oxide,[131,0,55]);
 for(const b of [-24,-18])beam(k,P,[136,b,56],[174,b+1,60],2.8,M.steel);
}
function headframe(k,P) {
 // Jacket cut square by the mineral impact. Nested octagons contain a genuine hollow bore.
 sectionRing(k,P,257,309,section,bore,M.iron,[M.black,M.iron,M.gun,M.steel,M.panel,M.steel,M.iron,M.gun],M.black,fracture);
 sectionRing(k,P,293,309.8,oct(0,28,65,33,7),oct(0,28,60,29,6),M.panel,M.iron,M.oxide,fracture);
 sectionRing(k,P,291,310.3,oct(0,28,58,27,6),oct(0,28,54,23,5),M.copper,M.oxide,M.oxide,fracture);
 // Shoulder coolant group hangs free at the near side, with broken strands descending toward the bypass.
 for(const [b,h,dx] of [[22,33,12],[26,29,9],[21,26,7],[16,23,13],[-23,36,11]]){
   pipe(k,P,302,313+dx*.4,b,h,.95,M.coil,8);
   wire(k,P,[313,b,h],[313+dx,b+5,h-5],1.1,1.05,M.copper);
 }
 for(const [a,b,t] of [[252,30,0],[267,30,1],[288,30,0]]) {
   sidePatch(k,P,a,34.72,25,10,6,M.rubber,1);
   for(let j=0;j<4;j++)sidePatch(k,P,a+1+j*2.1,34.9,25.6,1,4.5,t?M.steel:M.iron);
 }
}
export function press(k,P) {
 underframe(k,P);sweep(k,P,-4,286,tray,[M.black,M.iron,M.steel,M.panel,M.iron,M.gun,M.black,M.iron,M.steel,M.gun,M.gun,M.black],M.oxide);
 for(const b of [-13,13]){pipe(k,P,1,299,b,26.5,2.5,M.steel);pipe(k,P,2,302,b,29,1.1,M.iron);}
 shroud(k,P);
 // Three clean copper packs followed by a service gap and a partly displaced return yoke.
 for(const a of [143,160,185])coilPack(k,P,a);
 rippedPack(k,P,210);
 const shifted=(a,b,h)=>P(a,b+(h-39)*.16,h+.14*b+1);coilPack(k,shifted,236);
 for(const a of [136,195,250])sectionRing(k,P,a,a+4,oct(0,39,66,49,9),oct(0,39,52,35,5),M.steel,M.iron,M.black);
 for(const b of [-27,26]){
   beam(k,P,[138,b,17],[258,b,17],4,M.gun);
   beam(k,P,[137,b,50],[249,b,50],2.5,M.iron);
 }
 rippedHead(k,P);
}
export function jacketAsset(k,P){ shroud(k,(a,b,h)=>P(a-70,b,h-14)); }
export function fractureAsset(k,P){ rippedHead(k,(a,b,h)=>P(a-295,b,h-12)); }

// Each slat is a bent sandwich with its own length and torn edge. Neighboring slats overlap at the back;
// around the scoop their forward ends separate into two teeth with a full-height opening between them.
function slat(k,P,a0,end,i,outer,inner,m,tip,torn=0){
 const j=(i+1)%outer.length;
 const t=(s,p,x)=>[x,...p[s]];
 const front=[t(i,outer,end[0]),t(j,outer,end[1]),t(j,inner,end[1]-torn),t(i,inner,end[0]-torn)];
 const back=[t(i,outer,a0),t(j,outer,a0),t(j,inner,a0),t(i,inner,a0)];
 const mid=[(a0+Math.min(...end))/2,(outer[i][0]+outer[j][0]+inner[i][0]+inner[j][0])/4,(outer[i][1]+outer[j][1]+inner[i][1]+inner[j][1])/4];
 face(k,P,front,tip,mid);
 for(let n=0;n<4;n++){const n2=(n+1)%4;face(k,P,[back[n],back[n2],front[n2],front[n]],n===0?m:n===2?M.black:M.oxide,mid);}
}
function rippedHead(k,P){
 const term=[[340,332],[330,321],[319,279],[281,265],[266,269],[271,298],[300,320],[316,339]];
 const shell=[M.gun,M.iron,M.iron,M.panel,M.ivory,M.panel,M.gun,M.gun];
 for(let i=0;i<8;i++){
   slat(k,P,252,term[i],i,section,oct(0,28,65,33,6.7),shell[i],M.shale,1.5);
   const ends=term[i].map((v,j)=>v-3+(i+j)%3);
   slat(k,P,257,ends,i,oct(0,28,64,32,6.7),oct(0,28,59,28,5.8),M.gun,M.copper,1.4);
   slat(k,P,257,ends.map(v=>v-(i%3)*2),i,oct(0,28,59,27.9,5.8),bore,M.steel,M.panel,.5);
 }
 // The blade on the near side curls outward and bares the ochre honeycomb backing.
 const torn=[[278,32,39],[285,34,39],[299,39,44],[306,40,47],[301,37,51],[286,32,47]];
 face(k,P,torn,M.panel,[287,25,39]);
 face(k,P,torn.map(([a,b,h])=>[a+.5,b+.5,h-.7]),M.oxide,[290,52,63]);
 for(let j=0;j<3;j++)beam(k,P,[264,-19+j*15,20],[328+j*7,-19+j*15+1,17-j*2],3.1,j===2?M.iron:M.steel);
 for(const [b,h,end] of [[-23,37,337],[-18,32,331],[20,18,345],[25,23,329],[24,27,315]]){
   pipe(k,P,273,end,b,h,1.25,M.copper,8);
   wire(k,P,[end,b,h],[end+5,b+3,h-8],1.3,1.15,M.coil);
 }
 // Staggered longitudinal bus bars remain visible through the missing quadrant.
 for(const b of [-19,-12,-5,2,9]) {
   pipe(k,P,260,315+(b%7),b,25.3,1.65,b<0?M.steel:M.copper,8);
   for(const x of [273,290])pipe(k,P,x,x+1.9,b,25.3,2.15,M.ivory,8);
 }
 for(const a of [251,258,265]){sidePatch(k,P,a,34.2,23,3.6,8.3,M.iron);sidePatch(k,P,a+.7,34.4,24,1.2,5.8,M.oxide);}
}
function rippedPack(k,P,a){
 for(const x of [a,a+3,a+6,a+9]){
   // The front upper quadrant of this pack is completely stripped. The free turns splay toward the trench.
   for(const i of [0,1,5,6,7])slat(k,P,x,[x+1.7,x+2],i,statorOuter,statorInner,M.copper,M.coil);
   const d=x-a;
   wire(k,P,[x+1,27,20],[x+4+d*.6,38+d*.45,13-d*.55],1.7,1.5,M.copper);
   wire(k,P,[x,-22,58],[x+4-d*.3,-13,66-d*.3],.55,1.2,M.coil);
 }
}
