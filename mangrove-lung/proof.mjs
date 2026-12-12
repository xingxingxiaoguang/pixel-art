// Render the actual scene models into native-pixel PNGs, then typeset the specimen plate.
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { openScene, grabPair, dataUrlToBuffer } from '../tools/lib/capture.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url)), html=path.join(dir,'index.html');
const zh=['陶鳃净水室','双囊压差台','饮水亭','浮桩民居','根栅取水口','双仓滤床','转角栈桥','验潮标杆','盐泥阶地','潮水地块','红树','盐沼草簇','配给渡舟','陶瓮与编篓','呼吸风帽','守水人','旧轨断梁','浮板基座','补网架','潮泥接岸块','高水位双层宅','拱篷长屋','运瓮手车','应急渡台','沉没压力壳','陶膜抽匣','反冲三阀组','折断的进水管廊'];
const {browser,page,errors}=await openScene(html);
try {
  const main=await grabPair(page,'estuary');
  await writeFile(path.join(dir,'cover.png'),dataUrlToBuffer(main.raw));
  for(const view of ['lung','quay','refuge','wreck']){
    const image=await grabPair(page,view);
    await writeFile(path.join(dir,view+'.png'),dataUrlToBuffer(image.raw));
    if(view==='lung')await writeFile(path.join(dir,'lung@2x.png'),dataUrlToBuffer(image.preview));
  }
  await page.goto(pathToFileURL(html).href+'?specimens');
  await page.waitForFunction('window.__pixelScene || window.__pixelSceneError');
  const result=await page.evaluate(async({zh})=>{
    const p=window.__pixelScene, src=p.renderer.domElement;
    const canvas=document.createElement('canvas');
    const margin=19,gap=7,cols=4,cellW=209,cellH=136;
    const firstRowExtra=34,rows=Math.ceil(p.world.specimens.length/cols), W=896, H=150+rows*(cellH+gap)+firstRowExtra;
    canvas.width=W;canvas.height=H;
    const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
    c.fillStyle='#ebe7d3';c.fillRect(0,0,W,H);
    c.fillStyle='#214c43';c.fillRect(0,0,W,70);
    c.fillStyle='#f6e7b5';c.font='bold 25px system-ui,sans-serif';c.fillText('潮肺浮圩',22,39);
    c.font='bold 12px monospace';c.fillStyle='#b9d0ac';c.fillText('T I D A L   L U N G',23,56);
    c.textAlign='right';c.fillStyle='#f1d397';c.font='bold 18px system-ui,sans-serif';c.fillText('潮间带资产图鉴',W-22,35);
    c.font='11px monospace';c.fillStyle='#b9d0ac';c.fillText('ESTUARY FIELD OFFICE   /   '+p.world.specimens.length+' SPECIMENS',W-22,54);
    c.textAlign='left';
    const raw=document.createElement('canvas');
    raw.width=src.width;raw.height=src.height;
    const read=raw.getContext('2d',{willReadFrequently:true});
    const origin=p.camera.position.clone().set(0,0,0).project(p.camera);
    const anchorX=Math.round((1+origin.x)*raw.width/2);
    const anchorY=Math.round((1-origin.y)*raw.height/2);
    const sprites=[];
    for(let i=0;i<p.world.specimens.length;i++){
      p.world.selectSpecimen(i);p.freeze(.75);
      read.clearRect(0,0,raw.width,raw.height);read.drawImage(src,0,0);
      const bytes=read.getImageData(0,0,raw.width,raw.height).data;
      let l=raw.width,r=-1,t=raw.height,b=-1;
      for(let y=0;y<raw.height;y++)for(let x=0;x<raw.width;x++){
        if(bytes[(y*raw.width+x)*4+3]<2)continue;
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
      }
      if(r<l)throw new Error('Empty specimen '+i);
      const w=r-l+1,h=b-t+1;
      // Crop in original pixels, retaining both the world origin and a one-pixel transparent gutter.
      const sx=Math.min(l,anchorX)-1, sy=Math.min(t,anchorY)-1;
      const sw=Math.max(r,anchorX)-sx+2, sh=Math.max(b,anchorY)-sy+2;
      const sprite=document.createElement('canvas');
      sprite.width=sw;sprite.height=sh;
      const pixels=sprite.getContext('2d',{willReadFrequently:true});
      pixels.drawImage(raw,sx,sy,sw,sh,0,0,sw,sh);
      const inset=pixels.getImageData(0,0,sw,sh).data;
      let painted=0,clear=0;
      const pivot={x:anchorX-sx,y:anchorY-sy};
      for(let v=0;v<sh;v++)for(let u=0;u<sw;u++){
        const alpha=inset[(v*sw+u)*4+3];
        if(alpha>0)painted++;else clear++;
        const reproX=anchorX-pivot.x+u, reproY=anchorY-pivot.y+v;
        if(alpha!==bytes[(reproY*raw.width+reproX)*4+3])throw new Error('Anchor reprojection mismatch '+i);
        if((!u||!v||u===sw-1||v===sh-1)&&alpha!==0)throw new Error('Opaque sprite border '+i);
      }
      if(!painted||!clear||sx>anchorX||sy>anchorY||pivot.x>=sw||pivot.y>=sh)throw new Error('Invalid alpha or anchor '+i);
      const {id,name}=p.world.specimens[i];
      const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
      sprites.push({id,name:zh[i],english:name,file:id+'-'+slug+'.png',width:sw,height:sh,anchor:pivot,png:sprite.toDataURL('image/png')});
      const row=Math.floor(i/cols),extra=row===0?firstRowExtra:0;
      const x=margin+(cellW+gap)*(i%cols),y=81+(cellH+gap)*row+(row>0?firstRowExtra:0);
      c.fillStyle='#f8f3df';c.fillRect(x,y,cellW,cellH+extra);
      c.strokeStyle='#c7c8ac';c.strokeRect(x+.5,y+.5,cellW-1,cellH+extra-1);
      c.fillStyle='#406b59';c.fillRect(x+1,y+1,29,18);
      c.fillStyle='#fff3cd';c.font='bold 11px monospace';c.fillText(p.world.specimens[i].id,x+8,y+14);
      const scale=Math.max(1,Math.min(5,Math.floor(Math.min((cellW-12)/w,(91+extra)/h))));
      const dx=x+Math.round((cellW-w*scale)/2),dy=y+11+Math.round((88+extra-h*scale)/2);
      c.drawImage(raw,l,t,w,h,dx,dy,w*scale,h*scale);
      c.fillStyle='#344f40';c.font='bold 13px system-ui,sans-serif';c.fillText(zh[i],x+8,y+111+extra);
      c.fillStyle='#647865';c.font='11px monospace';c.fillText(p.world.specimens[i].name.toUpperCase(),x+8,y+126+extra);
      c.fillStyle='#77836d';c.textAlign='right';c.fillText('×'+scale,x+cellW-8,y+126+extra);c.textAlign='left';
    }
    const swatches=[['tide','潮水'],['silt','盐泥'],['rust','断壳'],['iron','湿铁'],['patina','铜绿'],['enamel','膜匣'],['tideline','盐痕'],['pureWater','清液']];
    for(const [i,[key,label]] of swatches.entries()) {
      const x=20+i*107;
      for(let j=0;j<3;j++) {
        c.fillStyle=p.world.palette.rampHex(key,j);c.fillRect(x+j*9,H-52,9,14);
      }
      c.font='11px system-ui,sans-serif';c.fillStyle='#344f40';c.fillText(label,x+31,H-40);
    }
    c.fillStyle='#526e5c';c.font='11px system-ui,sans-serif';
    c.fillText('模型采自场景工程   /   各卡右下角为原生像素放大倍率',20,H-11);
    return {plate:canvas.toDataURL(),sprites};
  },{zh});
  await writeFile(path.join(dir,'atlas.png'),dataUrlToBuffer(result.plate));
  const assetDir=path.join(dir,'assets');
  await mkdir(assetDir,{recursive:true});
  const entries=[];
  for(const {png,...info} of result.sprites){
    await writeFile(path.join(assetDir,info.file),dataUrlToBuffer(png));
    entries.push(info);
  }
  const manifest={
    scene:'潮肺浮圩',version:2,
    projection:'2:1 orthographic',
    axisInPixels:{positiveX:[1,0.5],positiveY:[0,-1],positiveZ:[-1,0.5]},
    anchorDefinition:'Each anchor is the projection of local Kit [0,0,0] at water or mounting level, in native pixels measured right/down from the sprite top-left. Place the top-left at destination minus anchor. All sprites have a one-pixel transparent gutter.',
    assets:entries
  };
  await writeFile(path.join(assetDir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  if(errors.length)throw new Error(errors.join('\n'));
  console.log('Verified 5 camera views and 28 transparent assets, anchor reprojection, and gutters.');
} finally { await browser.close(); }
