// Rasterise the same Kit functions used by the scene and compose a field catalogue at integer scale.
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { captureSprite } from '../tools/lib/sprites.mjs';
import { openScene, grabPair, dataUrlToBuffer } from '../tools/lib/capture.mjs';

const root=dirname(fileURLToPath(import.meta.url));
const html=join(root,'index.html');
const specimens=[
  ['A01','子午镜塔','Meridian receiver',2],['A02','跟踪镜架','Tracking heliostat',3],['A03','快门收报室','Shutter exchange',2],['A04','搁浅的钢骨','Stranded hull',3],
  ['A05','北光校镜棚','Northlight workshop',2],['A06','架空住舱','Crew bunkhouse',3],['P05','换镜门吊','Panel hoist',3],['P06','蓄能电池组','Reserve bank',3],
  ['T01','收缩盐壳','Salt-pan module',3],['T02','蒸发盐台','Evaporite ledge',3],['T03','单跨检修桥','Maintenance bridge',2],['V01','沙拂子草','Brine tussock',4],
  ['P01','干洗工具车','Mirror trolley',4],['P02','信风标','Wind standard',3],['P03','闸控箱','Shutter controller',4],['P04','巡镜员','Field operator',5],
  ['A07','沉降故障镜','Subsided heliostat',3],['T04','盐井坍陷带','Gallery subsidence',1],['P07','临时旁路桁架','Bypass A-frame',3],['P08','准直校验台','Field collimator',4]
];
const {browser,page,errors}=await openScene(html);
try {
  const {raw}=await grabPair(page,'meridian');
  await writeFile(join(root,'cover.png'),dataUrlToBuffer(raw));
  const assetDir=join(root,'assets');
  await mkdir(assetDir,{recursive:true});
  const sprites=[], assets=[];
  for(const [id,label,en,scale] of specimens){
    await page.goto(pathToFileURL(html).href+'?asset='+id);
    await page.waitForFunction(()=>window.__pixelScene||window.__pixelSceneError);
    const {png:image,width,height,anchor}=await captureSprite(page,{padding:0});
    const file=id+'.png';
    await writeFile(join(assetDir,file),dataUrlToBuffer(image));
    assets.push({id,name:label,file,width,height,anchor});
    sprites.push({id,label,en,scale,image});
  }
  const manifest={
    format:'PNG RGBA8, native resolution',
    coordinates:'Pixel-edge coordinates from the top-left; +x right and +y down.',
    anchorDefinition:'Projection of the Kit placement origin (0,0,0) in the cropped sprite. Draw at screenGroundPosition minus anchor.',
    assets
  };
  await writeFile(join(assetDir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  const plate=await page.evaluate(async items=>{
    const c=document.createElement('canvas'),g=c.getContext('2d');
    c.width=864;c.height=1090;
    const paper='#f1eddb',navy='#283749',red='#b63727',faint='#b9b4a4';
    g.fillStyle=paper;g.fillRect(0,0,c.width,c.height);
    g.fillStyle=red;g.fillRect(20,18,8,29);
    g.fillStyle=navy;g.font='bold 24px system-ui, sans-serif';g.fillText('白昼盐镜站  /  资产图鉴',40,41);
    g.font='bold 12px monospace';g.textAlign='right';g.fillText('HELIOGRAPH 03   /   FIELD INVENTORY',844,39);g.textAlign='left';
    g.fillStyle=navy;g.fillRect(20,57,824,2);
    const ys=[65,370,530,671,813], heights=[305,160,141,142,144];
    const col=206;
    for(const [i,item] of items.entries()){
      const r=Math.floor(i/4),cc=i%4,x=20+cc*col,y=ys[r],h=heights[r];
      g.fillStyle=faint;if(cc)g.fillRect(x,y+9,1,h-20);
      const img=new Image(); img.src=item.image;await img.decode();
      const sw=img.width*item.scale,sh=img.height*item.scale;
      const midY=y+(h-45)/2+2;
      g.imageSmoothingEnabled=false;g.drawImage(img,Math.round(x+(col-sw)/2),Math.round(midY-sh/2),sw,sh);
      g.fillStyle=red;g.font='bold 14px monospace';g.fillText(item.id,x+10,y+h-27);
      g.fillStyle=navy;g.font='bold 15px system-ui, sans-serif';g.fillText(item.label,x+48,y+h-27);
      g.font='12px monospace';g.fillText(item.en,x+10,y+h-9);
      g.textAlign='right';g.fillText(item.scale+'×',x+col-10,y+h-9);g.textAlign='left';
      if(cc===0){g.fillStyle=faint;g.fillRect(20,y+h-1,824,1);}
    }
    g.translate(0,52);
    g.fillStyle=navy;g.font='bold 12px monospace';g.fillText('FIELD COLOURS',30,935);
    g.font='12px monospace';g.fillText('AGED SURFACES',30,993);
    const colours=[['#FBF7DF','盐壳'],['#DED4BD','干泥'],['#C4D1C3','卤水'],['#ADC1BE','镀银'],['#28394F','蓝钢'],['#E65332','警戒漆'],['#96946D','草丛'],
      ['#BF9179','裸底漆'],['#AD674D','锈片'],['#393E50','背架'],['#91E3DC','校准镜'],['#9E9091','湿泥'],['#C8B9A8','水退地']];
    for(let i=0;i<colours.length;i++){
      const [c,l]=colours[i],x=155+i%7*98,y=919+Math.floor(i/7)*58;
      g.fillStyle=c;g.fillRect(x,y,24,18);g.strokeStyle=faint;g.strokeRect(x+.5,y+.5,23,17);
      g.fillStyle=navy;g.font='13px system-ui, sans-serif';g.fillText(l,x+30,y+15);
      g.font='11px monospace';g.fillText(c,x,y+35);
    }
    g.fillStyle=faint;g.fillRect(20,1025,824,1);
    return c.toDataURL();
  },sprites);
  await writeFile(join(root,'atlas.png'),dataUrlToBuffer(plate));
  if(errors.length) throw new Error(errors.join('\n'));
  console.log('cover.png + atlas.png + assets/manifest.json — rendered 20 native transparent sprites.');
} finally { await browser.close(); }
