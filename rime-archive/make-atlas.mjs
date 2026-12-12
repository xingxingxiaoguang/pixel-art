// Capture the same registered geometry used by the field scene, in native pixels.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { captureSprite } from '../tools/lib/sprites.mjs';
import { openScene, grabPair, dataUrlToBuffer } from '../tools/lib/capture.mjs';

const root=path.dirname(fileURLToPath(import.meta.url));
const file=path.join(root,'index.html');
const catalog=[
  ['ark','A01','破壳模拟计算厅','BREACHED COMPUTE HALL',2],
  ['vault','A02','半埋冷库','SUBGLACIAL VAULT'],
  ['habitat','A03','值守暖舱','WATCH HUT'],
  ['receiver','A04','抛物面收报器','RELAY DISH'],
  ['corer','A05','取芯三脚架','ICE-CORE DRILL'],
  ['exchange','A06','换卷门吊','CASSETTE EXCHANGER'],
  ['crawler','A07','雪地履带车','TRACKED TENDER'],
  ['oldrail','A08','卷折旧轨','SHEARED RAIL'],
  ['salvage','A09','散带轮架','UNSPOOLED BOGIE'],
  ['bridge','A10','栈桥标准跨','BRIDGE BAY'],
  ['sled','A11','磁盒牵引橇','CARGO SLED'],
  ['cassette','A12','封存磁盒','SEALED CASSETTE'],
  ['marker','A13','雪深标旗','ROUTE PENNANT'],
  ['surveyor','A14','换卷员','FIELD OPERATOR'],
  ['grate','A15','格栅路板','APPROACH GRATE'],
  ['ice','A16','层状冰块','BANDED FLOE'],
  ['ridge','A17','挤压冰脊','PRESSURE RIDGE'],
  ['snow','A18','风积雪板','WINDBOARD TILE'],
  ['lichen','A19','地衣与露岩','LICHEN OUTCROP'],
  ['rack','A20','带电数据机柜','ANALOG LOGIC RACK'],
  ['frozen','A21','冻结缺口盘','FROZEN SUPPLY REEL'],
  ['junction','A22','应急接线箱','BYPASS JUNCTION'],
  ['splitvault','A23','冰裂冷库','SHEARED COLD VAULT'],
  ['deadarray','A24','折叠旧反射阵','FAILED RELAY ARRAY'],
  ['brokenbridge','A25','失稳桥跨','BRACED BRIDGE BAY'],
  ['drift','A26','背风堆雪','LEE DRIFT'],
  ['sleeve','A27','撕裂保温套','SPLIT CABLE SLEEVE'],
  ['wreck','A28','坍塌旧线桁架','DROPPED RAIL SPAN']
];
const {page,browser,errors}=await openScene(file);
try {
  const {raw:cover}=await grabPair(page,'field');
  await writeFile(path.join(root,'cover.png'),dataUrlToBuffer(cover));
  const plates=[];
  const assetDir=path.join(root,'assets');
  await mkdir(assetDir,{recursive:true});
  const manifest={
    scene:'rime-archive',
    anchorDefinition:'Kit 模型原点 (0,0,0) 投影在裁切 PNG 中的位置。坐标从 PNG 左上边界起算，向右、向下为正，单位为原生像素。绘制左上角 = 地面落点屏幕坐标 − anchor。每边保留 1 像素透明边距。',
    assets:[]
  };
  for(const [key,...entry] of catalog) {
    const url=pathToFileURL(file);url.searchParams.set('specimen',key);
    await page.goto(url.href);
    await page.waitForFunction(()=>window.__pixelScene||window.__pixelSceneError);
    const raw=await captureSprite(page,{opaque:true});
    const [x,y]=raw.anchor;
    raw.anchor={x,y}; // 兼容本作原有的对象格式
    const [id,name]=entry, filename=id+'-'+key+'.png';
    await writeFile(path.join(assetDir,filename),dataUrlToBuffer(raw.png));
    manifest.assets.push({id,key,name,file:filename,width:raw.width,height:raw.height,anchor:raw.anchor});
    plates.push({entry,raw});
  }
  const png=await page.evaluate(async plates=>{
    const canvas=document.createElement('canvas'),width=1088,pad=30,gap=8;
    const rows=[298,162,147,147,147,147,183];
    canvas.width=width;canvas.height=1453;
    const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
    const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
    const label=(text,x,y,font,color)=>{ctx.font=font;ctx.fillStyle=color;ctx.fillText(text,x,y);};
    const ink='#233d4d',mute='#577380',orange='#ee995f',field='#d4e4e2';
    rect(0,0,width,canvas.height,'#eff2e9');
    rect(0,0,width,83,ink); rect(pad,18,4,46,orange);
    label('霜线磁带库',pad+17,46,'bold 29px system-ui','#f4edda');
    label('POLAR MEMORY FIELD STATION',pad+18,65,'12px monospace','#bccecf');
    ctx.textAlign='right';
    label('资产图鉴  /  FIELD INVENTORY',width-pad,43,'bold 18px system-ui','#e9efe7');
    label('PLATE 07  ·  '+plates.length+' SPECIMENS',width-pad,63,'12px monospace','#bacfcf');
    ctx.textAlign='left';
    let col=0,row=0,y=99;
    for(const {entry:[id,cn,en,span=1],raw} of plates) {
      const columns=row===rows.length-1?5:4;
      const cw=(width-pad*2-gap*(columns-1))/columns;
      const x=pad+col*(cw+gap),w=cw*span+gap*(span-1),h=rows[row];
      rect(x,y,w,h,'#b7cbca');rect(x+1,y+1,w-2,h-2,field);
      const img=new Image();img.src=raw.png;await img.decode();
      const mag=Math.max(1,Math.min(5,Math.floor((w-18)/img.width),Math.floor((h-48)/img.height)));
      const displayW=img.width*mag,displayH=img.height*mag;
      const ix=Math.round(x+(w-displayW)/2),iy=Math.round(y+7+(h-52-displayH)/2);
      ctx.drawImage(img,ix,iy,displayW,displayH);
      rect(x+1,y+h-39,w-2,38,'#e7ece3');
      rect(x+8,y+h-30,34,20,ink);
      label(id,x+13,y+h-15,'bold 13px monospace','#e8ede7');
      label(cn,x+51,y+h-22,'bold 14px system-ui',ink);
      label(en,x+51,y+h-9,'10px monospace',mute);
      ctx.textAlign='right';label('×'+mag,x+w-9,y+16,'11px monospace',mute);ctx.textAlign='left';
      col+=span;
      if(col===columns){y+=h+gap;row++;col=0;}
    }
    rect(pad,y+4,width-pad*2,1,'#a7bdbe');
    label('表面色样',pad,y+31,'bold 15px system-ui',ink);
    label('MATERIAL KEYS',pad,y+47,'11px monospace',mute);
    const samples=[['e9f0e9','风雪'],['a6d6dc','冰晶'],['496b88','深冰'],['263e50','轨钢'],['e8814e','保温漆'],['95725f','旧锈面'],['8e8c73','地衣']];
    samples.forEach(([hex,cn],i)=>{
      const x=198+i*121;rect(x,y+16,28,25,'#96acad');rect(x+1,y+17,26,23,'#'+hex);
      label(cn,x+36,y+33,'13px system-ui',ink);
    });
    return canvas.toDataURL('image/png');
  },plates);
  await writeFile(path.join(root,'atlas.png'),dataUrlToBuffer(png));
  await writeFile(path.join(assetDir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  if(errors.length) throw new Error(errors.join('\n'));
  console.log('atlas.png · '+plates.length+' 个现场资产');
} finally {await browser.close();}
