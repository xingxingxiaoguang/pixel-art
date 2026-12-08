import { basinPoint as point } from './terrain.js';
import { Kit, F_NOLINE } from '../core/kit.js';
import { vnoise } from '../core/ground.js';
import { M } from '../theme/palette.js';

// 断面依次记录沿谷横距、主脊进深、脊高、谷底落点的进深、支脊向侧面伸出的距离。
// 远山的山口对准夕阳，左右两翼的主脊和坡脚向镜头方向回转。
const divide = [
  [-345,-130,60,-101,7],[-293,-128,67,-100,5],[-263,-129,48,-99,10],
  [-250,-133,48,-103,9],[-229,-131,31,-108,6],[-220,-134,36,-106,3],
  [-206,-130,27,-110,6],[-189,-128,16,-105,3],[-172,-129,13,-107,2],
  [-156,-125,24,-107,2],[-145,-128,26,-104,5],[-133,-127,38,-102,8],
  [-123,-130,35,-105,6],[-107,-132,44,-104,7],[-97,-128,47,-101,12],
  [-84,-125,46,-100,12],[-73,-124,39,-104,9],[-56,-127,33,-105,6],
  [-39,-128,40,-103,6],[-29,-131,37,-104,8],[-6,-129,46,-102,12],
  [7,-125,44,-104,6],[20,-128,51,-101,7],[26,-129,52,-100,9],[34,-127,44,-101,11],
  [47,-125,36,-99,10],[60,-127,39,-101,5],[78,-129,46,-99,10],
  [96,-129,35,-105,8],[115,-127,34,-100,7],[138,-126,47,-99,8],
  [161,-129,43,-100,6],[181,-130,34,-101,7],[207,-129,49,-99,12],
  [228,-128,55,-101,8],[247,-126,44,-99,6],[276,-128,59,-98,9],
  [310,-126,51,-95,8],[351,-125,58,-96,7]
];

// 斜穿谷后的褐色支脉在几个谷口露出后面的远岭，两排山的峰与鞍错开。
const innerDivide = [
  [-200,-112,2,-99,0],[-172,-113,7,-91,3],[-151,-113,18,-84,6],
  [-134,-110,15,-87,4],[-118,-113,26,-87,8],[-103,-111,24,-85,6],
  [-92,-109,29,-78,8],[-74,-109,21,-82,7],[-61,-111,17,-87,4],
  [-41,-111,23,-86,9],[-28,-110,31,-83,11],[-14,-107,34,-78,12],
  [4,-109,23,-83,7],[23,-111,16,-88,6],[43,-110,21,-85,10],
  [62,-112,35,-82,9],[77,-112,36,-81,12],[93,-113,27,-85,8],
  [114,-111,24,-83,7],[142,-112,28,-86,8],[174,-114,19,-89,5]
];

const westArm = [
  [-350,-53,72,-18,5],[-313,-75,76,-37,14],[-291,-92,73,-54,11],
  [-272,-99,68,-61,17],[-260,-100,57,-66,11],[-250,-103,56,-65,13],
  [-239,-104,47,-67,14],[-227,-105,40,-70,15],[-218,-107,40,-76,9],
  [-203,-104,34,-80,9],[-193,-106,29,-83,8],[-179,-110,14,-87,5],
  [-168,-110,13,-91,4],[-154,-111,2,-96,0]
];

const eastArm = [
  [178,-116,12,-95,-4],[203,-115,29,-82,-10],[219,-112,33,-74,-11],
  [228,-106,48,-65,-8],[242,-98,54,-59,-12],[259,-91,66,-48,-11],
  [269,-96,64,-39,-14],[283,-91,79,-32,-18],[299,-77,84,-20,-15],
  [320,-48,86,-3,-13],[357,-38,94,8,-8]
];

function transect(station, seed) {
  const [s, crest, height, foot, skew] = station;
  const width=foot-crest;
  const fold=vnoise(s/17,crest/19,seed)-.5;
  const gulch=vnoise(s/8,crest/27,seed+9)-.5;
  const flute=.68*Math.sin(s*.138+seed*.21+crest*.053)+.32*Math.sin(s*.221+seed);
  const along=(t,z,lean)=>point(s+lean*skew,crest+t*width,z);
  return [
    point(s,crest-Math.min(7,height*.35),-.3),
    point(s-1,crest-1.8,height*.89),
    point(s,crest,height),
    along(.16+fold*.11,height*(.78+gulch*.14),.45),
    along(.33+flute*.095,height*(.57+flute*.13),.81),
    along(.47+flute*.12,height*(.37+flute*.105),1),
    along(.72+gulch*.08+flute*.09,height*(.115+.062*flute),1.06),
    along(1+flute*.028,-.35,.72)
  ];
}

function mountainMesh(stations,material,seed) {
  const mesh=new Kit().f(F_NOLINE).m(material);
  let previous;
  function addSection(station) {
    const now=transect(station,seed);
    if(previous) for(let j=1;j<now.length;j++) {
      const a=previous[j-1], b=now[j-1], c=now[j], d=previous[j];
      // 山肩和沟底共享顶点。沿较小高差的对角线折面，保留支脊的转向。
      if(Math.abs(a[1]-c[1])<Math.abs(b[1]-d[1])) {
        mesh.tri(a,d,c).tri(a,c,b);
      } else {
        mesh.tri(a,d,b).tri(d,c,b);
      }
    }
    previous=now;
  }
  addSection(stations[0]);
  for(let i=1;i<stations.length;i++) {
    const a=stations[i-1], b=stations[i];
    const segments=Math.ceil((b[0]-a[0])/6);
    for(let j=1;j<=segments;j++) {
      const t=j/segments, sample=a.map((v,n)=>v+(b[n]-v)*t);
      const chip=(vnoise(sample[0]/6, sample[1]/9,seed+31)-.5)*2.2;
      sample[2]+=Math.sin(Math.PI*t)*chip;
      addSection(sample);
    }
  }
  return mesh;
}

export function mountainBasin(world) {
  world.addMesh(mountainMesh(divide,M.hazeRock,47),false);
  world.addMesh(mountainMesh(innerDivide,M.farShale,16));
  world.addMesh(mountainMesh(westArm,M.foldedRock,23));
  world.addMesh(mountainMesh(eastArm,M.foldedRock,38));

  // 山脚的薄岩板顺着支脊出露，让近侧岩壁逐步落到铁轨后方的谷底。
  const slabs=new Kit().f(F_NOLINE);
  function toeBlocks(stations,indices,seed) {
    for(const i of indices) {
      const row=transect(stations[i],seed);
      const [x,y,z]=row[row.length-2], [fx,,fz]=row[row.length-1];
      const r=2.5+2*vnoise(x/8,z/8,seed);
      slabs.rock(x,y-.6,z,r*1.65,r*.61,r,M.brokenRock,seed+i);
      slabs.rock(fx+.8,.25,fz-.4,r*.82,r*.34,r*.66,M.scree,seed+i+9);
      slabs.rock(fx+2.8,.18,fz-2.1,r*.43,r*.24,r*.35,M.brokenRock,seed+i+17);
    }
  }
  toeBlocks(westArm,[3,5,8,9],23);
  toeBlocks(eastArm,[5,7],38);
  world.addMesh(slabs);
}
