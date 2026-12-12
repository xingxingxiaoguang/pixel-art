import { basis,beam,box,face,ink,mark,oct,patch,pipe,sectionRing,sidePatch,stencil,sweep,wire,worldPoint } from './forms.js';
import { M } from '../theme/palette.js';
import { elevation } from './terrain.js';
import { press,brokenGuide,cartridge,coilPack,shuttle } from './loom.js';
import { airlock,neck,nursery,person,refuge,supplies,quarters,lockCourt } from './life.js';
import { gantry,derrick,insulator,liftBed,streetDeck,switchbox } from './rail.js';
export const pressOrigin=[-171,-46,8,.66,-.035];
const local=(P,a,b,h)=>(x,z,y=0)=>P(a+x,b+z,h+y);
const site=(u,v,angle,h=0)=>basis(u,v,elevation(u,v)+h,angle);
export function assemble(k){
 const P=basis(...pressOrigin);
 k.part({id:'rail.press', name:'断轨机床', role:'主体'},()=>press(k,P));k.part({id:'rail.piers', name:'承托墩', role:'结构'},()=>foundations(k,P));
 // The anchor slab hangs beneath a collapsed span; workers have tied the surviving supply into a new isolator.
 const stop=site(117,62,.82,-1);brokenGuide(k,(a,b,h)=>stop(a,b,h*.85-11.5));
 const torn=site(174,74,.80,-.3);brokenGuide(k,(a,b,h)=>torn(a,b,h*.8-10));
 // Long hot-swap bus on the viewer-facing flank. Its guards are damaged at the left and bridged by cable.
 for(const [a,d] of [[115,22],[153,45],[198,42],[244,25]]) {
   pipe(k,P,a,a+d,34.6,17.5,2.0,M.black);
   for(let x=a+3;x<a+d;x+=11)pipe(k,P,x,x+1.7,34.6,17.5,2.9,M.panel);
 }
 wire(k,P,[136,34,17.5],[154,36,17.5],5,2.4,M.rubber);
 for(const a of [150,198,244]){insulator(k,local(P,a,37,13.3));}
 k.f(ink);
 for(const [a,d] of [[155,16],[178,17],[200,21],[230,10]])mark(k,P,[a,36.4,18.8],[a+d,36.4,18.8],.93,M.cyan);
 k.f(0);
 switchbox(k,local(P,273,38,6));
 // Inspection deck terminates before the fractured mouth, with a lifted exchange cartridge under the crane.
 streetDeck(k,P,95,35,12.9,142,12);
 for(const x of [98,140,185,232])for(const b of [35,46])beam(k,P,[x,b,-14],[x,b,12],3,M.iron);
 for(const a of [109,173,222]) k.part('机床检修员 '+a,()=>person(k,local(P,a,40,13.2)));
 const crane=basis(-8,-26,13,.87);k.part({id:'lift.crane', name:'换卷门吊', role:'设备'},()=>derrick(k,crane));
 k.part({id:'lift.box', name:'吊起的绕线盒', role:'设备'},()=>cartridge(k,local(crane,47,0,24)));
 liftBed(k,local(P,247,44,10.5));
 k.part({id:'rail.shuttle', name:'检修梭', role:'车辆'},()=>shuttle(k,local(P,264,47,11.1)));
 // The settlement is clustered into a broken crater-wall shelf; only lock faces and pressure roofs breach the regolith.
 const court=basis(-116,54,2,1.20);
 quarters(k,local(court,-26,-34,11));quarters(k,local(court,-13,17,4));
 // The taller household sits against the raised wall. A protected landing joins the two doors.
 k.part({id:'court.gate', name:'压力闸', role:'入口'},()=>lockCourt(k,local(court,14,-11,3)));
 k.part({id:'court.deck',name:'气闸平台',role:'通路'},()=>streetDeck(k,court,21,-47,4.9,16,87));
 for(const b of [-44,-23,0,23,38])beam(k,court,[24,b,-10],[24,b,4.3],3.2,M.gun);
 for(let j=0;j<6;j++)box(k,court,35+j*2.15,-23,-5,2.2,14,9.9-j*1.3,M.steel,M.gun);
 for(const b of [-24,-7])beam(k,court,[36,b,10],[48,b,2.8],1.1,M.steel);
 for(const [id,a,b] of [['center',31,6],['south',28,24],['north',29,-37]]){
   k.part({id:'court.'+id,name:'闸前检修员 '+b,role:'人物'},()=>person(k,local(court,a,b,4.9)));
 }
 const G=site(-84,90,.41,2);streetDeck(k,G,-18,-7,1.9,45,14);
 for(const a of [-16,4,24])for(const b of [-5,5]){
   const [x,y,z]=G(a,b);
   const base=elevation(x-z,(x+z)/2)-y-2;
   beam(k,G,[a,b,base],[a,b,1],2.6,M.gun);
 }
 k.part({id:'court.nursery', name:'育苗架', role:'设施', intent:'坡脚支撑贴地，给闸前留出通路'},()=>nursery(k,local(G,-5,0,2.1)));supplies(k,local(G,17,0,2.1));
 const repair=site(104,93,.52); switchbox(k,repair);insulator(k,local(repair,-14,0,0));person(k,local(repair,11,3,0));
 wire(k,worldPoint,[103,76,elevation(103,76)+3],[104,93,elevation(104,93)+11],2.3,2.3,M.rubber);
}


function foundations(k,P){
 for(const [a,w] of [[8,18],[66,16],[128,17],[191,20],[256,21],[297,16]]){
   const [x,h,z]=P(a,0,0);const bottom=elevation(x-z,(x+z)/2)-h-7;
   const profile=[[-32,bottom],[32,bottom],[32,bottom+4],[26,bottom+6],[17,2],[25,6],[-25,6],[-15,1],[-24,bottom+5],[-32,bottom+4]];
   sweep(k,P,a-w/2,a+w/2,profile,[M.basalt,M.gun,M.iron,M.panel,M.iron,M.steel,M.iron,M.panel,M.iron,M.basalt],M.iron);
   for(const b of [-25,24])box(k,P,a-w/2-2.5,b-4,bottom,w+5,8,5,M.tuff,M.basalt);
   if(a>80&&a<290){
    for(const off of [-5,5])beam(k,P,[a+off,21,bottom+5],[a+off,21,2],1.6,M.steel);
   }
 }
}
