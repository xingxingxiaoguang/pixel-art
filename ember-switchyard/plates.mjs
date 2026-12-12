import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import { openScene,grabPair,dataUrlToBuffer } from '../tools/lib/capture.mjs';
import {G} from './src/config.js';
import { catalog,studySpacing } from './src/scene/world.js';

const root=path.dirname(fileURLToPath(import.meta.url));
const html=path.join(root,'index.html');
const {browser,page,errors}=await openScene(html);
try{
  const cover=await grabPair(page,'court');
  await writeFile(path.join(root,'cover.png'),dataUrlToBuffer(cover.raw));
  await page.goto(pathToFileURL(html).href+'?plate=1');
  await page.waitForFunction(()=>window.__pixelScene || window.__pixelSceneError);
  const {atlas,sprites}=await page.evaluate(({entries,spacing,groundScale})=>{
    const scene=window.__pixelScene;
    const src=document.getElementById('view');
    const paper='#decebb',ink='#33283a',sub='#6f5864',line='#b6a194',red='#ad604c';
    const w=900,h=1382;
    const plate=document.createElement('canvas');plate.width=w;plate.height=h;
    const ctx=plate.getContext('2d');ctx.imageSmoothingEnabled=false;
    ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);
    const type=(value,x,y,size,color,font='monospace',weight='normal')=>{
      ctx.fillStyle=color;ctx.font=weight+' '+size+'px '+font;ctx.fillText(value,x,y);
    };
    const block=(x,y,dw,dh,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,dw,dh)};
    block(0,0,w,110,ink);block(24,20,5,69,'#e5a170');
    type('余烬换流庭',42,54,31,'#f5dbc1','system-ui','bold');
    type('CINDER RELAY  /  ENVIRONMENT KIT',43,81,13,'#d7b8a6');
    type('MATERIAL KEY',603,35,13,'#d7b8a6');
    ['#403444','#705269','#a0868a','#dc885e','#efc18c','#f3d5ae','#a59c7d','#ffab69'].forEach((c,i)=>block(605+i*30,49,27,20,c));
    type('IRON — GLASS — COPPER — CERAMIC',605,88,12,'#d7b8a6');
    const crop=document.createElement('canvas');crop.width=src.width;crop.height=src.height;
    const g=crop.getContext('2d',{willReadFrequently:true});
    const sprites=[];
    const margin=18,cw=216,ch=174,top=121;
    entries.forEach(([id,title,english],i)=>{
      scene.panBy(spacing,0);
      g.clearRect(0,0,crop.width,crop.height);g.drawImage(src,0,0);
      const pixels=g.getImageData(0,0,crop.width,crop.height).data;
      let x0=crop.width,y0=crop.height,x1=-1,y1=-1;
      for(let y=0;y<crop.height;y++)for(let x=0;x<crop.width;x++){
        if(pixels[(y*crop.width+x)*4+3]>0){
          x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
        }
      }
      if(x1<x0)throw Error('资产未绘出 '+id);
      const x=margin+(i%4)*cw, y=top+Math.floor(i/4)*ch;
      const sw=x1-x0+1,sh=y1-y0+1;
      const shot=document.createElement('canvas');shot.width=sw;shot.height=sh;
      shot.getContext('2d').drawImage(crop,x0,y0,sw,sh,0,0,sw,sh);
      const s=(i+1)*spacing;
      const anchor=scene.scene.position.clone().set(s/2*groundScale,0,-s/2*groundScale).project(scene.camera);
      sprites.push({
        id,title,file:id+'-'+english.toLowerCase().replaceAll(' ','-')+'.png',
        size:[sw,sh],
        origin:[Math.round((anchor.x+1)*src.width/2)-x0,Math.round((1-anchor.y)*src.height/2)-y0],
        png:shot.toDataURL('image/png')
      });
      const scale=Math.max(1,Math.min(4,Math.floor((cw-36)/sw),Math.floor((ch-64)/sh)));
      const dw=sw*scale,dh=sh*scale;
      const dx=x+Math.floor((cw-dw)/2),dy=y+24+Math.floor((ch-65-dh)/2);
      block(x,y,cw-1,1,line);
      if(i%4)block(x,y,1,ch-1,line);
      type(id,x+10,y+21,16,red,'monospace','bold');
      type(scale+'×',x+cw-31,y+20,11,sub);
      ctx.drawImage(crop,x0,y0,sw,sh,dx,dy,dw,dh);
      type(title,x+12,y+ch-24,17,ink,'system-ui','bold');
      type(english,x+12,y+ch-8,11,sub);
    });
    block(18,top+ch*7,864,1,line);
    type('地块 16 格  /  巡检工 14 像素高  /  卡片倍率见右上角',30,1365,14,sub,'system-ui');
    type('VOLCANIC GRID   /   28 ASSETS',663,1365,12,red);
    return {atlas:plate.toDataURL('image/png'),sprites};
  },{entries:catalog.map(row=>row.slice(0,3)),spacing:studySpacing,groundScale:G});
  await writeFile(path.join(root,'atlas.png'),dataUrlToBuffer(atlas));
  const assets=path.join(root,'assets');
  await mkdir(assets,{recursive:true});
  for(const sprite of sprites){
    await writeFile(path.join(assets,sprite.file),dataUrlToBuffer(sprite.png));
    delete sprite.png;
  }
  await writeFile(path.join(assets,'manifest.json'),JSON.stringify({projection:'2:1',originUnits:'pixels from top left',sprites},null,2)+'\n');
  if(errors.length)throw Error(errors.join('\n'));
  console.log('cover.png · atlas.png（28 项实物）');
}finally{await browser.close()}
