import dawn from '../scene/paint/dawn.json' with {type:'json'};
import iris from '../scene/paint/iris.json' with {type:'json'};
import {createPalette} from '../core/palette.js';

export const ink={
  deep:'#504851', hull:'#695863', alloy:'#93828b', patina:'#788484', green:'#9fa49c',
  enamel:'#c4bba7', chalk:'#e4c9ab', cream:'#f3d0ab', iron:'#9e7d74', rust:'#ae796c',
  copper:'#c19883', umber:'#806468', sunlit:'#edbf9b', gold:'#e5b28e', sand:'#d8a38a',
  clay:'#bd928b', pale:'#edc7a8', moss:'#918c79', grass:'#78796e',
  alarm:'#c2806f', lamp:'#bbcebd',
  bedDeep:'#5a525f', duneRose:'#cc9581', rockDark:'#726371',
  castWarm:'#c59ea0', castCool:'#ac8b91', steelBlue:'#797780', steelBright:'#a1948c', steelShade:'#705f6c',
  seamDeep:'#896d7a', seamMid:'#9a7883', seamLit:'#bd938e', plumeLit:'#e9bcae', plumeShade:'#c6a4a4'
};
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>{
  const c=parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t;
  return Math.round(c).toString(16).padStart(2,'0');
}).join('');
const rows={...ink};
// The city moved into the middle distance inherits a quarter of the haze color.
iris.palette.forEach((hex,i)=>rows['iris'+i]=mix(hex,'#c8a4a1',.25));
dawn.palette.forEach((hex,i)=>rows['dawn'+i]=hex);
export const palette=createPalette(rows);
export const {M,MAT_NAMES,LUT_N,lutTexture,rampHex}=palette;
