// All sprites and the cover come from the same offline WebGL scene.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadPlaywright, grabPair, dataUrlToBuffer } from '../../tools/lib/capture.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const sheet=path.join(root,'assets');
await mkdir(sheet,{recursive:true});
const {chromium}=await loadPlaywright(root);
const browser=await chromium.launch({args:['--use-gl=angle','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1200,height:800}});
  const uri=pathToFileURL(path.join(root,'index.html')).href;
  await page.goto(uri);
  await page.waitForFunction(()=>window.__pixelScene || window.__pixelSceneError);
  const hero=await grabPair(page,'meridian',{time:.75,pass:'final'});
  await writeFile(path.join(root,'cover.png'),dataUrlToBuffer(hero.raw));
  await page.goto(uri+'?specimen=01');
  await page.waitForFunction(()=>window.__pixelScene?.world?.setSpecimen);
  const art=await page.evaluate(async()=>{
    const p=window.__pixelScene,source=document.querySelector('canvas');
    const rows=[];
    p.postMat.uniforms.uOpaqueSky.value=false;
    for(const {id,name,sourceScale} of p.world.specimenNames) {
      p.world.setSpecimen(id);p.freeze(.75);
      const raw=document.createElement('canvas');
      raw.width=source.width;raw.height=source.height;
      const ctx=raw.getContext('2d');ctx.drawImage(source,0,0);
      const px=ctx.getImageData(0,0,raw.width,raw.height).data;
      let x0=256,y0=159,x1=256,y1=159;
      for(let y=0;y<raw.height;y++)for(let x=0;x<raw.width;x++){
        if(px[(y*raw.width+x)*4+3]){ x0=Math.min(x,x0); y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1); }
      }
      x0--;y0--;x1++;y1++;
      const canvas=document.createElement('canvas');
      canvas.width=x1-x0+1;canvas.height=y1-y0+1;
      canvas.getContext('2d').drawImage(raw,-x0,-y0);
      rows.push({id,name,sourceScale,anchor:[256-x0,159-y0],size:[canvas.width,canvas.height],canvas});
    }
    const atlas=document.createElement('canvas');atlas.width=1170;atlas.height=925;
    const g=atlas.getContext('2d');g.imageSmoothingEnabled=false;
    g.fillStyle='#e9dfc9';g.fillRect(0,0,1170,925);
    g.fillStyle='#313c41';g.fillRect(0,0,1170,67);
    g.fillStyle='#f0dfbd';g.font='bold 26px "PingFang SC", sans-serif';g.fillText('坠穹荒陆',26,40);
    g.font='15px "PingFang SC", sans-serif';g.fillText('鸢尾城与沙海 · 资产图鉴',181,39);
    g.fillStyle='#c7bba1';g.textAlign='right';g.font='12px ui-monospace, monospace';g.fillText('MERIDIAN  /  FIELD REGISTER',1143,38);g.textAlign='left';
    rows.forEach(({id,name,canvas},i)=>{
      const x=20+(i%5)*226,y=79+Math.floor(i/5)*160;
      g.fillStyle=(Math.floor(i/5)+i%5)%2?'#e4d7bb':'#e8ddc4';g.fillRect(x,y,226,160);
      g.fillStyle='#837a67';g.font='12px ui-monospace, monospace';g.fillText(id,x+11,y+17);
      const fit=Math.min(205/canvas.width,112/canvas.height);
      const z=fit<1?1/Math.ceil(1/fit):Math.min(3,Math.floor(fit));
      g.drawImage(canvas,Math.round(x+(226-canvas.width*z)/2),Math.round(y+71-canvas.height*z/2),canvas.width*z,canvas.height*z);
      g.fillStyle='#3f4141';g.font='600 14px "PingFang SC", sans-serif';g.fillText(name,x+11,y+148);
      g.strokeStyle='#c8baa2';g.strokeRect(x+.5,y+.5,225,159);
    });
    g.fillStyle='#5d5952';g.font='13px "PingFang SC", sans-serif';g.fillText('原生像素件 · 坐标锚点与尺寸见 assets/manifest.json',26,907);
    const swatches=['#a3a1b0','#d4b0b0','#e8b4a3','#fac28f','#dbab99','#b9959d','#a77e86','#797780','#705f6c'];
    swatches.forEach((c,i)=>{g.fillStyle=c;g.fillRect(923+24*i,893,23,15);});
    return {atlas:atlas.toDataURL(),items:rows.map(({canvas,...entry})=>({...entry,image:canvas.toDataURL()}))};
  });
  const entries=[];
  for(const {image,...entry} of art.items){
    const filename=entry.id+'.png';
    await writeFile(path.join(sheet,filename),dataUrlToBuffer(image));
    entries.push({...entry,file:filename});
  }
  const manifest={projection:'侧向沙海长卷，固定机位的分层投影；X 向右、Y 向下。',unit:'native pixel',sourceScaleDefinition:'单件 PNG 相对源函数坐标的取景倍率；同组四个菱形地块原点和倍率相同。',tileNeighbors:{ids:['09','22','23','24'],vectors:[[22,-13],[28,13],[-22,13],[-28,-13]]},anchorDefinition:'每项 anchor 为原生图左上角到该资产在装配函数中局部原点的像素坐标。放置到场景坐标 (x,y) 时在 (x-anchor[0], y-anchor[1]) 绘制。',assets:entries};
  await writeFile(path.join(sheet,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  await writeFile(path.join(root,'atlas.png'),dataUrlToBuffer(art.atlas));
  console.log('已生成 cover.png、atlas.png 与 '+entries.length+' 个透明 PNG 资产');
}finally{await browser.close();}
