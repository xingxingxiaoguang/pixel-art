import { createPalette } from '../core/palette.js';

// The last row is a painted cast shadow. Bright salt cools toward lavender in shade.
export const palette = createPalette({
  chalk: ['#fbf7df','#e7dec3','#b6a5a3','#c2b4a4','#9c93a0'],
  shell: ['#eee8d0','#cfc4b6','#a2949a','#ada2a0','#8f889a'],
  sand: ['#ded4bd','#bdafa6','#9e929b','#a69b99','#87869a'],
  dust: ['#e5ddc7','#cfc2b1','#a99ba0','#b9adab','#918d9e'],
  halite: ['#fffbe7','#ece0cd','#bda8a3','#a1939a','#a69aa5'],
  fossil: ['#cbbba8','#ad9793','#817888','#8f8994','#7b7487'],
  brine: ['#c4d1c3','#abbdb7','#839c9c','#93a7a5','#929f9e'],
  brineLight: ['#dfe4d3','#c9d6c7','#abc0ba','#bacabc','#9ea9a3'],
  moss: ['#96946d','#797b62','#555968','#646b64','#747480'],
  sage: ['#b7aa7d','#999373','#696c66','#838571','#817d7e'],
  grass: ['#dbc79a','#ad9f80','#858579','#8d877c','#938b8d'],
  bone: ['#fff3cd','#d7c9af','#a79798','#8e8995','#798099'],
  oxide: ['#e65332','#c34332','#96323e','#823640','#77444d'],
  hiRed: ['#ff7944','#ea5635','#b94339','#9e4042','#9d4c48'],
  ink: ['#525f72','#384459','#292d47','#23283e','#24283e'],
  iron: ['#96999b','#797c89','#51576d','#626579','#545c72'],
  navy: ['#53697b','#3d5369','#28394f','#304055','#313c55'],
  blade: ['#fdf8dc','#d3d3bd','#9ea9b0','#798996','#86929f'],
  glass: '#738e9d', reflection:'#adc1be', skyGlass:'#dbe4d1', flash:'#fff9dc',
  exposed: ['#545263','#393e50','#24283b','#292b40','#303042'],
  primer: ['#bf9179','#a77463','#775357','#8c6560','#795760'],
  ferric: ['#ad674d','#98583f','#613e42','#784938','#67454a'],
  yard: ['#c8b9a8','#b5a598','#95888a','#96898b','#828494'],
  innerMud: '#9e9091', deepMud: '#776e7b', brineDark: '#839f9f',
  seal: ['#579eac','#4e7d91','#345465','#375969','#35566a'],
  lensCore: '#91e3dc', lensEdge: '#258390', cavity: '#343546',
  distant: '#d4c9bd', farSalt:'#e6decc', sign: '#f7e8bd'
});
export const { M, MAT_NAMES, LUT_N, lutTexture, rampHex } = palette;
