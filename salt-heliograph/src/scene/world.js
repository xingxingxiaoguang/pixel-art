import { createWorld } from '../core/world.js';
import { Kit } from '../core/kit.js';
import { palette, M } from '../theme/palette.js';
import { landscape, distance, crustTile, ledge, saltGrass, subsidence } from './terrain.js';
import { relayMirror, relayHall, cart, mast, operator, bridge, battery, spur, wreck, opticalShop, hoist, mirrorRack, bunkhouse, storage } from './station.js';
import { mainTower, failedMirror, bypass, calStand } from './optics.js';
import { ground, point, floorPolygon } from './geometry.js';

export const specimens = {
  'A01': mainTower, 'A02': relayMirror, 'A03': relayHall,
  'T01': crustTile, 'T02': ledge, 'T03': bridge,
  'P01': cart, 'P02': mast, 'P03': battery,
  'V01': saltGrass, 'P04': operator, 'A04': wreck,
  'A05': opticalShop, 'A06': bunkhouse, 'P05': hoist, 'P06': storage,
  'A07': failedMirror, 'T04': subsidence, 'P07': bypass, 'P08': calStand
};

function road(k,points,width,mat,height=.3){
  for(let i=1;i<points.length;i++){
    const [u,v]=points[i-1],[a,b]=points[i],du=a-u,dv=b-v,l=Math.hypot(du,dv);
    const x=-dv/l*width/2,y=du/l*width/2;
    floorPolygon(k,[[u-x,v-y],[a-x,b-y],[a+x,b+y],[u+x,v+y]],height,mat);
  }
}
function station(k) {
  const stations = new Map([
    [mainTower,{id:'array.tower',name:'子午塔',role:'主体'}],
    [opticalShop,{id:'yard.shop',name:'换镜工场',role:'建筑'}],
    [bridge,{id:'road.bridge',name:'潮沟检修桥',role:'通路'}],
    [wreck,{id:'road.wreck',name:'旧海床船骸',role:'遗迹'}]
  ]);
  const at=(fn,u,v,...args)=>{
    const id=Object.keys(specimens).find(key=>specimens[key]===fn);
    k.group(()=>k.part(stations.get(fn) ?? (id??'工位')+' @ '+u+','+v,()=>fn(k,...ground(u,v),...args)));
  };
  // The repair yard once flooded to the shop plinth. Receding salt lines stop at the apron, away from the clean pan.
  const apron=[[-187,-17],[-172,-37],[-134,-48],[-107,-39],[-85,-20],[-84,-9],[-106,0],[-131,3],[-150,-1],[-169,2],[-183,-5]];
  floorPolygon(k,apron,.25,M.yard);
  for(const stripe of [
    [[-182,-7],[-168,-2],[-146,-5],[-132,-2],[-111,-4],[-96,-10]],
    [[-182,-10],[-165,-5],[-148,-8],[-130,-5],[-115,-7]],
  ])road(k,stripe,1.6,M.chalk,.42);
  for(const [u,v,length] of [[-169,-18,17],[-146,-24,14],[-124,-31,9]]){
    road(k,[[u,v],[u+length,v+length*.45]],1.8,M.fossil,.43);
  }
  road(k,[[-185,-17],[-133,-16],[-92,-6],[-74,1],[-61,7],[-24,17],[4,21],[46,47]],7,M.dust);
  road(k,[[5,21],[39,15],[85,1],[134,-14],[187,-25]],5,M.sand);
  for(const offset of [-1.8,1.8])
    road(k,[[-182,-17+offset],[-132,-16+offset],[-94,-6+offset],[-74,1+offset],[-62,6+offset]],.8,M.fossil,.41);
  at(relayMirror,33,-45,.83);
  at(relayMirror,89,-58,-.9);
  at(relayMirror,160,19,.83);
  at(failedMirror,100,-26,false);
  at(failedMirror,154,-3,true);
  const supports=[[-35,4,14],[11,4,21.6],[57,-9,21.6],[94,-42,21.6]];
  for(const [u,v] of supports.slice(1)) at(bypass,u,v);
  for(let i=1;i<supports.length;i++){
    const [u,v,h]=supports[i-1],[a,b,j]=supports[i];
    for(const [offset,wire] of [[-4,M.ink],[2,M.ferric]]) {
      k.cable(point(u+offset,v,h),point(a+offset,b,j),{sag:i===1?9:6.5,width:1.15,material:wire});
    }
  }
  at(calStand,8,-30);
  at(operator,16,-23);
  // The survey sight line runs above a salvaged trough, from collimator to target.
  for(const [u,v] of [[15,-32],[21,-35],[27,-38]]){
    const [x,z]=ground(u,v);
    k.box(x-1.2,z-1.2,2.4,2.4,0,1.9,M.primer);
  }
  // A pale causeway has a dark expansion joint at each change of direction.
  const service=[[-159,-7],[-127,-8],[-91,3],[-71,12],[-42,16],[-16,21],[4,25],[37,41],[49,48]];
  road(k,service,5.5,M.sand,.50);
  road(k,service,4.2,M.chalk,.60);
  for(const [u,v] of [[-105,-1],[-76,10],[-31,18],[-3,23],[22,34],[38,42]]){
    road(k,[[u-.8,v-1.4],[u+.4,v+1.6]],.8,M.fossil,.71);
  }
  // The operator follows a connected service path from the bridge to the shutter gallery.
  at(mainTower,-29,-17);
  at(relayHall,-60,8);
  at(bridge,37,55.5);
  at(battery,12,20);
  // The spillway beacon and two red bollards identify the one dry pedestrian entrance.
  for(const [u,v] of [[55,49],[46,45]]){
    const [x,z]=ground(u,v);
    k.box(x-.9,z-.9,1.8,1.8,0,4.6,M.bone);
    k.box(x-1.05,z-1,2.1,2,2.8,1.6,M.oxide);
  }
  at(battery,-99,1);
  at(cart,-17,18);
  at(operator,-9,22);
  at(operator,55,33);
  at(mast,67,38);
  at(mast,-125,-7);
  at(spur,-70,16,15);
  // The west bay is changing out a cracked foil panel. A paved sidetrack brings the trolley right under the hoist.
  road(k,[[-83,2],[-109,-9],[-124,-19],[-154,-24],[-174,-19]],6,M.dust);
  at(opticalShop,-141,-29);
  at(hoist,-171,-8);
  at(mirrorRack,-146,-3);
  at(operator,-160,-3);
  at(cart,-122,-5);
  at(operator,-129,-8);
  // Crew quarters occupy the upper terrace. Three storage cells buffer the station between pulse trains.
  road(k,[[-127,-25],[-101,-39],[-83,-49],[-55,-54],[-28,-58],[9,-52],[40,-40]],3.5,M.sand);
  at(bunkhouse,-90,-48);
  at(bunkhouse,-61,-60);
  at(storage,-111,-54);
  at(ledge,-184,4);
  for(const [u,v] of [[-107,-3],[-115,-8],[149,40],[176,18],[-150,11]]) at(saltGrass,u,v);
  at(crustTile,200,115);
  at(wreck,-118,68);
  for(const [u,v] of [[-197,-13],[-190,-14],[-182,-14]]){
    const [x,z]=ground(u,v);
    k.tbox(x-2.8,z-2,5.6,4,0,3.5,.7,.6,M.sand);
    k.box(x-.6,z-.6,1.2,1.2,3.5,3,M.iron);
  }
  // Half-buried conduit reappears near the survey benchmark after crossing the salt.
  road(k,[[28,70],[9,82],[-35,94],[-70,104]],4,M.shell,.08);
  for(const [u,v] of [[6,85],[-24,94],[-54,101]]){
    const [x,z]=ground(u,v);
    k.cyl(x,z,1.2,-.3,4.4,6,M.bone);
    k.cyl(x,z,1.23,2.4,1.2,6,M.oxide);
  }
}
export function buildWorld(){
  const world=createWorld({palette, surface: {shade: `
    vec3 n=normalize(vN);
    float d=dot(n,uLightDir);
    tone=d>.50?0.:(d>.05?.5:1.);
    float light=shadowAt(vWorld+n*1.35);
    col=mix(ramp(idx,4.),ramp(idx,tone*2.),light);
  `}});
  const k=new Kit();
  const specimen=new URLSearchParams(window.location.search).get('asset');
  if(specimen && specimens[specimen]) {
    specimens[specimen](k,0,0);
    world.addMesh(k,true);
    world.bounds=[-54,-6,-54,54,102,54];
    return world;
  }
  const land=new Kit();
  distance(land);
  landscape(land);
  land.part({id:'array.sink', name:'东阵塌口', role:'地貌', intent:'湿灰内壁与卤水夹出塌陷边界'},()=>subsidence(land,...ground(112,-17)));
  world.addMesh(land,false).name='盐壳与远岸';
  station(k);
  world.addMesh(k);
  world.bounds=[-164,-10,-158,156,103,150];
  return world;
}
