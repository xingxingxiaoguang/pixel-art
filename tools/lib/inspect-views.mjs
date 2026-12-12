// 用最终屏幕颜色判断画面层次，透明背景单独保留。浏览器中运行，不依赖额外图像库。
export function inspectViews({time,compare,tones,edge,cell}) {
  const p=window.__pixelScene, source=p.renderer.domElement;
  const [w,h]=p.view, canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const snapshot=()=>{
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(source,0,0);
    return ctx.getImageData(0,0,w,h);
  };
  const png=frame=>{ctx.putImageData(frame,0,0);return canvas.toDataURL()};
  const original=snapshot(), src=original.data, final=png(original);
  const luma=new Uint8Array(w*h), palette=new Map();
  const value=ctx.createImageData(w,h), density=ctx.createImageData(w,h);
  for(let i=0;i<w*h;i++){
    const k=4*i, r=src[k],g=src[k+1],b=src[k+2],a=src[k+3];
    const y=luma[i]=Math.round(.2126*r+.7152*g+.0722*b);
    const tone=y<tones[0]?33:y<tones[1]?129:232;
    value.data.set([tone,tone,tone,a],k);
    if(!a)continue;
    const hex='#'+((r<<16)+(g<<8)+b).toString(16).padStart(6,'0');
    palette.set(hex,(palette.get(hex)??0)+1);
  }
  const wide=Math.ceil(w/cell), high=Math.ceil(h/cell);
  const counts=new Uint32Array(wide*high), sizes=new Uint32Array(wide*high);
  const bin=(x,y)=>Math.floor(y/cell)*wide+Math.floor(x/cell);
  const contrast=(i,j)=>Math.abs(luma[i]-luma[j])>=edge || Math.abs(src[4*i+3]-src[4*j+3])>=edge;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=x+w*y, b=bin(x,y);
    sizes[b]++;
    if ((x && contrast(i,i-1)) || (y && contrast(i,i-w))) counts[b]++;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const b=bin(x,y), v=Math.min(1,counts[b]/sizes[b]*2);
    density.data.set([27+v*225,44+v*145,65+v*19,255],4*(x+w*y));
  }
  const images={final,value:png(value),density:png(density)};
  for(const pass of ['base','normal']){
    p.setPass(pass);
    images[pass]=png(snapshot());
  }
  p.setPass('final');
  let changed=null;
  if(compare!==undefined){
    p.freeze(compare);
    const second=snapshot(), diff=ctx.createImageData(w,h);
    images.second=png(second);
    changed=0;
    for(let i=0;i<src.length;i+=4){
      const different=src[i]!==second.data[i] || src[i+1]!==second.data[i+1] ||
        src[i+2]!==second.data[i+2] || src[i+3]!==second.data[i+3];
      changed+=Number(different);
      const v=luma[i/4]*.28;
      diff.data.set(different?[255,166,56,255]:[v,v,v,255],i);
    }
    images.diff=png(diff);
    p.freeze(time);
  }
  const colors=[...palette].sort((a,b)=>b[1]-a[1]).slice(0,10);
  return {width:w,height:h,images,changed,colors,colorCount:palette.size,origin:p.framing?.at([0,0])};
}
