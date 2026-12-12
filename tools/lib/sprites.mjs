// 资产只在构建出的取景页中加载。Node 读回描述和像素，无须导入任何模型或图片。
import { pathToFileURL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { dataUrlToBuffer } from './capture.mjs';

export function normalizeAssets(manifest) {
  const rows=manifest.assets??manifest.sprites;
  if (!Array.isArray(rows)) throw Error('资产清单缺少 assets 或 sprites');
  const ids = new Set(), files = new Set();
  return rows.map(row=>{
    const {id,file}=row;
    const [width,height]=row.size??[row.width,row.height];
    const a=row.anchor??row.origin;
    const anchor=Array.isArray(a)?a:[a?.x,a?.y];
    if (!id || typeof id!=='string' || ids.has(id)) throw Error('缺失或重复的资产编号 '+id);
    if (!file || !/^[^/\\]+\.png$/i.test(file) || files.has(file)) throw Error(id+' 文件名非法或重复');
    if (![width,height].every(n=>Number.isSafeInteger(n)&&n>0) ||
        anchor.length!==2 || !anchor.every(Number.isFinite)) throw Error(id+' 尺寸或锚点无效');
    ids.add(id); files.add(file);
    return {...row,name:row.name??row.title??id,width,height,anchor};
  });
}

// 从同一帧透明裁切，保留真实 alpha。锚点允许落在边界外，例如悬挂件和成套地块。
export async function captureSprite(page,{time=.75,padding=1,at=[0,0,0],opaque=false,allowClip=false}={}) {
  if (!Number.isSafeInteger(padding)||padding<0) throw Error('无效的透明留边');
  return page.evaluate(({time,padding,at,opaque,allowClip})=>{
    const p=window.__pixelScene, source=p.renderer.domElement;
    const sky=p.postMat.uniforms.uOpaqueSky, wasOpaque=sky.value;
    const tile=document.createElement('canvas');
    const W=tile.width=source.width, H=tile.height=source.height;
    const ctx=tile.getContext('2d',{willReadFrequently:true});
    const pixels=()=>{
      ctx.clearRect(0,0,W,H);ctx.drawImage(source,0,0);
      return ctx.getImageData(0,0,W,H).data;
    };
    try {
      p.freeze(time);
      const original=opaque?pixels():null;
      sky.value=false;
      p.render();
      const data=pixels();
      let l=W,t=H,r=-1,b=-1;
      for(let y=0;y<H;y++)for(let x=0;x<W;x++){
        const i=(y*W+x)*4;
        if(!data[i+3])continue;
        if(opaque && (data[i+3]!==255 || [0,1,2].some(j=>data[i+j]!==original[i+j])))
          throw Error('透明取样改变了不透明材质');
        l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);
      }
      if(r<l)throw Error('资产没有可见像素');
      if(!allowClip&&(l===0||t===0||r===W-1||b===H-1))throw Error('资产触及取景边界，检查画幅或显式设置 allowClip');
      l-=padding;t-=padding;
      const crop=document.createElement('canvas');
      const width=crop.width=r+padding-l+1, height=crop.height=b+padding-t+1;
      crop.getContext('2d').drawImage(tile,-l,-t);
      const [x,y]=p.framing.project(at);
      return {png:crop.toDataURL(),width,height,anchor:[x-l,y-t]};
    } finally {
      sky.value=wasOpaque;
      p.render();
    }
  },{time,padding,at,opaque,allowClip});
}

export async function sampleCatalog(page,html) {
  const catalog=await page.evaluate(()=>window.__pixelScene.world.assets);
  if (!Array.isArray(catalog)||!catalog.length) throw Error('请在 world.assets 登记资产，并接入 ?asset=编号 的独立取景');
  const images=[];
  for (const {id,name,at,padding,allowClip,time,en} of catalog) {
    if (typeof id!=='string'||!/^[\p{L}\p{N}_-]+$/u.test(id)) throw Error('资产 ID 须可用作文件名');
    const url=pathToFileURL(html);
    url.searchParams.set('asset',id);
    await page.goto(url.href);
    await page.waitForFunction(()=>window.__pixelScene||window.__pixelSceneError);
    const selected=await page.evaluate(()=>window.__pixelScene?.world.assetId??window.__pixelSceneError);
    if(selected!==id)throw Error(id+' 独立取景失败 '+(selected??'缺少 world.assetId'));
    try {
      const image=await captureSprite(page,{at,padding,time,allowClip});
      images.push({id,name,en,file:id+'.png',...image});
    } catch(error) { throw Error(id+' 取样失败 '+error.message); }
  }
  normalizeAssets({assets:images});
  return images;
}
export async function saveSprites(dir,images,scene) {
  const manifest={
    format:'pixel-sprites/1',scene, projection:'2:1 orthographic',
    anchorDefinition:'原生像素，左上像素边缘为原点，向右、下为正。绘制左上角等于目标落点减去 anchor。',
    assets:normalizeAssets({assets:images}).map(({png,...entry})=>entry)
  };
  await mkdir(dir,{recursive:true});
  for(const {file,png} of images)await writeFile(path.join(dir,file),dataUrlToBuffer(png));
  await writeFile(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
}
