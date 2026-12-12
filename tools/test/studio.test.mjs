import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, mkdtemp, symlink, writeFile, rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {scaffoldScene,template} from '../lib/scaffold.mjs';
import {openScene,renderPage,frameNames} from '../lib/capture.mjs';
import {verifyBake} from '../lib/verify-bake.mjs';
import {measureParts} from '../lib/inspect-capture.mjs';
import {sampleCatalog} from '../lib/sprites.mjs';

async function project(t,example){
  const scratch=await mkdtemp(path.join(os.tmpdir(),'pixel-qa-'));
  t.after(()=>rm(scratch,{recursive:true,force:true}));
  for(const name of ['tools','node_modules'])await symlink(path.resolve(template,'..',name),path.join(scratch,name),'dir');
  const dir=path.join(scratch,'scene');
  await scaffoldScene(dir,example);
  return dir;
}
const run=(dir,...args)=>execFileSync(process.execPath,args,{cwd:dir,stdio:'pipe'});

test('从空白项目到可点击的遮挡报告，区分同号物件且不改变原画',async t=>{
  const dir=await project(t,'blank');
  run(dir,'build.mjs');
  await writeFile(path.join(dir,'src/art.json'),JSON.stringify({
    title:'对照 </script>',resolution:[129,87],camera:{target:[0,0]},
    frames:[{name:'test',target:[0,0],watch:['背板']}],outline:{enabled:true},inspect:{attention:.95}
  }));
  await writeFile(path.join(dir,'src/scene/world.js'),`
    import {Kit} from '../core/kit.js';
    import {createWorld} from '../core/world.js';
    import {createPalette} from '../core/palette.js';
    export function buildWorld(){
      const world=createWorld({palette:createPalette({a:'#112233',b:'#edf4de'})});
      const k=new Kit();
      k.part('背板',()=>k.box(-4,-4,8,8,0,12,0));
      k.part('边柱',()=>k.box(-22,4,3,3,0,6,0));
      world.addMesh(k);
      const cover=new Kit();
      cover.box(3,3,14,14,2,24,1);
      world.addMesh(cover).name='前板';
      return world;
    }
  `);
  run(dir,'build.mjs');
  run(dir,'../tools/inspect.mjs','.', '--compare','1');
  const out=path.join(dir,'shots/inspect');
  const {views:[frame]}=JSON.parse(await readFile(path.join(out,'report.json')));
  assert.equal(frame.repeatable,true);assert.equal(frame.changed,0);
  const rear=frame.rows.find(o=>o.name==='背板');
  assert.equal(rear.visible,0);
  assert.ok(rear.solo>0);assert.equal(rear.blockers[0].name,'前板');
  assert.equal(rear.blockers[0].count,rear.solo);
  assert.equal(frame.watch[0].found,false);
  assert.ok(frame.warnings.includes(rear.id));
  const {browser,page,errors}=await openScene(renderPage(dir));
  try{
    const tested=await page.evaluate(()=>{
      const p=window.__pixelScene;
      p.panBy(2,-3);
      const pt=p.framing.at([23,30],6);
      const v=p.camera.position.clone().set(pt[0]*Math.SQRT2,pt[1]*2/Math.sqrt(3),pt[2]*Math.SQRT2).project(p.camera);
      return [(v.x+1)*p.view[0]/2,(1-v.y)*p.view[1]/2];
    });
    assert.ok(Math.abs(tested[0]-23)<1e-4&&Math.abs(tested[1]-30)<1e-4);
    await page.goto(new URL('shots/inspect/index.html',page.url()).href);
    await page.locator('button[data-key=keys]').click({timeout:5000});
    await page.selectOption('#list',String(rear.id));
    assert.match(await page.locator('#detail').textContent(),/前板/);
    await page.locator('button[data-key=mask]').click();
    const hidden=await page.locator('canvas').evaluate(c=>{
      const buf=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      return buf.filter((v,i)=>i%4===0&&v===252).length;
    });
    assert.equal(hidden,rear.solo);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
});

test('混合场景首帧、缓存、强制重画、分件、离线回放与透明资产',async t=>{
  const dir=await project(t,'harbour');
  run(dir,'build.mjs');
  const art=JSON.parse(await readFile(path.join(dir,'src/art.json')));
  const html=renderPage(dir),{browser,page,errors}=await openScene(html);
  try{
    const names=await frameNames(page);
    const stable=await page.evaluate(({time,count,fps})=>{
      const p=window.__pixelScene;
      for(const name of p.frameNames()){
        p.setFrame(name);
        for(let i=0;i<count;i++){
          p.freeze(time+i/fps);
          const before=p.renderer.domElement.toDataURL();
          p.invalidateShadows();p.render();
          if(p.renderer.domElement.toDataURL()!==before)return false;
        }
      }
      return true;
    },art.bake);
    assert.equal(stable,true);
    const photo=()=>page.evaluate(()=>{const p=window.__pixelScene;p.freeze(.75);return p.renderer.domElement.toDataURL()});
    await page.evaluate(name=>window.__pixelScene.setFrame(name),names[0]);
    const before=await photo(), {rows}=await page.evaluate(measureParts);
    assert.ok(rows.length>1);
    assert.equal(await photo(),before);
    await verifyBake(dir,page,names,art.bake);
    const entries=await sampleCatalog(page,html);
    assert.ok(entries.length>0&&entries.every(e=>e.width>2&&e.height>2&&e.anchor.every(Number.isFinite)));
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
});

test('AI 从源码取景，能辨别过期交付页、相邻轮廓、双层表面与画外对象',async t=>{
  const dir=await project(t,'blank');
  const inspect=(...args)=>JSON.parse(run(dir,'../tools/inspect.mjs','.', '--json',...args));
  const save=target=>writeFile(path.join(dir,'src/art.json'),JSON.stringify({
    resolution:[101,71],frames:[
      {name:'main',target,watch:['court.worker'],study:'在平台上辨认人形'},
      {name:'away',target:[100,100]}
    ]
  }));
  await save([0,0]);
  await writeFile(path.join(dir,'src/scene/world.js'),`
    import {Kit} from '../core/kit.js';
    import {createWorld} from '../core/world.js';
    import {createPalette} from '../core/palette.js';
    export function buildWorld(){
      const world=createWorld({palette:createPalette({a:'#112233',b:'#edf4de'})});
      const ground=new Kit();
      ground.part('地表',k=>k.box(-20,-20,40,40,-1,1,0));
      ground.part('平台',k=>k.box(-10,-10,20,20,3,1,0));
      world.addMesh(ground);
      const worker=new Kit();
      worker.part({id:'court.worker',name:'巡检员',role:'人物',intent:'站在平台上'},k=>k.box(-2,-2,4,4,4,8,1));
      world.addMesh(worker);
      return world;
    }
  `);
  const first=inspect('--object','court.worker','--nearby','3');
  assert.equal(first.build.status,'missing');
  assert.deepEqual(first.objects[0].frames,['main']);
  assert.equal(first.views[1].query.object.status,'no-sample');
  const subject=first.views[0].subjects[0];
  assert.equal(subject.key,'court.worker');
  assert.match(subject.source[0],/^src\/scene\/world.js:\d+$/);
  assert.equal(subject.touching[0].name,'平台');
  assert.deepEqual(subject.extent.min,[-2,4,-2]);
  assert.deepEqual(subject.extent.max,[2,12,2]);
  assert.ok(first.views[0].query.nearby.some(m=>m.name==='平台'));
  const mask=await readFile(path.join(first.out,first.views[0].images.silhouette));
  assert.equal(mask.toString('ascii',1,4),'PNG');

  run(dir,'build.mjs');
  const before=await readFile(path.join(dir,'index.html'));
  const point=inspect('--pick','50,27','--surface','0,0','--project','0,8,0');
  assert.equal(point.build.status,'current');
  const {pick,surface,project:projection}=point.views[0].query;
  assert.equal(pick.key,'court.worker');
  assert.ok(pick.hit.at.every(Number.isFinite));
  assert.deepEqual(surface.hits.map(o=>o.at[1]),[12,4,0]);
  assert.deepEqual(projection.pixel,[50,27]);
  await save([4,4]);
  const after=inspect('--frame','main','--region','44,14,12,16');
  assert.equal(after.build.status,'different');
  assert.deepEqual(await readFile(path.join(dir,'index.html')),before);
  const {views:[v]}=JSON.parse(await readFile(path.join(after.out,'report.json')));
  assert.deepEqual(v.target,[4,4]);
  assert.deepEqual(v.origin,[-56,0,-6]);
  assert.equal(v.rows.find(o=>o.key==='court.worker').box[1],subject.box[1]-4);
  assert.ok(v.query.region.members.some(m=>m.key==='court.worker'));
  assert.deepEqual(v.crop,[44,14,12,16]);
  assert.throws(()=>inspect('--region','99,2,6,6'),/查询范围超出/);
});
