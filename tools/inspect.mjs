#!/usr/bin/env node
// 一个命令，一次取景。报告、局部 PNG 和取景台均由同一份源码生成。
import path from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {dataUrlToBuffer} from './lib/capture.mjs';
import {inspectSource} from './lib/scene-build.mjs';
import {withSourcePage} from './lib/inspect-source.mjs';
import {measureParts} from './lib/inspect-capture.mjs';
import {inspectViews} from './lib/inspect-views.mjs';
import {prepareView,details,briefView,describe} from './lib/inspect-report.mjs';

const help = `node tools/inspect.mjs 作品目录 [参数]    或在作品内 npm run inspect -- [参数]
  --brief             打印画面目的、观察结果与原图路径
  --json              标准输出只写精简 JSON，npm 调用时加 -s
  --frame 名称        仅看一个机位，默认遍历全部。点选、区域和取高默认首机位
  --object ID或全名   跨机位跟踪同一件物体，附裁图、剪影、遮挡、接触、源码
  --nearby 像素       列出与选中物件的投影框间距不超过此值的分件
  --region 左,上,宽,高  读取画面区域，统计覆盖并整数放大
  --pick 列,行        点选原图像素，读回分件及三维交点
  --project x,y,z     把 Kit 坐标投影到屏幕，负数参数用 --project=-1,2,3
  --surface x,z       自上而下查 Kit 地面坐标处的实体上表面
  --time 秒           取样时间，默认 0.75
  --compare 秒        加拍第二时刻与变化图
  --images-only       跳过分件与逐件重画
  --out 目录          默认写 shots/inspect。brief.json 是摘要，report.json 是完整观测
取景从源码即时编译，不改交付页。触边和遮挡仅供判断，交付另跑 build。`;
const fields = ['frame','time','compare','out','region','pick','object','nearby','project','surface'];
const flags = ['brief','json','images-only','help'];
const {values:opts,positionals}=parseArgs({allowPositionals:true,options:Object.fromEntries([
  ...fields.map(k=>[k,{type:'string'}]),...flags.map(k=>[k,{type:'boolean'}])
])});
if(opts.help){console.log(help);process.exit(0)}
if(positionals.length>1)throw Error('只接收一个工程目录');
if (['frame','object','out'].some(key=>opts[key]?.trim()==='')) throw Error('机位、对象或输出目录不能为空');
const dir=path.resolve(positionals[0]??'.'), out=path.resolve(opts.out??path.join(dir,'shots','inspect'));
function tuple(key,n,integer=false) {
  if(opts[key]===undefined)return;
  const raw=opts[key].split(','), numbers=raw.map(Number);
  if(raw.length!==n || raw.some(x=>!x.trim()) || !numbers.every(integer?Number.isSafeInteger:Number.isFinite))
    throw Error('--'+key+' 需要 '+n+' 个以逗号分隔的'+(integer?'整数':'数值'));
  return numbers;
}
const region=tuple('region',4,true),pick=tuple('pick',2,true),surface=tuple('surface',2),project=tuple('project',3);
const nearby=tuple('nearby',1)?.[0], object=opts.object;
const time=tuple('time',1)?.[0]??.75, compare=tuple('compare',1)?.[0];
if(time<0||compare<0||nearby<0)throw Error('时间与邻域半径均须非负');
if([pick,object,region].filter(Boolean).length>1)throw Error('一次选择一种焦点，使用 --object、--pick 或 --region');
if(nearby!==undefined&&!pick&&!object)throw Error('--nearby 需要 --pick 或 --object');
if(opts['images-only']&&(pick||object||surface||region))throw Error('分件查询不能与 --images-only 同用');
const source=await inspectSource(dir);
const {art}=source;
const {tones=[85,170],edge=26,cell=12,attention=.25}=art.inspect??{};
if (!Number.isInteger(cell)||cell<1||!Number.isFinite(edge)||edge<0||
    !Array.isArray(tones)||tones.length!==2||!tones.every(Number.isFinite)||tones[0]>=tones[1]||
    !Number.isFinite(attention)||attention<0||attention>1) throw Error('请检查 art.inspect 参数');
const frames=art.frames?.length?art.frames:[{name:null,target:art.camera?.target??[0,0]}];
const localQuery=pick || region || (surface&&!object);
const selected=opts.frame ? frames.filter(f=>(f.name??'view')===opts.frame)
  : localQuery ? frames.slice(0,1) : frames;
