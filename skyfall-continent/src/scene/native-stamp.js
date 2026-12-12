import { SCREEN_R, SCREEN_U, CAM_DIR } from '../config.js';
import { M } from '../theme/palette.js';

// All runs in a painted sprite share one depth. The alpha silhouette survives
// the normal/ID passes and each colored span remains an editable pixel face.
export function stamp(p, sheet, prefix, originX, originY, clip=[0,0,sheet.width,sheet.height]) {
  const z=p.depth.z+=.03;
  const vertex=(x,y)=>{
    const [u,v]=p.at(x-originX,y-originY);
    return SCREEN_R.map((r,i)=>r*(u-256)-SCREEN_U[i]*(v-144)+CAM_DIR[i]*z);
  };
  const [left,top,right,bottom]=clip;
  for(let y=top;y<bottom;y++){
    const row=sheet.rows[y];
    for(let i=0;i<row.length;i+=3){
      const x=Math.max(left,row[i]),end=Math.min(right,row[i]+row[i+1]);
      if(end<=x)continue;
      const a=vertex(x,y),b=vertex(end,y),c=vertex(end,y+1),d=vertex(x,y+1);
      p.kit.m(M[prefix+row[i+2]]).tri(a,c,b).tri(a,d,c);
    }
  }
}

export function belowCrest(sheet,heights,x0,x1) {
  const rows=sheet.rows.map((row,y)=>{
    const clipped=[];
    for(let i=0;i<row.length;i+=3){
      const start=Math.max(x0,row[i]),end=Math.min(x1,row[i]+row[i+1]);
      let span=-1;
      for(let x=start;x<=end;x++){
        const visible=x<end&&y>=heights[x];
        if(visible&&span<0)span=x;
        if(!visible&&span>=0){clipped.push(span,x-span,row[i+2]);span=-1;}
      }
    }
    return clipped;
  });
  return {...sheet,rows};
}
