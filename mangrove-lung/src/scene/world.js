import { createWorld } from '../core/world.js';
import { Kit, mulberry32 } from '../core/kit.js';
import * as THREE from 'three';
import { ART,G,V } from '../config.js';
import { M, palette } from '../theme/palette.js';
import { groundPoint, stroke, wave, pipe } from './forms.js';
import { shoal, mangrove, cordgrass, intake, gauge, viaduct } from './ecology.js';
import { lung, manifold, cistern, cowl, filter, pontoon } from './workshop.js';
import { wreck, membrane, valveTree, pumpGantry, foundation } from './pressureworks.js';
import { baskets, home, urn, skiff, worker, walk, towerHome, longhouse, waterCart, landing, reliefSkiff, drownedStop } from './settlement.js';

function waterTile(k) {
  k.box(-9,-9,18,18,-1.8,1.9,M.tide);
  wave(k,0,0,.75);
}
function marshTile(k) {
  const slices=[[-6,.13,M.pool],[-2,.25,M.mud],[1,1.6,M.salt],[4,2,M.silt],[6,2,M.silt]];
  k.box(-6,-6,12,12,-1,1,M.tide);
  for(let i=1;i<slices.length;i++){
    const [a,ya,m]=slices[i-1], [b,yb]=slices[i];
    k.m(m).quad([a,ya,-6],[b,yb,-6],[b,yb,6],[a,ya,6],[0,-1,0]);
  }
  for(const z of [-3.8,.8,4])cordgrass(k,3.5,z,2,3.8,Math.round(z*5)+27);
}
function serviceBridge(k) { walk(k,[[-12,-5],[0,-5],[8,-2],[13,4]],6.5,7); }
function grocer(k){urn(k,-2,-2);baskets(k,3.8,3);}
export const specimens=[
  ['01','Gill hall',lung],['02','Air manifold',manifold],['03','Water kiosk',cistern],['04','Stilt dwelling',home],
  ['05','Root intake',intake],['06','Filter cells',filter],['07','Curved boardwalk',serviceBridge],['08','Flood marker',gauge],
  ['09','Mud shelf',shoal],['10','Tidal water',waterTile],['11','Red mangrove',mangrove],['12','Cordgrass',cordgrass],
  ['13','Relief skiff',reliefSkiff],['14','Jars & creels',grocer],['15','Breather cowl',cowl],['16','Water keeper',worker],
  ['17','Rail remnant',k=>viaduct(k,true)],['18','Float landing',k=>pontoon(k,-10,-6,20,12,7)],['19','Net repair rack',dryingFrame],['20','Intertidal tile',marshTile],['21','Upper flood house',towerHome],['22','Reed longhouse',longhouse],['23','Jar handcart',waterCart],['24','Ferry landing',landing],['25','Sunken pressure hull',wreck],['26','Membrane cartridge',membrane],['27','Wash valve bank',valveTree],['28','Intake pipe gantry',pumpGantry]
];
function dryingFrame(k){
  for(const x of [-13,14]) {
    pipe(k,[[x-1,0,-2],[x,16,.5],[x+.2,21,.9]],[1.2,1.1,.85],M.darkwood);
    k.cyl(x,.4,1.35,3.6,1.5,6,M.salt);
  }
  const along=(t,y)=>[-13+27*t,16-2.4*Math.sin(t*Math.PI)-y,1+.45*Math.sin(t*Math.PI+y*.13)];
  const pts=[];
  for(let i=0;i<=10;i++)pts.push(along(i/10,0));
  stroke(k,pts,1.3,M.reed);
  // Open diamond lacing makes a translucent fishing net with a weighted, scalloped hem.
  for(let i=0;i<8;i++)for(let j=0;j<3;j++){
    const t=.11+i*.093, d=j*2.2;
    stroke(k,[along(t,d),along(t+.047,d+1.2),along(t,d+2.2)],.72,M.woodGold);
    stroke(k,[along(t+.093,d),along(t+.047,d+1.2),along(t+.093,d+2.2)],.72,M.woodGold);
  }
  const flap=(a,b,h,m)=>k.m(m).quad(along(a,0),along(b,0),along(b-.014,h),along(a-.024,h+.6),[-13,10,-2]);
  flap(.58,.72,4.1,M.lime);flap(.75,.88,5,M.chalk);
  baskets(k,8,3,0);urn(k,-5,4,0,.6);
}
export function buildWorld(){
  // 只把远堤、红树林与旧轨推入湿雾。检修道和单件图鉴仍保留原色。
  const air = ART.atmosphere;
  const world=createWorld({palette,surface:{
    uniforms:{uHaze:{value:0},uAir:{value:new THREE.Color(air.tideHaze).convertLinearToSRGB()}},
    uniformsGLSL:'uniform float uHaze; uniform vec3 uAir;',
    finish:'col=mix(col,uAir,uHaze);',
    shade:`
      vec3 n = normalize(vN);
      float ndl = dot(n,uLightDir);
      tone = ndl < 0.07 ? 1.0 : (ndl > 0.57 ? 0.0 : 0.5);
      float lit = shadowAt(vWorld + n * 0.36);
      col = mix(ramp(idx,4.0),ramp(idx,tone*2.0),lit);`}});
  const lab=new URLSearchParams(location.search).has('specimens');
  world.bounds=lab?[-60,-3,-60,60,80,60]:[-255,-3,-255,255,95,255];
  const add=(fn,x=0,z=0,y=0,scale=1,cast=true)=>{
    const k=new Kit(); fn(k);
    const mesh=world.addMesh(k,cast);
    mesh.position.set(x*G,y*V,z*G);mesh.scale.setScalar(scale);
    const kind=specimens.find(row=>row[2]===fn);
    if (kind) mesh.name=kind[1]+' @ '+Math.round(x-z)+','+Math.round((x+z)/2);
    return mesh;
  };
  if(lab){
    const objects=specimens.map(([id,name,fn])=>add(fn));
    objects.forEach((m,i)=>m.visible=i===0);
    world.specimens=specimens.map(([id,name])=>({id,name}));
    world.selectSpecimen=i=>objects.forEach((m,j)=>m.visible=i===j);
    return world;
  }

  // Coordinates in the staging plan are screen directions at water level.
  const place=(fn,u,v,y=0,scale=1,cast=true)=>add(fn,...groundPoint(u,v),y,scale,cast);
  function recede(mesh, amount=1) {
    mesh.material.uniforms.uHaze = {value:air.distance * amount};
  }
  const path=uv=>uv.map(([u,v])=>groundPoint(u,v));
  const water=new Kit();
  water.flat(-560,-560,1120,1120,-.05,M.tide,0);
  const planLine=(pts,w,mat,y=.04)=>stroke(water,pts.map(([u,v])=>{const [x,z]=groundPoint(u,v); return [x,y,z]}),w,mat);
  for(let i=0;i<11;i++){
    const x0=-300+i*11;
    const center=-115+i*29;
    const pts=Array.from({length:34},(_,j)=>[x0+j*18,center+9*Math.sin(j*.37+i)+5*Math.cos(j*.63-i*.46)]);
    planLine(pts,i%2===0?4:2.6,M.deep);
    if(i%4===0) planLine(pts.map(([x,z])=>[x,z+5]),1.8,M.current,.08);
  }
  for(const [uc,vc,radius] of [[-115,-14,20],[-145,28,10],[27,56,6],[93,79,11],[155,-10,23],[-140,72,15],[163,104,24],[-28,84,8],[-73,-70,18],[26,-89,14]]){
    for(let j=0;j<4;j++){
      const width=radius*(.5+.18*j),ox=(j%2?1:-1)*3;
      planLine([[uc-width+ox,vc+j*2.6],[uc-width*.6+ox,vc+1+j*2.6],[uc+width*.2+ox,vc+1+j*2.6],[uc+width*.5+ox,vc+j*2.6]],j===1?1.4:.9,j===0||j===3?M.current:M.foam,.36);
    }
  }
  const rng=mulberry32(183);
  for(let i=0;i<68;i++){
    const u=(rng()-.5)*520,v=(rng()-.5)*320,s=.4+rng()*.75;
    if (v>48 || Math.abs(u)>105) wave(water,...groundPoint(u,v),s);
  }
  world.addMesh(water,false).name='潮池水面';

  const banks=[
    [-155,-54,43,29,6,3],[-113,-38,30,16,4,4],[-46,-9,54,32,7,7],[30,-13,29,24,6,8],
    [125,-29,42,22,5,15],[178,-27,24,20,4,11],[198,83,29,22,5,19],
    [-150,59,36,18,4,20],[-193,89,29,22,5,24],[-108,77,16,10,3,6],[-26,73,16,9,3,13]];
  for(const [u,v,rx,rz,h,seed] of banks) {
    const bank = place(k=>shoal(k,rx,rz,h,seed),u,v,0,1,false);
    bank.name='泥洲 '+seed;
    if (v < -25) recede(bank,.45);
  }
  // Ruined rail at the former high-water line: missing midspan leaves projecting cable bars.
  for(const [x,z,broken] of [[-167,-56,false],[-137,-56,true],[-69,-56,true]])recede(add(k=>viaduct(k,broken),x,z,0));
  for(const [u,v,sc,seed] of [[-174,-55,1.04,9],[-127,-50,.89,4],[-95,-62,.74,6],[80,-49,.99,13],[146,-56,1.04,12],[160,-26,1.13,3],[200,85,1.22,17],[-168,62,.88,25],[-197,89,.98,8]]){
    const tree=place(k=>mangrove(k,sc,seed),u,v,2);
    tree.name='红树 '+seed;
    if(v < -25) recede(tree,v < -45 ? 1 : .55);
  }
  for(const [u,v,s] of [[-151,-36,1.0],[-115,-27,.8],[61,-5,.9],[119,-19,.8],[136,-17,1.05],[-157,68,.95],[-121,77,.81],[-27,72,.8],[-37,72,.9],[188,94,.95],[205,96,.8],[-60,5,.85]])place(k=>cordgrass(k,0,0,0,9*s,7+Math.abs(u)),u,v,3);

  const [edgeX,edgeZ]=groundPoint(-93,73);
  for(const dz of [0,12])add(marshTile,edgeX,edgeZ+dz,0,1,false);
  place(waterTile,-135,14,-.05,1,false);
  recede(place(drownedStop,-65,-83));
  place(wreck,-98,97,0,1.04).userData.part = {id:'west.wreck', name:'沉没二号池', role:'遗迹', intent:'肋骨与树根在潮线交叠'};
  place(k=>mangrove(k,.55,41),-129,82,10);
  recede(place(pumpGantry,44,-74,0,1.04),.78);
  recede(place(wreck,157,-81,-5,.84));
  recede(place(k=>mangrove(k,.71,9),132,-90,4));
  place(pumpGantry,-147,22,-3,.77);
  place(reliefSkiff,36,103,0,1.16);
  place(worker,45,107,1.75,1.05);
  place(serviceBridge,-101,22,0,.86);
  place(lung,-18,-5,1,1.11).userData.part = {id:'plant.lung', name:'一号陶鳃室', role:'主体'};
  place(k=>foundation(k,29,20),125,-18,0,1);
  place(k=>foundation(k,23,15),-144,-17,0,.9);
  // East refuge: a yard of mixed dwellings descends to the communal water point and rescue ferry.
  place(towerHome,134,-24,.5,1.07);
  place(longhouse,164,-6,1,.9);
  place(home,97,-16,2,.91);
  place(k=>home(k,0),175,29,0,.87);
  place(landing,127,49,0,1).userData.part = {id:'refuge.landing', name:'东圩渡台', role:'通路'};
  place(k=>urn(k,0,0,0,.81),116,51,8);
  place(k=>baskets(k),137,54,7.8);
  place(waterCart,83,47,7,.88);
  // Western float households repair intake screens in the lee of the old rail.
  place(longhouse,-149,-18,.3,1.08);
  place(towerHome,-102,-38,0,.87);
  place(k=>baskets(k),-139,-4,8,.9);
  place(worker,-137,-2,8,.9);
  place(k=>urn(k,0,0,0,.8),-127,-9,8);
  place(k=>gauge(k),-99,-15,.3,.65);
  place(home,-103,63,0,.83);
  place(skiff,-132,90,0,.82);
  place(cistern,58,36).userData.part = {id:'quay.kiosk', name:'饮水亭', role:'设施'};
  place(manifold,-83,18);
  place(intake,-137,29);
  place(gauge,-147,36);
  place(gauge,99,50,0,.69);
  place(filter,-17,54,0,.99);
  place(filter,3,48,0,.96);
  place(skiff,132,66);
  place(worker,132,66,2,.92);
  place(worker,118,47,8,.93);
  place(worker,72,46,8,.89);place(k=>urn(k,0,0,0,.63),76,45,8);
  place(worker,81,49,7,.88);
  place(worker,24,28,8,1.05).userData.part = {id:'quay.keeper', name:'守水人 · 亭前栈桥', role:'人物', intent:'脚贴桥面，留出换水通道'};
  place(worker,-43,19,10,.94);
  place(dryingFrame,-122,62,3);
  place(k=>baskets(k),57,46,8);place(k=>urn(k,0,0,0,.75),67,44,8);
  place(k=>baskets(k),-61,18,8);place(k=>urn(k),86,0,9);

  const route=(uv,width,y,rail)=>{
    const bridge=add(k=>walk(k,path(uv),width,y,rail));
    bridge.name='栈道 @ '+uv[0];
    return bridge;
  };
  route([[-84,16],[-61,19],[-48,15],[-39,8]],7,8,true);
  route([[-34,11],[-34,17],[-18,25],[12,26],[33,29],[47,37],[58,39]],8,8,true).userData.part = {id:'quay.path', name:'净水栈桥', role:'通路'};
  route([[45,31],[51,17],[66,6],[82,2],[96,-7]],6,8,true);
  route([[58,43],[76,50],[89,53],[100,52]],7,7,false);
  route([[-25,30],[-14,35],[0,37],[15,46]],4.5,5,false);
  route([[93,-7],[108,-5],[122,-9],[133,-14],[155,-6],[165,0]],6.4,8,true);
  route([[163,1],[155,14],[158,22],[174,28]],6.4,8,true);
  route([[154,20],[144,30],[134,43],[124,49]],6.4,7,true);
  route([[96,52],[110,53],[120,51]],7,7,false);
  route([[-145,-6],[-133,-6],[-118,-13],[-102,-25]],6.4,8,true);
  route([[-131,-6],[-126,3],[-108,12],[-89,16]],6.8,7,true);
  route([[-138,33],[-128,39],[-121,40],[-108,35],[-100,27],[-92,19]],5.8,6.4,true);
  route([[-121,40],[-125,46],[-127,57]],5.7,6.5,false);
  route([[-137,58],[-125,58],[-110,62]],5.5,6.6,true);
  // Short stepped spurs absorb the four-pixel change between service deck and shell plinth.
  for(const [a,b] of [[[ -45,15],[-39,8]],[[-34,16],[-32,9]]]){
    const start=groundPoint(...a),end=groundPoint(...b),dx=end[0]-start[0],dz=end[1]-start[1],len=Math.hypot(dx,dz);
    add(k=>{
      for(let i=0;i<5;i++){
        const side=(j,s)=>[start[0]+dx*j/5+s*dz/len*3.2,8.6+i*.86,start[1]+dz*j/5-s*dx/len*3.2];
        k.m(i===4?M.woodGold:M.wood).quad(side(i,-1),side(i,1),side(i+1,1),side(i+1,-1),[start[0],-1,start[1]]);
        stroke(k,[side(i,-1),side(i,1)],.75,M.darkwood);
      }
    });
  }
  const pipeRoute=(uv,mat,r)=> {
    const line=uv.map(([u,v,y])=>{const [x,z]=groundPoint(u,v);return [x,y,z]});
    add(k=>{
      pipe(k,line,r,mat);
      for(let i=1;i<line.length;i++){
        const a=line[i-1],b=line[i],len=Math.hypot(...b.map((v,j)=>v-a[j]));
        for(let d=7;d<len-2;d+=13){
          const pt=t=>a.map((v,j)=>v+(b[j]-v)*t);
          pipe(k,[pt(d/len),pt((d+1.6)/len)],r+0.55,M.slip);
        }
      }
    });
  };
  pipeRoute([[-132,29,7],[-114,26,5],[-102,20,7],[-89,18,10],[-73,22,9],[-56,21,8],[-42,13,11]],M.glaze,2.15);
  pipeRoute([[11,15,12],[22,19,9],[31,27,8],[33,36,4],[24,44,3],[6,46,3]],M.flame,1.6);
  pipeRoute([[5,50,2],[22,54,2],[34,50,3],[44,40,6],[50,39,8]],M.glaze,1.35);
  return world;
}
