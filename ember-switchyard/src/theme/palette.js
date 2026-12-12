import { createPalette } from '../core/palette.js';

const cut = (a,b,c) => [a,b,c,'#281e30','#352638'];
export const palette = createPalette({
  iron: cut('#796573','#514655','#312b3c'),
  ink: cut('#403444','#332837','#221c2b'),
  graphite: cut('#a0868a','#665565','#483b4e'),
  ash: cut('#aa9090','#867080','#695466'),
  copper: cut('#dc885e','#aa5948','#733f43'),
  rust: cut('#a95d57','#804854','#543749'),
  brass: cut('#efc18c','#c79774','#90706e'),
  bone: cut('#f3d5ae','#d9b49d','#ab8f91'),
  basalt: cut('#705269','#4c3c52','#352a42'),
  slate: cut('#89687c','#66536d','#423249'),
  lichen: cut('#c8b28a','#a59c7d','#79776b'),
  reed: cut('#908573','#746c67','#544f51'),
  ceramic: cut('#decbb6','#b49d9f','#7c6b7d'),
  fin: cut('#a39aa6','#7a7385','#514f62'),
  glass: cut('#bcbfc1','#87999e','#5b687b'),
  scale: cut('#c9b9a6','#a69293','#806e7a'),
  slag: cut('#675367','#4a364a','#332838'),
  relay: '#cdd8c2',
  heat: '#ffab69', glow: '#ffe3a0', lava: '#d66c52', scoria:'#934e51',
  sky:'#de977f', halo:'#ecaa86', sun:'#ffe3ad', plume:'#cd8680', haze:'#ba7d7e',
  ridge:'#a5707d', ridgeLit:'#c38884', ridgeShade:'#8f6575', midhill:'#77586d',
  midcut:'#916a77', farIron:'#665267', deep:'#372a40', apron:'#564054', crust:'#886877',
  lip:'#bc9290'
});
export const { M, MAT_NAMES, LUT_N, lutTexture, rampHex } = palette;
