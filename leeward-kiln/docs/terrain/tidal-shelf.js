// 迁移练习：用一个低矮的岩床和带凹口的岩棚，表现退潮后露出的平坦顶面。
import { Kit } from '../../src/core/kit.js';
import { createBedHeight, drawHeightField, drawRockLedge } from '../../src/core/cliffs.js';

export function tidalShelf(materials) {
  const bed = {
    edge: [[-30,-12],[4,-16],[27,-9],[22,5],[6,9],[-24,7]],
    rise: 5, skirt: 9
  };
  const heightAt = createBedHeight([bed], (layer, distance) => {
    const t = Math.max(0, Math.min(1, 1 + distance/layer.skirt));
    return layer.rise*t;
  });
  const rock = new Kit().m(materials.wall);
  drawHeightField(rock, {heightAt, bounds:[-42,40,-27,20], step:1, offset:-.1, clipBelow:0});
  drawRockLedge(rock, {
    at:[1,2,7], heightAt, materials,
    outline:[[-23,-5,0],[16,-7,.4],[22,-3,0],[16,6,-.4],[6,7,-.3],
             [4,2,-.2],[-4,3,0],[-6,7,0],[-22,5,.3]],
    profile:{
      footScale:1.07, minDepth:2.4, embed:.4,
      undercut:{scale:.89,drop:1.8}, lip:{scale:1.04,drop:.9}
    }
  });
  return rock;
}
