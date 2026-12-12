// Convert a painted asset to native pixel clusters, preserving binary alpha.
// The source dimensions and quantization are reproducible for other local art inputs.
import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';
const [source,out,widthArg,countArg,layout]=process.argv.slice(2);
const width=Number(widthArg),count=Number(countArg);
if(!source||!out||!(width>0)||!(count>1))throw Error('Usage: node pixel-ink.mjs input.png output.json width colors');
const input=sharp(source).ensureAlpha();
if(layout!=='full')input.trim({threshold:18});
const clean=await input.resize({width,kernel:'lanczos3'}).raw().toBuffer({resolveWithObject:true});
const {info,data}=clean;
for(let i=0;i<data.length;i+=4){
  const opaque=data[i+3]>145;
  data[i+3]=opaque?255:0;
  if(!opaque){data[i]=0;data[i+1]=0;data[i+2]=0;}
}
// Median cut uses a frequency histogram so broad architectural planes receive
// more entries than occasional antialias colors on the transparent outline.
const histogram=new Map();
for(let i=0;i<data.length;i+=4){
  if(!data[i+3])continue;
  const key=(data[i]>>3)*1024+(data[i+1]>>3)*32+(data[i+2]>>3);
  const row=histogram.get(key)??{n:0,sum:[0,0,0]};
  row.n++;for(let c=0;c<3;c++)row.sum[c]+=data[i+c];histogram.set(key,row);
}
const colors=[...histogram.values()].map(row=>({n:row.n,rgb:row.sum.map(n=>n/row.n)}));
const group=colors=>{
  let axis=0,range=0;
  for(let c=0;c<3;c++){
    const a=colors.map(row=>row.rgb[c]),extent=Math.max(...a)-Math.min(...a);
    if(extent>range){axis=c;range=extent;}
  }
  const mass=colors.reduce((n,row)=>n+row.n,0);
  return {colors,range,axis,mass,score:range*Math.sqrt(mass)};
};
const groups=[group(colors)];
while(groups.length<count){
  groups.sort((a,b)=>b.score-a.score);
  const first=groups.shift();if(first.colors.length<2){groups.push(first);break;}
  const sorted=first.colors.slice().sort((a,b)=>a.rgb[first.axis]-b.rgb[first.axis]);
  let split=1,total=sorted[0].n;
  while(split<sorted.length-1&&total<first.mass/2){total+=sorted[split].n;split++;}
  groups.push(group(sorted.slice(0,split)),group(sorted.slice(split)));
}
const swatches=groups.map(g=>[0,1,2].map(c=>Math.round(g.colors.reduce((n,r)=>n+r.rgb[c]*r.n,0)/g.mass)));
const palette=swatches.map(rgb=>'#'+rgb.map(c=>c.toString(16).padStart(2,'0')).join(''));
const lookup=new Map(),rows=[];
for(let y=0;y<info.height;y++){
  const runs=[];let start=-1,last=-1;
  for(let x=0;x<=width;x++){
    const i=(y*width+x)*4;let idx=-1;
    if(x<width&&data[i+3]>127){
      const key=(data[i]>>2)*4096+(data[i+1]>>2)*64+(data[i+2]>>2);
      if(!lookup.has(key)){
        let best=0,min=Infinity;
        for(let j=0;j<swatches.length;j++){const d=swatches[j].reduce((n,c,a)=>n+(data[i+a]-c)**2,0);if(d<min){min=d;best=j;}}
        lookup.set(key,best);
      }
      idx=lookup.get(key);
    }
    if(idx!==last){if(last>=0)runs.push(start,x-start,last);start=x;last=idx;}
  }
  rows.push(runs);
}
await writeFile(out,JSON.stringify({width,height:info.height,palette,rows})+'\n');
console.log(width,info.height,palette.length,'inks');
