import { glyphRuns, layoutGlyphs } from '../core/glyphs.js';

const numberPlate = {
  height: 7, gap: 1,
  glyphs: {
    '0': ['.###.','##.##','##.##','##.##','##.##','##.##','.###.'],
    '4': ['..##.','.###.','##.#.','##.#.','#####','...#.','...#.'],
  }
};
export function towerNumber(k, z, x, top, scale, material) {
  for (const run of glyphRuns(layoutGlyphs(numberPlate,'04'))) {
    const left=x+run.x*scale, y=top-run.y*scale;
    k.wallZ(z,left,left+run.width*scale,y-scale,y,material,1,.55);
  }
}
