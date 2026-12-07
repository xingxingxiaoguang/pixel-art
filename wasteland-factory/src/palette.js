// 调色板：末日废土 · 工厂区 —— 灰泥、锈铁、煤烟；阴天，积水的反光是唯一饱和的冷色。
// 每个材质 = 亮 / 中 / 暗 三阶 + 描边 + 冷调投影 + 倒影（第 6 行）
import * as THREE from 'three';

const LINE_DEFAULT = '#26241f';

const defs = {
  // ── 地面 ──
  asphalt:    ['#5a5852', '#494741', '#35342f'],
  asphaltB:   ['#52504a', '#42403b', '#302f2a'],
  concrete:   ['#928d81', '#79756c', '#58554e'],
  concreteB:  ['#888378', '#706d64', '#524f48'],
  concreteDark: ['#77736a', '#5f5c54', '#44413b'],
  dust:       ['#7b776c', '#67635b', '#4d4a44'],
  chips:      ['#6c6862', '#585551', '#43403b'],
  gravel:     ['#8f8873', '#756f5e', '#565141'],
  dirt:       ['#8a7454', '#715e45', '#514432'],
  earth:      ['#97835f', '#7c6b4f', '#5a4c39'],
  oil:        ['#3d3b37', '#2d2b28', '#1d1c1a'],
  roadMark:   ['#b9a96d', '#97884f', '#6f6439'],
  shade:      ['#5c5a4c', '#5c5a4c', '#5c5a4c'],   // 物体脚下的 blob 阴影（自发光取亮阶）
  // ── 积水（着色器要求 water / waterDeep 相邻且按此顺序）──
  water:      ['#5e6f68', '#48574f', '#323d37'],
  waterDeep:  ['#3f4e46', '#303c35', '#202a24'],
  puddle:     ['#58655f', '#47534d', '#333d38'],   // 地上的死水洼（画在地面图里，不是水体）
  puddleDeep: ['#2f3936', '#262e2b', '#1b211f'],
  // ── 屋面 / 金属波纹板 ──
  tile:       ['#4f5b5a', '#3e4948', '#2c3433'],
  tileB:      ['#485352', '#394342', '#29302f'],
  ridge:      ['#3b4544', '#2d3635', '#1f2524'],
  eave:       ['#575d5b', '#464b49', '#313634'],
  tinRoof:    ['#6f7674', '#59605e', '#414745'],
  tinRoofB:   ['#666d6b', '#525957', '#3b4140'],
  // ── 砖 / 混凝土墙 ──
  brick:      ['#8d5c44', '#724a37', '#503327'],
  brickSoot:  ['#6e4c3d', '#583b2f', '#3c2821'],
  concreteWall:  ['#9d988e', '#837f77', '#605d56'],
  concreteWallB: ['#8f8a81', '#78746c', '#58554f'],
  // ── 锈 / 铁皮 ──
  rustPanel:  ['#8a5333', '#704326', '#4f2d1a'],
  steelPanel: ['#666c6a', '#525856', '#3b403f'],
  // ── 玻璃 / 灯 ──
  glass:      ['#607274', '#48595b', '#334143'],
  glassDark:  ['#3d494a', '#2e3839', '#1f2728'],
  windowLit:  ['#ffcf88', '#f0a95a', '#bd7733'],
  lamp:       ['#ffe4ac', '#ffc070', '#dd8a38'],
  glow:       ['#ffd28c', '#ffb058', '#cf7828'],
  forge:      ['#ff9f42', '#df7428', '#a54a18'],
  // ── 金属 ──
  iron:       ['#5c6064', '#474b4f', '#303437'],
  ironDark:   ['#464a4e', '#34383c', '#24272a'],
  steel:      ['#94999d', '#777c80', '#55595d'],
  steelB:     ['#898e91', '#6d7275', '#4d5155'],
  tin:        ['#979d9d', '#7c8282', '#595e5e'],
  tinB:       ['#8d9393', '#747979', '#535858'],
  rust:       ['#a96541', '#8b4d2f', '#64351e'],
  rustB:      ['#9d5d3d', '#814529', '#5b2f1b'],
  rustDark:   ['#7f4931', '#653826', '#46251b'],
  copper:     ['#9d6d4d', '#7f5539', '#5b3b27'],
  // ── 木 ──
  wood:       ['#7d6145', '#614933', '#443121'],
  woodDark:   ['#594634', '#443425', '#2e2318'],
  woodPale:   ['#b09a76', '#947f5f', '#6a5a44'],
  plank:      ['#8c6c4a', '#70553a', '#513d29'],
  plankB:     ['#826546', '#685035', '#4a3826'],
  plankDark:  ['#5f4832', '#49371f', '#2f2416'],
  log:        ['#79603f', '#5f4b32', '#423425'],
  // ── 石 / 岩 ──
  stone:      ['#9a958c', '#7f7a72', '#5d5952'],
  stoneB:     ['#8e8980', '#746f67', '#54504a'],
  stoneDark:  ['#777269', '#5f5b53', '#443f39'],
  rock:       ['#a29c92', '#878177', '#615c54'],
  rockB:      ['#968f84', '#7b756b', '#575249'],
  rockPale:   ['#b4ada0', '#9a9386', '#736d62'],
  rockDark:   ['#807a70', '#676158', '#4a453e'],
  // ── 布 / 警示 / 杂物 ──
  canvas:     ['#cfc6ae', '#b3aa93', '#8b8371'],
  tarp:       ['#5d6b59', '#4a5645', '#364030'],
  red:        ['#a94a3b', '#8a382d', '#61261d'],
  yellow:     ['#c9a93d', '#a98b2b', '#7d651d'],
  hazard:     ['#d3b33f', '#ab8d28', '#7a6218'],
  hazardDark: ['#2f2c25', '#23211c', '#161410'],
  rubber:     ['#38393b', '#292a2c', '#1b1c1d'],
  // ── 枯草 / 死树 ──
  dryGrass:   ['#8b8b5d', '#70714b', '#4f5034'],
  dryWeed:    ['#9b9565', '#7d784f', '#585436'],
  deadwood:   ['#6b5b47', '#554737', '#392f24'],
  // ── 煤 / 废料 ──
  coal:       ['#343330', '#262523', '#181716'],
  ore:        ['#7d7569', '#635c53', '#463f38'],
  soot:       ['#3b3936', '#2c2a28', '#1d1c1b'],
  // ── 烟 / 汽 / 暗 ──
  smoke:      ['#cfd0cb', '#b7b8b3', '#999a95'],
  smokeDark:  ['#b6b7b2', '#9fa09b', '#878883'],
  steam:      ['#e0e3df', '#c9cdc9', '#abb1ad'],
  mist:       ['#babfba', '#a4aaa6', '#8a908c'],
  dark:       ['#2d2e2c', '#20211f', '#141513'],
};

