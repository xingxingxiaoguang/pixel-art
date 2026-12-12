import {Kit} from '../core/kit.js';
import {createWorld} from '../core/world.js';
import {palette} from '../theme/palette.js';
import {printSurface} from '../theme/print.js';
import {basis} from './forms.js';
import {landscape,shelves,bluffAsset,regolith,craterAsset} from './terrain.js';
import {coilPack,shoe,fractureAsset,guide,brokenGuide,shuttle,cartridge,jacketAsset} from './loom.js';
import {switchbox,insulator,gantry,derrick,liftBed} from './rail.js';
import {airlock,refuge,quarters,lockCourt,neck,nursery,seedling,supplies,person} from './life.js';
import {addBasin} from './horizon.js';
import {assemble} from './district.js';
export const assets=[
 ['A01','Impact floor',craterAsset,'撞击坑断面'],['A02','Shelved breccia',bluffAsset,'角砾断崖'],['A03','Regolith slab',regolith,'风化坡坪'],
 ['B01','Induction pack',(k,P)=>coilPack(k,(a,b,h)=>P(a-6,b,h-16)),'感应线圈组'],['B02','Rail saddle',shoe,'承载鞍座'],['B03','Fractured head',fractureAsset,'破裂导轨头'],
 ['C01','Guide trough',(k,P)=>guide(k,(a,b,h)=>P(a,b,h-14)),'长轨槽段'],['C02','Sheared rail',(k,P)=>brokenGuide(k,(a,b,h)=>P(a,b,h-12)),'剪断轨节'],['C03','Inspection sled',shuttle,'检修梭车'],
 ['D01','Transfer crane',derrick,'换卷桁吊'],['D02','Bypass junction',switchbox,'旁路接线箱'],['D03','Ceramic interlock',insulator,'陶瓷绝缘排'],
 ['E01','Pressure nursery',nursery,'气密育苗架'],['E02','Culture tray',seedling,'营养床叶簇'],['E03','Oxygen rack',supplies,'氧瓶托架'],['E04','Shift mechanic',person,'轮班检修员'],
 ['F01','Copper exchange drum',cartridge,'可换绕线盒'],['F02','Buried crew hull',quarters,'坑壁栖居舱'],['F03','Lock valve',lockCourt,'多层压力闸'],['F04','Press jacket',jacketAsset,'机床装甲罩']
];
export async function buildWorld(){
 const world=createWorld({palette,surface:printSurface});
 // 取景坐标与发布锚点都沿用装配时的同一安装点。
 const mount=basis(0,12,0,.66);
 world.assets=assets.map(([id,en,draw,name])=>({id,en,name,at:mount(0,0)}));
 const id=new URLSearchParams(location.search).get('asset');
 const selected=assets.find(a=>a[0]===id);
 const k=new Kit();
 if(selected){
   world.skyColor='#12131b';
   world.assetId=id;
   selected[2](k,mount);
   world.addMesh(k);return world;
 }
 await addBasin(world);
 world.bounds=[-300,-50,-300,310,105,310];
 const terrain=new Kit();
 landscape(terrain);shelves(terrain);world.addMesh(terrain,true).name='月壤与坡肩';
 assemble(k);world.addMesh(k);
 return world;
}
