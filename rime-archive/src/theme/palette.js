import { createPalette } from '../core/palette.js';
const ramp = (a,b,c,s=c) => [a,b,c,c,s].map(v => '#' + v);
export const palette = createPalette({
 snow:ramp('e9f0e9','d4e5e5','b7d3db','bfd6db'),
 wind:ramp('d5e6e7','c5dce0','a8c6d2','b0cbd6'),
 chalk:ramp('fff8da','e7dfbb','b5bac0','8fadb9'),
 ice:ramp('a6d6dc','7db3c4','5192ab','78adbf'),
 glassIce:ramp('c7e8df','87c1ce','669fb4'),
 glacier:ramp('8ab7c9','6998b2','49798f'),
 blue:ramp('5f8ca8','496b88','35516b','476783'),
 deep:ramp('315674','29485e','203a51','263e55'),
 black:ramp('263e50','203447','192e40'),
 steel:ramp('a5bec4','8299a7','506d82','596f83'),
 metal:ramp('607d8c','4c6578','354e68'),
 orange:ramp('ffae64','e8814e','bd573c','b25d49'),
 red:ramp('ea7447','bd543c','923d38'),
 gold:ramp('efca82','dbad68','aa7b50'),
 lens:ramp('a5ded8','66a7b7','4c829d'),
 corrosion:ramp('817972','656568','4b505b','555967'),
 patina:ramp('b9c1bc','929fa0','6d828c','75868c'),
 oxide:ramp('bb8867','95725f','765d55','71616a'),
 insulation:ramp('b8a883','9d8f73','756e65'),
 lamp:ramp('c4f3cd','99d6b9','88baa9'),
 lichen:ramp('aaa17d','8e8c73','757b70'),
 moss:ramp('bac8a5','a2af98','839689'),
 skyfar:'#9bb4bf', skymid:'#8daebc', skydeep:'#7596ac', skyiron:'#6b899b', skysnow:'#c1d2d3',
 cloud:'#b9cbd0', sun:'#e8dfc1', water:'#325a73', waterLight:'#53839b'
});
export const { M, MAT_NAMES, LUT_N, lutTexture, rampHex } = palette;
