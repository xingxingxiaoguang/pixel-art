import iris from './paint/iris.json' with {type:'json'};
import {stamp} from './native-stamp.js';

function brokenLift(q) {
  // The turbine is drawn into the oval architectural opening rather than placed
  // outside the silhouette. The cut braces share its existing slant.
  q.poly('steelShade',[[-10,-6],[6,-4],[12,-1],[11,1],[-4,-1],[-9,-3]]);
  for(const [x,l] of [[-7,5],[-3,7],[1,7],[5,5]]){
    q.poly('steelBlue',[[x,-4],[x+2,-4],[x+4,-4+l],[x+3,-3+l]]);
    q.line('steelBright',x,-4,x+2,-1,.7);
  }
  q.line('steelShade',-9,-3,-11,-7,1.5);
}
export function irisCity(p){
  stamp(p,iris,'iris',129,88);
  brokenLift(p.sub(-88,-26,.79,.09));
}
export {brokenLift};

// The borders follow real masonry joints and fractures in the master. The
// discrete pigment indices and true exterior transparency pass through intact.
export function clippedInk(sheet,polygon){
  const inside=(x,y)=>{
    let inShape=false;
    for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
      const [x1,y1]=polygon[i],[x2,y2]=polygon[j];
      if((y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1)inShape=!inShape;
    }
    return inShape;
  };
  const rows=sheet.rows.map((row,y)=>{
    const out=[];
    for(let i=0;i<row.length;i+=3){
      const start=row[i],end=start+row[i+1];let span=-1;
      for(let x=start;x<=end;x++){
        const kept=x<end&&inside(x+.5,y+.5);
        if(kept&&span<0)span=x;
        if(!kept&&span>=0){out.push(span,x-span,row[i+2]);span=-1;}
      }
    }
    return out;
  });
  return {...sheet,rows};
}
function part(polygon,origin){
  const piece=clippedInk(iris,polygon);
  return p=>stamp(p,piece,'iris',...origin);
}
export const arcade=part([[69,48],[79,48],[95,53],[111,56],[131,57],[134,58],[133,78],[125,79],[115,78],[98,77],[88,76],[79,73],[73,72]], [101,76]);
export const terraces=part([[26,25],[44,24],[51,29],[60,28],[72,35],[78,34],[91,40],[100,39],[108,43],[103,52],[96,54],[82,51],[66,49],[48,45],[26,44]], [65,49]);
export const spire=part([[141,47],[152,29],[155,12],[163,1],[184,0],[191,4],[190,25],[198,48],[203,62],[208,66],[198,68],[183,68],[171,65],[160,63],[149,63],[137,59]], [171,67]);
export const eastGallery=part([[188,53],[201,56],[221,62],[232,71],[249,75],[255,79],[253,85],[242,84],[231,81],[222,79],[209,70],[191,66]], [220,76]);
export const engineRoom=part([[13,48],[24,44],[34,45],[43,50],[53,59],[58,66],[55,79],[46,80],[35,75],[28,71],[17,65],[12,56]], [34,77]);
