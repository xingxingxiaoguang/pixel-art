import { createWorld } from '../core/world.js';
import { palette, M } from '../theme/palette.js';
import { place, screenGround as S, face, ribbon } from './geometry.js';
import { habitat, cassette, receiver, marker, surveyor, corer, vault, splitVault, deadArray } from './station.js';
import { ground, distance, iceBlock, snowTile, lichen, pressureRidge, drift, tornSleeve } from './glacier.js';
import { bridgeBay, grate, crawler, sled, exchange, brokenRail, salvage, damagedBridge, railWreck } from './traverse.js';

import { ark, rack, fallenReel, junction } from './memory-hall.js';

export const specimens={
  ark:[ark,.19], wreck:[railWreck,0], drift:[drift,0], sleeve:[tornSleeve,.29], rack:[rack,.19], splitvault:[splitVault,-.3], deadarray:[deadArray,.11], brokenbridge:[damagedBridge,.28], frozen:[fallenReel,.19], junction:[junction,.16], habitat:[habitat,.04], receiver:[receiver,.25],
  bridge:[bridgeBay,.1], grate:[grate,0], crawler:[crawler,-.08], cassette:[cassette,.15],
  marker:[marker,0], surveyor:[surveyor,0], ice:[iceBlock,.2], snow:[snowTile,0], lichen:[lichen,.1], sled:[sled,.04], ridge:[pressureRidge,.15], corer:[corer,.14], vault:[vault,-.24], exchange:[exchange,.18], oldrail:[brokenRail,.1], salvage:[salvage,.12]
};

