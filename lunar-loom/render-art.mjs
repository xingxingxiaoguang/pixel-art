// Capture both the environment and isolated specimens from the identical scene modules.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { openScene, grabPair, dataUrlToBuffer } from '../tools/lib/capture.mjs';
import { sampleCatalog,saveSprites } from '../tools/lib/sprites.mjs';
import { rampHex } from './src/theme/palette.js';

const root=fileURLToPath(new URL('.',import.meta.url)), html=path.join(root,'index.html');
const {page,browser,errors}=await openScene(html);
try {
  const cover=await grabPair(page,'survey');
  const images=await sampleCatalog(page,html);
  const inks=['mare','basalt','panel','ivory','copper','coil','orange','cyan','leaf'].map(n=>rampHex(n,0));
  const sheet=await page.evaluate(async({images,inks})=>{
    const c=document.createElement('canvas'), margin=20,col=Math.max(210,...images.map(i=>i.width+16)),row=Math.max(194,...images.map(i=>i.height+50)),header=62,ink='#252731';
    c.width=margin*2+4*col; c.height=header+Math.ceil(images.length/4)*row+37;
    const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
    ctx.fillStyle=ink;ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle='#e9ad79';ctx.font='bold 22px "PingFang SC",sans-serif';ctx.fillText('月背织轨场',margin,34);
    ctx.fillStyle='#c5c3bd';ctx.font='14px "PingFang SC",sans-serif';ctx.fillText('场景资产图谱',margin+128,33);
    ctx.fillStyle='#9ecabf';ctx.font='12px monospace';ctx.textAlign='right';ctx.fillText('FAR SIDE LOOM  /  RAIL 07',c.width-margin,33);ctx.textAlign='left';
    for(let i=0;i<images.length;i++){
      const {id,en,name,png:src,width:w,height:h}=images[i],x=margin+i%4*col,y=header+Math.floor(i/4)*row;
      ctx.fillStyle='#555864';ctx.fillRect(x,y,col-9,1);
      ctx.fillStyle='#e9ad79';ctx.font='bold 12px monospace';ctx.fillText(id,x,y+17);
      ctx.fillStyle='#f0e5d1';ctx.font='bold 14px "PingFang SC",sans-serif';ctx.fillText(name,x+33,y+17);
      const scale=Math.max(1,Math.min(4,Math.floor((col-12)/w),Math.floor((row-44)/h)));
      const img=new Image();img.src=src;await img.decode();
      ctx.drawImage(img,Math.round(x+(col-9-w*scale)/2),Math.round(y+23+(row-46-h*scale)/2),w*scale,h*scale);
      ctx.fillStyle='#bbb8af';ctx.font='10px monospace';ctx.fillText(en.toUpperCase(),x,y+row-8);
      ctx.textAlign='right';ctx.fillText(scale+'×',x+col-10,y+row-8);ctx.textAlign='left';
    }
    ctx.fillStyle='#555864';ctx.fillRect(margin,c.height-32,c.width-margin*2,1);
    inks.forEach((hex,i)=>{ctx.fillStyle=hex;ctx.fillRect(margin+i*19,c.height-21,15,7)});
    ctx.fillStyle='#c3beb5';ctx.font='11px "PingFang SC",sans-serif';ctx.textAlign='right';
    ctx.fillText('原生像素取样 · 图中倍数为各资产展示倍率',c.width-margin,c.height-13);
    return c.toDataURL();
  },{images,inks});
  if(errors.length) throw Error(errors.join('\n'));
  await saveSprites(path.join(root,'assets'),images,'月背织轨场');
  await writeFile(path.join(root,'cover.png'),dataUrlToBuffer(cover.raw));
  await writeFile(path.join(root,'atlas.png'),dataUrlToBuffer(sheet));
  console.log('cover.png + atlas.png · '+images.length+' source meshes');
} finally { await browser.close(); }