// 描边色：大型结构用近黑的暖灰，小物件用同族深色
const lines = {
  rock: '#3a352e', rockB: '#3a352e', rockPale: '#463f36', rockDark: '#2a251f',
  stone: '#2c2924', stoneB: '#2c2924', stoneDark: '#201d19', brick: '#2c1c16', brickSoot: '#241812',
  concrete: '#2a2722', concreteB: '#282520', concreteDark: '#211f1b', concreteWall: '#2a2722', concreteWallB: '#262420',
  plank: '#2a2018', plankB: '#2a2018', plankDark: '#1c150f', log: '#241a12',
  wood: '#241a12', woodDark: '#18110b', woodPale: '#46382a',
  tin: '#2a2e2e', tinB: '#2a2e2e', tinRoof: '#282c2c', tinRoofB: '#282c2c',
  rust: '#381e14', rustB: '#381e14', rustDark: '#281410', rustPanel: '#381e14',
  iron: '#121214', ironDark: '#0d0d0f', steel: '#1a1a1c', steelB: '#1a1a1c', steelPanel: '#1e2020',
  copper: '#38200f', glass: '#243234', glassDark: '#182224',
  windowLit: '#a2541a', lamp: '#a2541a', glow: '#a2541a', forge: '#7e2a0e',
  canvas: '#5a5242', tarp: '#283024', red: '#481410', yellow: '#5a4612', hazard: '#5a4612', hazardDark: '#0d0c0a',
  rubber: '#0e0e0f',
  dryGrass: '#3a3a26', dryWeed: '#3c3a26', deadwood: '#1c1610',
  ore: '#2a2622', coal: '#0d0c0b', soot: '#0c0b0a',
  smoke: '#78786f', smokeDark: '#5a5a52', steam: '#8e928e', mist: '#8a8e8a', dark: '#0b0b0a',
  asphalt: '#3a3832', asphaltB: '#383630', gravel: '#403c34', dirt: '#3c3328', earth: '#443a2c',
  oil: '#141312', roadMark: '#463c20', shade: '#44422f',
  puddle: '#1c221f', puddleDeep: '#151a17',
  tile: '#252b2b', tileB: '#252b2b', ridge: '#1e2222', eave: '#262a2a',
};

export const MAT_NAMES = Object.keys(defs);
export const M = {};
MAT_NAMES.forEach((n, i) => { M[n] = i; });
export const LUT_N = MAT_NAMES.length;

function hex(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// ── HSL 小工具 ──
function rgb2hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}
function hsl2rgb([h, s, l]) {
  const f = (p, q, t) => {
    t = (t + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map(v => Math.round(v * 255));
}
// 投影色：色相朝蓝紫（约 223° ≈ 0.62）靠、抽掉一半饱和、压暗到 0.72 —— 暖调场景里影子要冷
function coolTone(c, hue = 0.62, sat = 0.5, lum = 0.72) {
  const [h, s, l] = rgb2hsl(c);
  let d = hue - h;
  if (d > 0.5) d -= 1; else if (d < -0.5) d += 1;
  const nh = ((h + d * 0.9) + 1) % 1;
  return hsl2rgb([nh, Math.min(1, s * sat + 0.04), Math.max(0.05, l * lum + 0.02)]);
}
const mix = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
const WATER_TINT = [76, 104, 96];

export const ROWS = 6;   // 0=亮 1=中 2=暗(背光) 3=描边 4=冷调(投影) 5=倒影
const data = new Uint8Array(LUT_N * ROWS * 4);
MAT_NAMES.forEach((name, i) => {
  const [l, m, sd] = defs[name].map(hex);
  const refl = mix(m.map(c => c * 0.55), WATER_TINT, 0.15);
  const rows = [l, m, sd, hex(lines[name] || LINE_DEFAULT), coolTone(sd), refl];
  rows.forEach((c, row) => {
    const o = (row * LUT_N + i) * 4;
    data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255;
  });
});

export const lutTexture = new THREE.DataTexture(data, LUT_N, ROWS, THREE.RGBAFormat);
lutTexture.minFilter = THREE.NearestFilter;
lutTexture.magFilter = THREE.NearestFilter;
lutTexture.needsUpdate = true;

export function rampHex(name, row) {
  const i = MAT_NAMES.indexOf(name);
  const o = (i + row * LUT_N) * 4;
  return '#' + [data[o], data[o + 1], data[o + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
}

export const HAZE1 = '#968d80';   // 近处烟霭（厂区的尘与煤烟）
export const HAZE2 = '#c6bcaa';   // 远处 / 逆光：更亮更淡
export const SKY = '#a89e8f';