export function buildWorld(){
  const world=createWorld({palette,surface:{shade:`
    vec3 n = normalize(vN);
    float ndl = dot(n,uLightDir);
    tone = ndl <= -.05 ? 1. : (ndl > .47 ? 0. : .5);
    col = mix(ramp(idx,4.),ramp(idx, tone*2.),shadowAt(vWorld+n*.74));
  `}});
  world.kinds = specimens;
  const sample=new URLSearchParams(location.search).get('specimen');
  if(sample && Object.hasOwn(specimens,sample)) {
    const [fn,angle]=specimens[sample];
    world.skyColor='#d4e4e2';
    place(world,fn,0,0,0,angle);
    return world;
  }
  const at=(fn,s,t,angle=0,scale=1,y=0)=>{
    const [x,,z]=S(s,t);
    return place(world,fn,x,z,y,angle,scale);
  };
  world.bounds=[-182,-42,-180,210,70,215];
  place(world,distance,0,0,0,0,1,false).name='冰原远景';
  place(world,ground,0,0,0,0,1,false).name='裂谷与雪地';
  at(ark,-43,-4,.19).userData.part = {id:'station.hall', name:'破壳计算厅', role:'主体'};
  at(corer,-154,12,.23);
  // Interrupted southern spur: discarded wheel bogie, unspooled tape and a shuttered approach.
  at(brokenRail,-146,34,.05);
  at(brokenRail,-180,105,3.16);
  at(railWreck,-161,57).userData.part = {id:'rail.wreck', name:'旧线残车', role:'遗迹'};
  at(salvage,-163,103,-.2,1.14);
  at(surveyor,-146,105,.1,.99);
  at(marker,-173,97,0,.78);
  at(pressureRidge,-203,59,-.29,.92);
  at(pressureRidge,167,82,.28,1.15);
  at(pressureRidge,-215,-44,-.3,.7);
  at(pressureRidge,198,-37,.2,.62);
  // Deep storage runs across the rear shelf, with each low door opening to the transfer lane.
  at(splitVault,-168,-39,-.27,1.08);
  at(splitVault,-141,-48,-.47,.86);
  at(drift,-158,-32,.16,1.2);
  at(drift,-127,-45,.08,.83);
  at(tornSleeve,-125,-21,.34,.92);
  at(vault,-108,-53,-.31,.83);
  at(deadArray,50,-63,.11,1.02).userData.part = {id:'station.array', name:'断馈反射阵', role:'远景'};
  // Imbricated sheets of broken blue ice divide the frozen store from the kept-warm bay.
  at(pressureRidge,-151,-29,-.27,.77);
  at(habitat,104,-15,-.22,.91);
  at(receiver,145,-21,.24,1.12);
  // Lock one end of each repeatable bridge span to the next one.
  const [bx,,bz]=S(61,49), yaw=.28;
  const longitudinal=(u,v)=>[bx+Math.cos(yaw)*u+Math.sin(yaw)*v,bz-Math.sin(yaw)*u+Math.cos(yaw)*v];
  const along=(fn,u,v,y,scale=1)=>{
    const [x,z]=longitudinal(u,v);
    return place(world,fn,x,z,y,yaw,scale);
  };
  for(const v of [-40,-24,-8,8,24,40]) along(v===-8||v===8 ? damagedBridge : bridgeBay,0,v,1.15);
  for(const v of [-47,46]) along(k=>{
    k.box(-8,-3.5,16,7,-2.4,3.8,M.glacier);
    for(const x of [-6.5,5]) k.box(x,-3,1.8,6,1.4,2.1,M.orange);
  },0,v,0);
  along(k=>{
    for(const z of [-15,21]) {
      for(const x of [-5.6,5.6]) k.box(x-.8,z-.8,1.6,1.6,-18,20,M.deep);
      ribbon(k,[-5.6,1,z],[5.6,-13,z],1.2,M.steel);
      ribbon(k,[5.6,1,z],[-5.6,-13,z],1.2,M.steel);
    }
  },0,0,0);
  for(const end of [-1,1]) for(const v of [54,66]) along(grate,0,end*v,1,.75);
  along(k=>{
    for(const u of [-5.4,5.4]) for(let v=0;v<73;v+=4.3) {
      const bend=.00085*v*v;
      k.flat(u+bend-1.1,v,2.2,2.6,.04,M.glacier);
      k.flat(u+bend,v+.3,2,1.15,.11,M.wind);
    }
  },0,73,0);
  // The track bends east from the crossing into a transverse loading lane.
  at(crawler,28,92,-.48).userData.part = {id:'loading.crawler', name:'履带车', role:'车辆'}; at(sled,7,102,-.48);
  at(exchange,103,91,.18).userData.part = {id:'loading.hoist', name:'换卷门吊', role:'设备'};
  at(surveyor,118,97,.15,1.15);
  at(surveyor,83,87,0,1.04);
  at(cassette,76,95,.17,.76);
  at(cassette,64,96,.17,.76);
  at(sled,128,94,-.2,.86);
  // Landing sleds follow the paired runners from the bridge into the loading bay.
  place(world,k=>{
    for(const offset of [-3.2,3.2]) for(let s=26;s<130;s+=6) {
      const t=92+offset+1.6*Math.sin(s/23);
      const p=(u,v)=>S(u,v,.12);
      face(k,[p(s,t),p(s+4.7,t+.18),p(s+5.1,t+.92),p(s+.25,t+.83)],M.wind);
    }
  },0,0,0,0,1,false);
  at(cassette,114,-1,.4,.84); at(cassette,124,4,.3,.72);
  at(cassette,114,-1,.4,.67,5.88);
  for(const [s,t,yaw,sc] of [[-189,43,0,1.15],[-171,44,.4,.63],[-113,89,.25,1.22],[-90,89,-.31,.72],[195,84,.15,.72],[195,-29,.4,.86],[75,-49,0,.52]]) at(iceBlock,s,t,yaw,sc);
  for(const [s,t] of [[-121,99],[-115,101],[-92,98],[149,94],[154,95],[168,99],[-181,-31]]) at(lichen,s,t,.25,1.15);
  for(const [s,t,sc] of [[105,-1,1],[80,10,.95],[56,83,1.02],[13,99,.86],[-30,111,.9],[-60,12,.75],[207,76,.7]]) at(marker,s,t,0,sc);
  at(surveyor,36,9,.3,1.1);
  at(surveyor,35,107,-.12,1.08).userData.part = {id:'loading.worker', name:'换卷员 · 车前', role:'人物', intent:'在车前雪地辨出白帽与裤脚，兼顾补给线下边界'};
  at(surveyor,-104,10,0,.9).name='换卷员 · 西侧取芯架';
  at(snowTile,114,-1,0,1,.12); at(snowTile,130,7,0,1,.12);
  // The west feeder has snapped. A new two-core loom links the surviving cabinet through
  // two portable junctions to the warm hut; locator bands follow the live route.
  at(junction,37,-3,.11,.93);
  at(tornSleeve,51,1,.1,.72);
  at(drift,44,5,.14,.6);
  at(drift,118,93,.23,.65);
  at(drift,-174,105,.17,.67);
  at(junction,83,-9,.07,.89);
  at(rack,75,-13,.19,.75);
  const relayPath=[[17,5,5],[37,-3,6],[60,-7,2.6],[83,-9,6],[95,-13,5]];
  place(world,k=>{
    for(let i=1;i<relayPath.length;i++) {
      const [a,b,ay]=relayPath[i-1],[c,d,cy]=relayPath[i];
      for(const offset of [-1.5,1.2]) {
        const start=S(a,b+offset,ay),end=S(c,d+offset,cy);
        k.cable(start,end,{sag:i===2?1.9:1.1,width:1.65,material:M.black});
        if(i!==1) {
          const point=t=>start.map((v,j)=>v+(end[j]-v)*t-(j===1?4*(i===2?1.9:1.1)*t*(1-t):0));
          ribbon(k,point(.40),point(.48),2,M.orange);
        }
      }
    }
    const dead=[[-138,-28,1],[-128,-22,2],[-119,-23,2],[-117,-17,.4]];
    for(let i=1;i<dead.length;i++) ribbon(k,S(...dead[i-1]),S(...dead[i]),2.1,M.metal);
  },0,0).name='双芯旁路与断线';
  return world;
}
