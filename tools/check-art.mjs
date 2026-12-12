#!/usr/bin/env node
// 比对已发布的原图和取景页，检查资产描述。这里不作美术评分。
import path from 'node:path';
import {readFile,readdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import sharp from 'sharp';
import {openScene,renderPage,grabPair,dataUrlToBuffer} from './lib/capture.mjs';
import {inspectSource} from './lib/scene-build.mjs';
import {normalizeAssets} from './lib/sprites.mjs';

const requireShots=process.argv.includes('--shots');
const json=async file=>JSON.parse(await readFile(file,'utf8'));
const pixels=file=>sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
async function check(dir) {
  const {art,file,status}=await inspectSource(dir);
  if(status!=='current')throw Error(path.join(dir,file)+' 与当前源码不一致，请重新运行 npm run publish:art');
  // Git 只跟踪主入口。可选交付物成套检查，残缺的发布不能静默跳过。
  const published=['cover.png','atlas.png','assets/manifest.json'].some(name=>existsSync(path.join(dir,name)));
  if(requireShots && !published)throw Error(path.basename(dir)+' 尚未生成交付物，请先运行 npm run publish:art');
  const assets=published?normalizeAssets(await json(path.join(dir,'assets/manifest.json'))):[];
  for(const asset of assets){
    const file=path.join(dir,'assets',asset.file);
    const {data,info}=await pixels(file);
    if(!(await sharp(file).metadata()).hasAlpha)throw Error(file+' 缺少透明通道');
    if(info.width!==asset.width||info.height!==asset.height)throw Error(file+' 与清单尺寸不符');
    if(!data.some((v,i)=>i%4===3 && v))throw Error(file+' 全透明');
  }
  if(published)await sharp(path.join(dir,'atlas.png')).metadata();
  const frames=art.frames?.length?art.frames:[{name:null}];
  const {browser,page,errors}=await openScene(renderPage(dir));
  try{
    const names=await page.evaluate(()=>window.__pixelScene.frameNames());
    if(JSON.stringify(names)!==JSON.stringify((art.frames??[]).map(f=>f.name)))
      throw Error('页面与 art.json 机位列表不符');
    for(const [i,frame] of frames.entries()){
      const {raw}=await grabPair(page,frame.name);
      const src=await pixels(dataUrlToBuffer(raw));
      const w=art.camera?.zooms?.[frame.zoom??0]??art.resolution?.[0];
      if(art.resolution && (src.info.width!==w||src.info.height!==w*art.resolution[1]/art.resolution[0]))
        throw Error('页面与 art.json 画幅不符');
      for(const file of ['shots/'+(frame.name??'view')+'.png',...(i===0&&published?['cover.png']:[])]){
        if(!requireShots && file.startsWith('shots/') && !existsSync(path.join(dir,file)))continue;
        const saved=await pixels(path.join(dir,file));
        if(src.info.width!==saved.info.width||src.info.height!==saved.info.height||!src.data.equals(saved.data))
          throw Error(file+' 与当前取景页 0.75 秒的采样不符');
      }
    }
    if(errors.length)throw Error(errors.join('\n'));
  }finally{await browser.close()}
  console.log('✓ '+path.basename(dir)+'  '+frames.length+' 机位  '+(published?assets.length+' 资产':'未生成本地图鉴'));
  return {assets:assets.length,frames:frames.length};
}

const folders=process.argv.slice(2).filter(s=>s!=='--shots');
if(!folders.length)for(const name of await readdir('.'))
  if(existsSync(path.join(name,'package.json')) && (await json(path.join(name,'package.json'))).scripts?.['publish:art']) folders.push(name);
if(!folders.length)throw Error('没有找到带图鉴的场景目录');
let frames=0,assets=0;
for(const folder of folders){
  const result=await check(path.resolve(folder));
  frames+=result.frames;assets+=result.assets;
}
console.log('合计 '+frames+' 机位，'+assets+' 资产');
