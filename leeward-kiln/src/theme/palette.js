import { createPalette } from '../core/palette.js';

// 逆光的沙地偏杏黄，铁皮的背光面保留紫褐和蓝绿。
const ramps = {
  sand:     'e8ae72 d69a64 b78261 b27a58 ae765a',
  drift:    'f1c184 e0ab72 c1946b b98762 b98967',
  silt:     'dea26b ce9261 b57954 b27c5a a97559',
  clay:     'd09161 c28559 a66f52 97644b a36c53',
  crust:    'efb97c da9f69 be906b b58361 b17f60',
  gravel:   'cd9065 ba855f a37254 976950 9c6e55',
  paving:   'bc9370 a7816a 92725e 866753 91715e',
  slab:     'ccac89 b18d73 876d62 7a6358 866c62',
  concrete: 'd8b18b bb9279 9a786a 79605a 8e7065',
  chalk:    'ffe1ab e7c296 b69a87 957c70 a28b7c',
  plaster:  'e6b487 d69c77 a87b66 906957 9d7563',
  brick:    'cc8258 ae624a 8c5147 6b4341 804b45',
  burnt:    '9a5d47 854b40 683f3b 53363a 64403c',
  rust:     'db8550 bc6240 984835 6c3d37 7d433a',
  oxide:    'ae694c 92523f 714038 593836 653c38',
  red:      'de7150 bd573f 943e37 713733 853d37',
  enamel:   'f1c790 d5ac81 ae8873 856959 98755f',
  patina:   '94b1a0 74988b 4c706d 414e50 4c6262',
  tin:      'b0b6a0 8e9d91 6c817a 545f59 626f69',
  deepTeal: '627e72 436f69 354f53 313b42 354b50',
  beam:     '7c7463 655e55 4d4647 3d383c 494244',
  iron:     '918777 766c61 595254 464246 534b4b',
  void:     '534a44 423d3e 343339 302e33 363338',
  glass:    'a8b7a2 879f94 607f79 4b6563 58716f',
  glint:    'dfd6af b9c8aa 9dad9e 748880 829389',
  brass:    'ecc06b d99f58 b67e44 886143 9b704a',
  weed:     'bf955b a98555 94734c 876447 97724f',
  reed:     'e8bc74 d5a966 ac8956 98754e ae895b',
  coal:     '62545a 574b50 483e44 39353b 453c42',
  scarf:    'ed8655 d57048 b2543e 984636 a44938',
  spindrift:'fbd395 eebe83 c59b71 be9067 bd9069',
  sandstone:'f4bf85 cf8c68 97696a 956c64 9e6d66',
  rockBed:  'daa77f b57c69 89636b 99716c 96706a',
  caprock:  'f6cb94 e6ab7e b28576 ab806d b48674',
  scree:    'e5aa76 d29872 b88272 ac7b66 b9846f',
  brokenRock:'dba375 c78c6a a27162 976950 a06f61',
  fault:    'cb8c65 a57566 956866 936657 996959',
  weatheredPole:'b48b70 b48b70 b48b70 b48b70 b48b70',
  hazeRock:  'e6bda1 d4a395 a8828b c09489 ad8891',
  farShale:  'ecb88d cd9580 9c7177 ac7f73 a57774',
  foldedRock:'e8b382 c78b6d 95696d 996d66 966968'
};
export const palette = createPalette(Object.fromEntries(Object.entries(ramps)
  .map(([name, swatches]) => [name, swatches.split(' ').map(hex => '#' + hex)])));
export const { M, MAT_NAMES, rampHex } = palette;
