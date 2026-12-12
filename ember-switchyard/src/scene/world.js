import { Kit, F_NOLINE, F_EMIT, mulberry32 } from '../core/kit.js';
import { createWorld } from '../core/world.js';
import { G,V } from '../config.js';
import { palette,M } from '../theme/palette.js';
import { canyon,cliffTile,groundPoint,landscape } from './terrain.js';
import { bushing,coil,drainTile,grass,hall,lichen,pipeTile,pylon,rectifier,roadTile,shard,trolley,valve,well,worker,serviceBay,liftedCore,lockpost,bridgeSpan,shelter,filterRack,windFlag,lampBench,valveStack,finBank,condenser,fusedBreaker } from './assets.js';

export const catalog = [
  ['01','肋拱换流厅','CONVERTER NAVE',hall],['02','分级整流塔','RECTIFIER STACK',rectifier],['03','三脚取热井','WELLHEAD',well],['04','绕组与瓷套','COIL BANK',coil],
  ['05','双层馈线塔','FEEDER MAST',pylon],['06','断层崖沿','FAULT EDGE',cliffTile],['07','铸栅路板','SERVICE DECK',roadTile],['08','围堰泄流槽','RELIEF FLUME',drainTile],
  ['09','抱箍供热管','JACKET PIPE',pipeTile],['10','泄压手轮','BLEED VALVE',valve],['11','绝缘瓷套','BUSHING',bushing],['12','滤罐运车','FILTER CART',trolley],
  ['13','黑曜石脊','GLASS FIN',shard],['14','隔热壳衣','SCALE LICHEN',lichen],['15','背风焦草','CINDER SEDGE',grass],['16','巡检工','LINE KEEPER',worker],
  ['17','旁路换芯台','BYPASS SERVICE BAY',serviceBay],['18','吊装滤芯','LIFTING CARTRIDGE',liftedCore],['19','检修封锁牌','ISOLATOR TAG',lockpost],['20','钢桥梯段','RAVINE SPAN',bridgeSpan],
  ['21','交班帆棚','SHIFT SHELTER',shelter],['22','罐芯备品架','SPARE CARTRIDGES',filterRack],['23','测灰风旗','ASH PENDANT',windFlag],['24','值簿灯案','LOGBOOK BENCH',lampBench],
  ['25','光隔离阀塔','THYRISTOR VALVE',valveStack],['26','叠片散热模组','COOLER LAMELLAE',finBank],['27','三程冷凝歧管','CONDENSER LOOP',condenser],['28','熔损断路器','FUSED BREAKER',fusedBreaker]
];
export const studySpacing=640;
export function buildWorld(){
  const world=createWorld({palette,surface:{shade:`
    vec3 n = normalize(vN);
    float facing = dot(n,uLightDir);
    tone = facing < 0.04 ? 1.0 : (facing < 0.58 ? 0.5 : 0.0);
    float lit = shadowAt(vWorld + n * 1.1);
    col = mix(ramp(idx,tone*2.0),ramp(idx,4.0),(1.0-lit)*0.48);
  `}});
  function model(draw,x,z,y=0,scale=1){
    const k=new Kit();draw(k);
    const mesh=world.addMesh(k);mesh.position.set(x*G,y*V,z*G);mesh.scale.setScalar(scale);
    const kind=catalog.find(row=>row[3]===draw);
    if(kind)mesh.name=kind[1]+' @ '+Math.round(x-z)+','+Math.round((x+z)/2);
    return mesh;
  }
  if(new URLSearchParams(location.search).has('plate')){
    for(const [i,row] of catalog.entries()){
      const [x,,z]=groundPoint((i+1)*studySpacing,0);
      model(row[3],x,z);
    }
    return world;
  }
  world.skyColor='#de977f';
  world.bounds=[-215,-47,-222,215,142,202];
  const back=new Kit();landscape(back);world.addMesh(back,false).name='远岸冷却轮';
  const earth=new Kit();canyon(earth);world.addMesh(earth,false).name='峡谷台地';
  const place=(draw,s,t,y=0,scale=1)=>{const [x,,z]=groundPoint(s,t);return model(draw,x,z,y,scale);};

  // The low-pressure feeder follows x along an established alignment into the nave.
  place(hall,16,-4,0,1.19).userData.part = {id:'plant.hall', name:'肋拱换流厅', role:'主体'};
  place(rectifier,-25,-31,0,1.44);
  const wellS=-137,wellT=-7;
  place(well,wellS,wellT,0,1.16).userData.part = {id:'plant.well', name:'三脚取热井', role:'设备'};
  const [wx,,wz]=groundPoint(wellS,wellT);
  const pipeKit=new Kit();
  for(let q=0;q<5;q++) pipeTile(pipeKit,wx+23+16*q,wz,0);
  pipeKit.cylZ(wz-42,wz,wx+95,6.2,3.1,8,M.copper);
  for(const along of [4,16,29,40])pipeKit.cylZ(wz-along-1,wz-along+.8,wx+95,6.2,3.8,8,M.iron);
  pipeKit.cylX(wx+94,wx+103,6.2,wz-42,3.1,8,M.copper);
  world.addMesh(pipeKit);
  place(coil,97,4,0,1.05);place(coil,112,-15,0,.92);
  place(pylon,167,-11,0,1.09);place(pylon,218,-34,0,.81);
  const wires=new Kit().f(F_NOLINE);
  function span(sa,ta,ha,sb,tb,hb,sag,width=1.3){
    wires.cable(groundPoint(sa,ta,ha),groundPoint(sb,tb,hb),{sag,width,material:M.ink});
  }
  for(const dir of [-1,1]){
    span(97,4,46,167+dir*11,-11+dir*5.5,50,9);
    span(167+dir*11,-11+dir*5.5,50,218+dir*8,-34+dir*4,41,6);
    span(218+dir*8,-34+dir*4,41,274+dir*8,-43+dir*4,38,5);
  }
  world.addMesh(wires);
  // External switch leads meet the actual transformer terminals and split into the two feeder spans.
  const bus=new Kit();
  const [hx,,hz]=groundPoint(16,-4);
  const [cx,,cz]=groundPoint(97,4);
  const [cx2,,cz2]=groundPoint(112,-15);
  // A field-built bypass leaves the exposed face, follows the surviving east wall,
  // then climbs on crooked temporary stanchions before joining the existing high line.
  const portX=hx+43*1.19, portZ=hz-20;
  const frontZ=hz+22*1.19;
  bus.cylX(hx+39*1.19,portX+5,23.8,frontZ,1.5,6,M.copper);
  bus.cylZ(hz+11,frontZ,portX+5,23.8,1.5,6,M.copper);
  edgeBus([portX+5,23.8,hz+11],[portX+8,45,hz+8],2.1,M.copper);
  bus.cylZ(portZ,hz+8,portX+8,45,1.4,6,M.copper);
  edgeBus([portX+8,45,portZ],[portX,50,portZ],2.0,M.copper);
  function edgeBus(a,b,w,mat){bus.f(F_NOLINE).ribbon(a,b,w,mat).f(0);}
  for(const [dx,dz,hh] of [[5,19,21],[8,8,41]]){
    bus.tbox(portX+dx-1.5,hz+dz-1.5,3,3,0,hh,1,1,M.iron);
    bus.cyl(portX+dx,hz+dz,2.6,hh,1.5,8,M.ceramic);
  }
  for(const [off,endX,endZ] of [[0,cx,cz],[5,cx2,cz2]]){
    const xx=portX+off, zz=portZ-off;
    bushing(bus,xx,zz,41,8);
    bus.f(F_NOLINE).ribbon([xx,50,zz],[endX,50,zz],2.1,M.copper).ribbon([endX,50,zz],[endX,50,endZ],2.1,M.copper);
    bus.ribbon([endX,50,endZ],[endX,43,endZ],2,M.brass).f(0);
  }
  // Valve chest and throat join the horizontal run to the concealed heat exchanger.
  bus.tbox(wx+89,wz-44,13,8,0,8,1,1,M.graphite);
  valve(bus,wx+96,wz-40,7.3);
  world.addMesh(bus).name='铜排与接头';
  // Inspection bridge and the open, disconnected emergency spill alcove.
  const [rx,,rz]=groundPoint(-94,8);
  for(let j=0;j<5;j++)model(roadTile,rx+j*16,rz,0);
  for(let j=0;j<3;j++)model(drainTile,wx+4+j*16,wz+17,0);
  model(valve,wx+8,wz+17,3);
  model(valve,wx+53,wz-1,7);
  model(trolley,rx+43,rz,2.8);
  model(worker,rx+27,rz+4,2.8);
  place(worker,92,20);
  place(fusedBreaker,32,37,-1.2,1.15);
  // Fallen parts of the shoulder radiator emerge from an undisturbed ash tongue.
  const [ax,,az]=groundPoint(23,33);
  const wreck=new Kit();
  for(const [dx,dz,ht] of [[-7,3,3.8],[1,-2,5.2],[10,2,3.1]]){
    wreck.m(M.graphite).quad([ax+dx-3,1,az+dz-3],[ax+dx+4,1.4,az+dz-4],[ax+dx+6,ht,az+dz+1],[ax+dx-2,ht+.7,az+dz],[ax,0,az]);
  }
  world.addMesh(wreck);
  const rail=new Kit();
  rail.railing([[rx-7,rz+8,2.5],[rx+41,rz+8,2.5]],{h:5,step:12,thick:1,rails:[1],m:M.graphite});
  world.addMesh(rail);

  // A working bypass keeps the line alive while the third cartridge is replaced.
  const [bx,,bz]=groundPoint(145,17);
  model(serviceBay,bx,bz,0);
  const load=model(liftedCore,bx+16.5,bz+8.8,6);
  load.userData.part={id:'lift.core',name:'悬吊滤芯',role:'运动件'};
  const rope=new Kit();
  rope.f(F_NOLINE).ribbon([0,0,0],[0,1,0],1.3,M.ink);
  const hoistLine=world.addMesh(rope);hoistLine.userData.part = {id:'lift.line', name:'起吊绳', role:'索具', intent:'允许吊架挡住固定端，运动端要跟随滤芯'};
  hoistLine.position.set((bx+16.5)*G,0,(bz+8.8)*G);
  world.updaters=[(step)=>{
    const phase=step%8;
    const lift=phase<2?0:phase<4?(phase-2)/2:phase<6?1:(8-phase)/2;
    const y=5+5*lift;
    load.position.y=y*V;
    hoistLine.position.y=(y+11)*V;
    hoistLine.scale.y=23.4-(y+11);
  }];
  model(k=>worker(k,0,0,0,'crouch'),bx+13,bz+16,0,1.04);
  model(k=>worker(k,0,0,0,'signal'),bx-16,bz+15,0,1.10);
  model(lockpost,bx-21,bz+14);
  // Level cassettes step down across the ravine. The end positions meet the near shelf.
  const [bridgeX,,bridgeZ]=groundPoint(163,33);
  for(let i=0;i<8;i++)model(bridgeSpan,bridgeX,bridgeZ+i*16,1-i*2.35);
  for(let i=8;i<11;i++)model(bridgeSpan,bridgeX,bridgeZ+i*16,-15.5);
  model(lockpost,bridgeX-6,bridgeZ+158,-16);
  model(worker,bridgeX-1,bridgeZ+75,-9.5);
  const tie=new Kit();
  tie.cylX(bx-26,bx+13,2.8,bz-6,1.7,6,M.copper);
  world.addMesh(tie);

  for(const [s,t] of [[-207,20],[-193,26],[12,49]]){
    place(cliffTile,s,t,1);
  }
  const random=mulberry32(9374);
  for(const [s,t,h] of [[-215,-15,1.2],[-179,-16,.68],[-193,10,.6],[-76,-37,1.31],[-86,-33,.8],[137,-36,.75],[220,-2,.74],[-192,93,1.15],[153,97,1.42],[186,104,.76]]){
    place(shard,s,t,t>75?-16:0,h);
  }
  // The shift clerk stores dry filter cartridges beneath a patched ash canvas.
  const [sx,,sz]=groundPoint(-204,-1);
  model(shelter,sx,sz).userData.part = {id:'shift.tent', name:'交班帆棚', role:'建筑'};
  model(lampBench,sx+5,sz+11,1.6);
  model(worker,sx+11,sz+16).userData.part = {id:'shift.keeper', name:'棚沿巡检工', role:'人物', intent:'与棚影分开，仍靠近交班灯案'};
  model(filterRack,sx+26,sz+8);
  model(windFlag,sx-15,sz-5);
  // Each herb colony follows sheltered cracks, clustered on the lee side of glass fins.
  for(const [s,t] of [[-210,3],[-175,17],[-110,20],[-61,-28],[-18,35],[96,26],[183,9],[217,-9],[145,101],[-188,95]]){
    for(let i=0;i<4;i++){
      place(i%3===1?grass:lichen,s+i*3.7+random()*2.6,t+random()*3,t>75?-16:0,.75+random()*.33);
    }
  }
  const smoke=new Kit();
  const steamAt=(s,t,xoff,height,size,material)=>{
    const [x,,z]=groundPoint(s+xoff,t-.18*xoff);
    smoke.f(F_NOLINE|F_EMIT);smoke.rock(x,height,z,size*1.17,size*.74,size*.39,material,Math.round(height));smoke.f(0);
  };
  for(const [dx,h,r,m] of [[0,37,3,M.ash],[-3,43,4,M.ash],[-6,48,5,M.lip],[-7,53,4,M.lip],[-13,57,6,M.lip],[-22,61,7,M.haze],[-30,64,7,M.haze],[-43,68,8,M.haze]]){
    steamAt(wellS,wellT,dx,h,r,m);
  }
  world.addMesh(smoke,false);
  return world;
}
