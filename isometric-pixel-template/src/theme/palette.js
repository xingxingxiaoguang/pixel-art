// 调色板：每个材质 = 亮 / 中 / 暗三阶 + 描边色 + 自动推导的冷调投影色。
// 这些色阶定义材质基色；阴影覆盖、描边混合和题材光还会改变最终 RGB。
import * as THREE from 'three';
import { createPalette } from '../core/palette.js';

const LINE_DEFAULT = '#2c1c24';

// 三阶色按「亮 中 暗」排列，顺序即材质索引（地面索引图与着色器常量都依赖它）
const PALETTE = `
sand        d7bb8c c49f75 a37860
sandLight   e4cca2 cfae80 ab8669
sandDark    c9ad81 b49069 926d57
dirt        bf9d78 a68463 835f50
dirtDark    aa8768 906e59 704e45
cracked     cfa278 b38560 8a5e4e
crackLine   a8795a 8c5f4c 6c4640
concrete    d6c8ae b7a892 8c7c72
concreteB   c9b99e aa9a86 80706a
joint       a89480 8e7a6a 6c5a54
soil        a8704a 8c583c 663e34
soilDark    8e5c40 744634 54322e
yard        caac84 b6936b 936e58
road        e7d4b2 d1bb98 aa8c75
rock        bd8d70 9e6c55 754d45
rockB       a87460 885a4b 633f3e
rockPale    ceaa8a b18c71 866554
stone       b8a898 98887c 6e6060
rust        b77959 955d44 6c4039
rustDark    965f4b 764636 543333
sheet       e0d0b4 bcab94 8a7a70
sheetDark   c0ae98 9e8c7a 70605c
teal        74b4a2 4c8c86 346272
tealDark    4e9088 38706e 28505c
iron        7c6c6c 5c4e54 40343c
wood        c08850 9a663e 6e4434
woodDark    94623f 724832 4e2e2c
woodPale    d8a870 b88654 8a5e42
canvas      f2e0b8 d8bc90 a8886a
canvasDark  d8c49c b89c78 8c7258
red         bd7864 9e5a51 73424a
yellow      d4b569 b69853 8e704c
tealCloth   8ab2a3 688f87 4c6970
sandbag     d8bc8c b6986a 887250
rubber      5e4e50 44383e 2e222a
bone        f6ecd4 dacaae a89686
cactus      98a977 718662 495c50
cactusDark  819569 607457 405146
bush        bfa368 967f52 705b45
water       80ccc4 50a0a2 3a7282
glass       64727e 46525e 303444
dark        4a3a40 382c34 2a2028
mesaFar     f0cf9e e2b88a cfa07a
mesaFarB    e8c290 d8a87c c0906c
sandFar     f2d09c e6bc88 cfa074
fire        ffe07c ffa040 e45c2c
fireCore    fff4c0 ffe07c ffc050
lamp        fff0a8 ffe07c f0b050
streetLamp  eddfb8 b9a876 82754a
crystal     b4f8e8 74dccc 48b0b4
windowLit   ffd98a f0b060 c88048
dust        f6d9ac e8c193 cfa98a
dustLight   fceac6 f2d3a4 dcb894
`;

// 描边色：大型结构用近黑暖色，小物件用略浅的同族深色，避免糊成一团
const LINES = `
road 7c5440 sandbag 6c5440 cactus 2c3c34 cactusDark 2c3c34 bush 5c4028
canvas 7c6048 canvasDark 6c5440 wood 44282a woodPale 5c3a2c
bone 80706a rock 54302e rockB 44282c rockPale 6c4034 stone 4c4044
sheet 5c4c4c sheetDark 4c3c40 teal 1e3c48 tealDark 1c3440
water 28505c rubber 1c141c crystal 2c8c94 fire a83c1c fireCore e08030
lamp c88030 windowLit a86028 red 4c1c28 yellow 6c3c20
tealCloth 24484c iron 2a2028
`;

const parse = text => text.trim().split('\n').map(line => line.trim().split(/\s+/));
const defs = Object.fromEntries(parse(PALETTE).map(([name, ...rows]) => [name, rows.map(c => '#' + c)]));
const lines = Object.fromEntries(parse(LINES).flatMap(row => {
  const pairs = [];
  for (let i = 0; i < row.length; i += 2) pairs.push([row[i], '#' + row[i + 1]]);
  return pairs;
}));

// 仅本主题把暗阶偏向冷灰。
function coolTone(hex) {
  const space = THREE.LinearSRGBColorSpace;
  const color = new THREE.Color().setHex(parseInt(hex.slice(1), 16), space);
  const { h, s, l } = color.getHSL({});
  const delta = THREE.MathUtils.euclideanModulo(0.62 - h + 0.5, 1) - 0.5;
  color.setHSL(h + delta * 0.9, Math.min(1, s * 0.50 + 0.03), Math.max(0.05, l * 0.70 + 0.01));
  return '#' + color.getHexString(space);
}
for (const [name, rows] of Object.entries(defs)) rows.push(lines[name] ?? LINE_DEFAULT, coolTone(rows[2]));
export const { M, MAT_NAMES, LUT_N, lutTexture, rampHex } = createPalette(defs);