if(!selected.length)throw Error('未知机位 '+opts.frame+'。可用 '+frames.map(f=>f.name??'view').join(', '));
const settings={time,compare,tones,edge,cell,attention,nearby,imagesOnly:Boolean(opts['images-only'])};
const build={sample:'source',file:source.file,status:source.status};
const data={title:art.title??path.basename(dir),build,settings,views:[]};

await mkdir(out,{recursive:true});
await withSourcePage(dir,source,async(page,locate)=>{
  for (const f of selected) {
    const name=f.name??'view',stem=(data.views.length+1)+'-'+name.replace(/[^\p{L}\p{N}_-]/gu,'_');
    const [w,h]=await page.evaluate(({frame,time})=>{
      const p=window.__pixelScene;
      if(frame!==null)p.setFrame(frame);
      p.setPass('final');p.freeze(time);
      return p.view;
    },{frame:f.name,time});
    const [x,y,rw=1,rh=1]=region??pick??[0,0];
    if(x<0||y<0||rw<1||rh<1||x+rw>w||y+rh>h)throw Error('查询范围超出 '+name+' 的 '+w+'×'+h+' 画幅');
    const frame=await page.evaluate(inspectViews,settings);
    const {keys,...parts}=opts['images-only']?{rows:[],catalog:[],query:{},skipped:[],outsideOrEmpty:null}:
      await page.evaluate(measureParts,{region,pick,surface});
    if(keys){
      frame.images.keys=keys;
      frame.repeatable=await page.evaluate(expected=>{
        const p=window.__pixelScene;p.render();
        const canvas=document.createElement('canvas');
        [canvas.width,canvas.height]=p.view;
        canvas.getContext('2d').drawImage(p.renderer.domElement,0,0);
        return canvas.toDataURL()===expected;
      },frame.images.final);
    }
    if(project)parts.query.project={at:project,pixel:await page.evaluate(pt=>window.__pixelScene.framing.project(pt),project)};
    const view={name,label:f.label??name,study:f.study,target:f.target,stem,...frame,...parts,files:{}};
    const focus=prepareView(view,f,{...opts,nearby,attention},locate);
    const images={...view.images};
    if(focus) {
      view.crop=focus.rect;
      Object.assign(images,await page.evaluate(details,{...focus,final:images.final,keys}));
    }
    for(const [key,src] of Object.entries(images)){
      const file=view.files[key]=stem+'.'+key+'.png';
      await writeFile(path.join(out,file),dataUrlToBuffer(src));
    }
    data.views.push(view);
  }
});
const layout=await readFile(new URL('./lib/inspect.html',import.meta.url),'utf8');
const html=layout.replace('/*__REPORT__*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'));
const views=data.views.map(({images,...v})=>({...v,images:Object.values(v.files)}));
const objects=new Map();
for (const v of views) for(const o of v.rows) {
  if(!o.key || v.duplicateKeys.includes(o.key) || (object && o.name!==object && o.key!==object))continue;
  if(!objects.has(o.key))objects.set(o.key,{key:o.key,name:o.name,frames:[]});
  objects.get(o.key).frames.push(v.name);
}
const brief={title:data.title,build,settings,out,objects:[...objects.values()],views:views.map(briefView)};
await writeFile(path.join(out,'index.html'),html);
await writeFile(path.join(out,'report.json'),JSON.stringify({...data,views})+'\n');
await writeFile(path.join(out,'brief.json'),JSON.stringify(brief,null,2)+'\n');
if(opts.json)console.log(JSON.stringify(brief));
else {
  console.log('本次取自源码 · '+build.file+' '+({current:'与源码一致',different:'与源码不同，交付前请重新构建',missing:'尚未构建'})[build.status]);
  for (const v of brief.views) {
    if(opts.brief||pick||region||object||surface||project||settings.imagesOnly)console.log(describe(v));
    else console.log(v.name+'  '+v.width+'×'+v.height+'  分件 '+v.parts+'  遮挡提示 '+v.lowVisibility+
      (compare===undefined?'':'  变化 '+v.changed+' px')+(v.repeatable===false?'  定帧重画有差异':''));
  }
  console.log(path.join(out,'index.html'));
}
