import {test} from 'node:test';
import {prepareView,briefView} from '../lib/inspect-report.mjs';
import assert from 'node:assert/strict';
import {framing,groundPoint,groundXZ,localBasis} from '../../isometric-pixel-template/src/core/framing.js';
import {Kit} from '../../isometric-pixel-template/src/core/kit.js';
import {normalizeAssets} from '../lib/sprites.mjs';

test('奇数画幅、负坐标、半格、平移与非零高度均能往返',()=>{
  const frame=framing([215,133],[-13,17],[1.6,-2.5]);
  assert.deepEqual(frame.project([-13,0,17]),[105,64]);
  assert.deepEqual(groundXZ(9,-3),[1.5,-7.5]);
  assert.deepEqual(groundPoint(9,-3,2),[1.5,2,-7.5]);
  for(const point of [[10,-3,50],[1.5,4,-1],[12,0,0]]){
    assert.deepEqual(frame.at(frame.project(point),point[1]),point);
  }
  const anchor=[-2,3,1], dest=[106,72];
  const pos=frame.align(dest,anchor,12);
  assert.equal(pos[1],12);
  assert.deepEqual(frame.project(pos.map((a,i)=>a+anchor[i])),dest);
  assert.equal(frame.bounds([]),null);
  const b=frame.bounds([[1,0,1],[1,10,1],[-2,0,1]]);
  assert.equal(b.width,3);assert.equal(b.height,10);
  const P=localBasis(10,20,3,Math.PI/2,.25);
  assert.deepEqual(P(4,0,1),[27,5,17]);
});

test('多级诊断名称保留原始几何、描边编号与材质',()=>{
  const block=k=>k.box(0,0,4,5,0,8,2);
  const a=new Kit(),b=new Kit();
  a.group(k=>{block(k);block(k)});
  b.group(k=>k.part('仓库',q=>{block(q);q.part('门',block)}));
  assert.deepEqual(a.pos,b.pos);assert.deepEqual(a.info,b.info);
  assert.deepEqual(b.toGeometry().userData.pixelParts.map(x=>x.name),['门','仓库']);
});

test('兼容清单中的两种锚点与外置安装点，拒绝不完整或重复的记录',()=>{
  const row={id:'A',file:'a.png',title:'帆',size:[5,9],origin:[0,12]};
  const [item]=normalizeAssets({sprites:[row]});
  assert.deepEqual(item.anchor,[0,12]);assert.equal(item.width,5);
  assert.deepEqual(normalizeAssets({assets:[{...row,anchor:{x:1.5,y:-2}}]})[0].anchor,[1.5,-2]);
  assert.throws(()=>normalizeAssets({assets:[row,row]}),/重复/);
  assert.throws(()=>normalizeAssets({assets:[{...row,origin:[1]}]}),/锚点/);
  assert.throws(()=>normalizeAssets({assets:[{...row,file:'../a.png'}]}),/文件/);
});


test('重点对象按稳定 ID 选择，重名不猜测，触边即使 100% 可见也保留证据',()=>{
  const base={name:'人员',visible:3,solo:3,box:[8,5,10,9],margins:[8,5,0,1],edge:true,blockers:[],touching:[]};
  const view={width:10,height:10,files:{},query:{},catalog:[],rows:[
    {...base,id:1,key:'a'}, {...base,id:2,key:'b'}, {...base,id:3,key:'b'}]};
  const crop=prepareView(view,{watch:['人员','b','a']},{attention:.25},()=>{});
  assert.deepEqual(view.watch.map(x=>x.status),['ambiguous','ambiguous','visible']);
  assert.deepEqual(view.duplicateKeys,['b']);
  assert.deepEqual(crop.rect,[0,0,10,10]);
  assert.equal(briefView(view).subjects[0].key,'a');
  assert.equal(briefView(view).subjects[0].edge,true);
});
