import {createWorld} from '../core/world.js';
import {Kit} from '../core/kit.js';
import {palette} from '../theme/palette.js';
import {Plate} from './plate.js';
import {paintedLandscape,dryCrown,pilgrim,strata,drawWind,duneShoulder} from './basin.js';
import {irisCity,arcade,terraces,spire,brokenLift,eastGallery,engineRoom} from './ruins.js';
import {duneTile,plant,tufts,rover,vane} from './wastes.js';
import {derrick,gantry,overturned,hardpan,feedTile,grassTile} from './salvage.js';

export function camp(p) {
  p.oval('clay',3,1,25,4);
  p.line('deep',-13,-2,-13,-19,1.5);p.line('deep',10,-1,10,-15,1.6);
  p.poly('rust',[[-20,-11],[-13,-20],[3,-18],[13,-16],[22,-8],[1,-9]]);
  p.poly('copper',[[-20,-11],[-13,-20],[-7,-19],[-12,-12]]);
  p.path('cream',[[-20,-11],[1,-9],[22,-8]],1.5);
  p.line('deep',22,-8,26,1,1);p.line('deep',-20,-11,-26,0,1);
  for(const x of [-10,-4,3]){p.rect('hull',x,-5,5,5);p.rect('green',x,-5,5,1.6);}
}
export function conduit(p) {
  p.poly('umber',[[-21,-4],[14,-9],[23,-6],[22,-2],[-18,5]]);
  p.line('patina',-20,-2,20,-7,4);p.line('green',-20,-3,20,-8,1.5);
  for(const x of [-14,0,14])p.line('iron',x,-3-x*.125,x+1,-7-x*.125,2.5);
}
export function pump(p){
  p.oval('umber',0,0,14,3);
  p.poly('hull',[[-11,-1],[-11,-8],[-7,-12],[5,-13],[12,-8],[11,-1],[7,2],[-7,2]]);
  p.poly('green',[[-10,-8],[-5,-13],[4,-14],[12,-10],[7,-7]]);
  p.rect('deep',-5,-8,10,7);
  for(const x of [-4,-1,2])p.line('alloy',x,-8,x,-1,1);
  p.path('rust',[[-11,-3],[-17,-3],[-28,1]],3);
  p.path('enamel',[[9,-6],[15,-9],[19,-9]],2);
}
export const assets = [
  ['01','鸢尾城全体',irisCity,1],['02','引水拱廊',arcade,1],['03','居住台地',terraces,1],
  ['04','双峰断塔',spire,1],['05','损坏的升力导片',brokenLift,1.6],['06','气候塔残冠',dryCrown,1.6],
  ['07','大陆板壳断口',strata,1.05],['08','管廊接节',conduit,1.3],['09','风成沙地块',duneTile,1],
  ['10','勘测车',rover,1.45],['11','补水营',camp,1.32],['12','测风旗',vane,1.65],
  ['13','盐灌木',plant,1.65],['14','伏沙草簇',tufts,2.2],['15','行旅者',pilgrim,2.1],
  ['16','打捞吊架',derrick,1.2],['17','暗廊闸门',gantry,1.5],['18','内环街廓',eastGallery,1],
  ['19','干渠泵房',pump,1.7],['20','船腹破舱',engineRoom,1],['21','倒扣城腹',overturned,.94],
  ['22','干裂硬土块',hardpan,1],['23','供水槽地块',feedTile,1],['24','荒草地块',grassTile,1],
  ['25','背风沙脊',duneShoulder,1]
];
export function buildWorld(){
  const world=createWorld({palette});
  const fresh=()=>new Kit().setScale(1,1,1);
  const k=fresh();
  const p=new Plate(k);
  const specimen=new URLSearchParams(location.search).get('specimen');
  if(specimen!==null){
    const item=assets.find(row=>row[0]===specimen);
    if(!item)throw Error('未知资产编号 '+specimen);
    item[2](p.sub(256,159,item[3]));
    world.skyColor='#e4d7bd';
  }else paintedLandscape(p);
  const mesh=world.addMesh(k,false);
  if(specimen!==null) {
    world.specimenNames=assets.map(([id,name,,sourceScale])=>({id,name,sourceScale}));
    world.setSpecimen=(id)=>{
      const item=assets.find(row=>row[0]===id), model=fresh();
      item[2](new Plate(model).sub(256,159,item[3]));
      mesh.geometry.dispose();mesh.geometry=model.toGeometry();
    };
  } else {
    const air=fresh();
    drawWind(new Plate(air,[0,0],1,0,'',{z:p.depth.z+1}));
    const drift=world.addMesh(air,false);drift.userData.part={id:'basin.wind',name:'风沙',role:'运动层'};
    world.updaters=[t=>{
      const offset=-Math.round(2*Math.sin(t*1.65));
      drift.position.set(offset*Math.SQRT1_2,0,-offset*Math.SQRT1_2);
    }];
  }
  return world;
}
