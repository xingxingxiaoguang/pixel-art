import {irisCity,clippedInk} from './ruins.js';
import { stamp,belowCrest } from './native-stamp.js';
import dawn from './paint/dawn.json' with {type:'json'};

// The shoulders are broad; the hooked lee edge grows narrow at its toe.
function contour(knots,step=3){
  const out=[];
  for(let i=0;i<knots.length-1;i++){
    const a=knots[i],b=knots[i+1],before=knots[Math.max(0,i-1)],after=knots[Math.min(knots.length-1,i+2)];
    const span=b[0]-a[0];
    const m0=(b[1]-before[1])/(b[0]-before[0]||1)*span;
    const m1=(after[1]-a[1])/(after[0]-a[0]||1)*span;
    const n=Math.max(1,Math.ceil(span/step));
    for(let j=0;j<n;j++){
      const t=j/n,t2=t*t,t3=t2*t;
      out.push([a[0]+t*span,(2*t3-3*t2+1)*a[1]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[1]+(t3-t2)*m1]);
    }
  }
  out.push(knots.at(-1));return out;
}
function band(p,color,top,bottom){
  p.poly(color,[...contour(top),...contour(bottom).reverse()]);
}
export function strata(p) {
  const crown=[[-36,2],[-28,0],[-15,-5],[-2,-11],[8,-15],[14,-15],[18,-12],[25,-12],[34,-8],[43,-6]];
  p.poly('seamMid',[...crown,[28,-3],[14,-2],[-1,3],[-23,6],[-33,6]]);
  p.poly('seamLit',[[-36,2],[-22,-3],[-4,-11],[10,-16],[17,-16],[21,-14],[34,-11],[44,-7],[32,-7],[18,-11],[10,-12],[-7,-5],[-24,1]]);
  p.poly('seamDeep',[[-18,1],[-1,-7],[13,-12],[21,-9],[37,-7],[29,-4],[12,-4],[-2,0],[-19,4]]);
  p.path('seamLit',[[-15,2],[1,-4],[15,-9],[26,-7]],1.5);
  p.path('steelShade',[[0,-2],[5,-6],[11,-7],[13,-6],[19,-6]],2.2);
  for(const [x,y] of [[-5,0],[3,-3],[12,-6]]){p.line('seamLit',x,y,x+2,y-3,1.3);}
  p.poly('seamMid',[[-42,7],[-30,3],[-19,2],[-8,0],[-4,-1],[-10,3],[-23,6]]);
}
export function pilgrim(p) {
  p.poly('duneRose',[[-1,0],[2,-1],[8,0],[14,3],[10,3]]);
  p.line('bedDeep',0,-4,-1,0,1.5);p.line('bedDeep',2,-4,3,0,1.6);
  p.poly('bedDeep',[[-1,-9],[2,-9],[3,-5],[5,-3],[2,-2],[-2,-3]]);
  p.poly('iron',[[-1,-8],[0,-9],[1,-6],[0,-4],[-2,-4]]);
  p.rect('cream',0,-12,2,3);p.line('bedDeep',2,-11,3,-10,1);
  p.line('rockDark',4,-7,5,0,1);
}
export function dryCrown(p){
  p.poly('castCool',[[-8,0],[-5,-2],[-3,-17],[-6,-22],[-7,-29],[-5,-30],[-4,-23],[0,-20],[3,-20],[6,-25],[6,-31],[8,-30],[8,-23],[3,-16],[3,-3],[8,0]]);
  p.path('seamLit',[[-6,-29],[-5,-23],[-2,-18],[-3,-4]],1.6);
  p.path('steelBlue',[[-5,-23],[1,-20],[4,-21],[7,-26]],1.7);
  p.line('castWarm',-2,-13,3,-13,1.8);
  p.rect('copper',-1,-16,2,2);
}
function sandColor(name){return 'dawn'+dawn.palette.indexOf(name);}
function realInk(x,y){
  const row=dawn.rows[Math.max(0,Math.min(dawn.height-1,Math.round(y)))];
  x=Math.max(0,Math.min(dawn.width-1,Math.round(x)));
  for(let i=0;i<row.length;i+=3)if(row[i]<=x&&row[i]+row[i+1]>x)return 'dawn'+row[i+2];
}
function sandVeil(p) {
  // A shallow barchan hides the keel. Actual basin pixels cover both the openings
  // and broken tips, giving the two banks a common ground level.
  const crest=contour([[133,167],[148,157],[161,149],[174,142],[184,141],[194,143],[205,147],[219,154],[234,160],[247,163],[257,163],[270,160],[283,155],[292,154],[302,155],[314,158],[325,157],[341,153],[360,151],[376,148],[403,145],[428,150],[453,154]],1);
  const height=Array(512).fill(380);
  for(const [x,y]of crest)height[Math.round(x)]=Math.round(y);
  for(let i=135;i<450;i++)if(height[i]===380)height[i]=height[i-1];
  stamp(p,belowCrest(dawn,height,134,451),'dawn',0,0,[134,141,451,179]);
  // Sand rises over the port bow; only the exposed central belly casts a dark hoof.
  band(p,sandColor('#e8b4a3'),[[131,165],[147,157],[163,147],[177,142],[186,142],[197,145],[211,151],[227,157],[239,161]],
    [[131,165],[149,158],[164,152],[178,146],[188,145],[198,147],[211,152],[227,158],[239,161]]);
  band(p,sandColor('#e3b29c'),[[149,158],[166,151],[180,145],[188,145],[203,149],[213,153]],
    [[149,158],[166,154],[181,148],[188,147],[203,150],[213,153]]);
  band(p,'castWarm',[[222,156],[233,160],[248,163],[257,163],[269,160],[278,157]],
    [[222,156],[236,163],[250,166],[261,165],[271,162],[278,157]]);
  band(p,'castCool',[[231,160],[243,162],[254,163],[262,162],[269,160]],
    [[231,160],[244,164],[255,164],[263,163],[269,160]]);
  band(p,realInk(159,163),[[259,164],[274,158],[288,154],[296,154],[308,156],[316,158]],
    [[259,164],[274,160],[288,156],[297,155],[308,157],[316,158]]);

}
export function paintedLandscape(p) {
  p.kit.part({id:'basin.sea', name:'黎明沙海', role:'底画'},()=>stamp(p,dawn,'dawn',0,0));
  // Broken piers nearly vanish into the same atmospheric value as their ridge.
  p.poly(realInk(38,132),[[26,129],[30,127],[32,128],[37,127],[38,125],[39,126],[39,128],[44,128],[49,130]]);
  p.poly(realInk(464,127),[[461,125],[466,124],[469,122],[471,123],[471,125],[475,125],[480,127]]);
  dryCrown(p.sub(133,153,.52,-.16));
  p.poly(realInk(134,154),[[124,154],[131,151],[135,151],[141,153],[145,155]]);
  p.kit.part({id:'city.hull', name:'鸢尾城', role:'主体', intent:'下缘被掩沙吃掉，塔冠和拱孔保留强对比'},()=>irisCity(p.sub(294,167)));
  p.kit.part({id:'city.sand', name:'掩沙', role:'前层'},()=>sandVeil(p));
  p.kit.part({id:'basin.pilgrim', name:'行旅者', role:'人物', intent:'用微小人形标记荒陆尺度'},()=>pilgrim(p.sub(208,223,.59)));
  p.kit.part({id:'basin.seam', name:'外露板壳', role:'遗迹'},()=>strata(p.sub(448,251,.43,-.19)));
  // The observer's boots and the exposed service seam sit in the actual dune ink.
  p.poly(realInk(208,223),[[204,224],[206,223],[209,223],[211,224],[216,224],[214,225],[204,225]]);
  p.poly(realInk(448,251),[[433,252],[439,251],[447,250],[452,248],[463,246],[462,248],[452,250],[444,252],[434,254]]);

}

// A near-invisible ribbon marks an exhaust still breathing across the empty basin.
export function drawWind(p){
  band(p,'plumeShade',[[108,141],[114,140],[121,140],[126,141],[130,140]],
    [[108,141],[114,141],[121,141],[126,142],[130,140]]);
  p.line('plumeLit',120,143,127,142,1);
}
const shoulder=clippedInk(dawn,[[325,214],[355,209],[385,203],[415,197],[447,192],[474,188],[492,188],[485,199],[468,210],[439,220],[400,228],[365,231],[337,227]]);
export function duneShoulder(p){stamp(p,shoulder,'dawn',408,228);}
