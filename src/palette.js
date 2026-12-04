// 调色板：每个材质 = 亮 / 中 / 暗 三阶 + 一条描边色。
// 光照只在这三阶里选，描边与高光也只取自这张表，所以最终画面不会出界色。
import * as THREE from 'three';

const LINE_DEFAULT = '#2c1c24';

const defs = {
  // ── 地面 ──
  sand:       ['#e9bc78', '#d79f5e', '#b27450'],
  sandLight:  ['#f3cc8c', '#e3b06c', '#bd8356'],
  sandDark:   ['#dbae6c', '#c78f54', '#a06848'],
  dirt:       ['#cf9c66', '#b68152', '#8e5c44'],
  dirtDark:   ['#b98456', '#9c6a48', '#784a3c'],
  cracked:    ['#cfa278', '#b38560', '#8a5e4e'],
  crackLine:  ['#a8795a', '#8c5f4c', '#6c4640'],
  concrete:   ['#d6c8ae', '#b7a892', '#8c7c72'],
  concreteB:  ['#c9b99e', '#aa9a86', '#80706a'],
  joint:      ['#a89480', '#8e7a6a', '#6c5a54'],
  soil:       ['#a8704a', '#8c583c', '#663e34'],
  soilDark:   ['#8e5c40', '#744634', '#54322e'],
  yard:       ['#dcab70', '#c89258', '#a06a4a'],
  road:       ['#f3d6a2', '#e2bc86', '#b88a64'],
  glowGround: ['#ffcf7a', '#f0a858', '#c87a4c'],
  glowDim:    ['#f2c684', '#dcae6c', '#b8845c'],

  // ── 岩石 ──
  rock:       ['#cf8a60', '#ad6648', '#7f483e'],
  rockB:      ['#b97050', '#96523f', '#6c3a38'],
  rockPale:   ['#e0a878', '#c08860', '#92604c'],
  stone:      ['#b8a898', '#98887c', '#6e6060'],

  // ── 金属 ──
  rust:       ['#cf6e40', '#a8502f', '#783830'],
  rustDark:   ['#a85438', '#843c2e', '#5c2a2c'],
  sheet:      ['#e0d0b4', '#bcab94', '#8a7a70'],
  sheetDark:  ['#c0ae98', '#9e8c7a', '#70605c'],
  teal:       ['#74b4a2', '#4c8c86', '#346272'],
  tealDark:   ['#4e9088', '#38706e', '#28505c'],
  iron:       ['#7c6c6c', '#5c4e54', '#40343c'],

  // ── 木 ──
  wood:       ['#c08850', '#9a663e', '#6e4434'],
  woodDark:   ['#94623f', '#724832', '#4e2e2c'],
  woodPale:   ['#d8a870', '#b88654', '#8a5e42'],

  // ── 布 ──
  canvas:     ['#f2e0b8', '#d8bc90', '#a8886a'],
  canvasDark: ['#d8c49c', '#b89c78', '#8c7258'],
  red:        ['#dc6248', '#b6463e', '#80303a'],
  yellow:     ['#f2bc4c', '#d6923a', '#a2643a'],
  tealCloth:  ['#7cc0b0', '#529890', '#386c78'],

  // ── 杂物 ──
  sandbag:    ['#d8bc8c', '#b6986a', '#887250'],
  rubber:     ['#5e4e50', '#44383e', '#2e222a'],
  bone:       ['#f6ecd4', '#dacaae', '#a89686'],
  cactus:     ['#94b464', '#628c52', '#3e604a'],
  cactusDark: ['#78a058', '#527a4a', '#365444'],
  bush:       ['#cda654', '#a47e42', '#78583a'],
  water:      ['#80ccc4', '#50a0a2', '#3a7282'],
  glass:      ['#64727e', '#46525e', '#303444'],
  dark:       ['#4a3a40', '#382c34', '#2a2028'],

  // ── 远景（预先混入浮尘色，靠调色板做空气透视）──
  mesaFar:    ['#f0cf9e', '#e2b88a', '#cfa07a'],
  mesaFarB:   ['#e8c290', '#d8a87c', '#c0906c'],
  sandFar:    ['#f2d09c', '#e6bc88', '#cfa074'],

  // ── 自发光 ──
  fire:       ['#ffe07c', '#ffa040', '#e45c2c'],
  fireCore:   ['#fff4c0', '#ffe07c', '#ffc050'],
  lamp:       ['#fff0a8', '#ffe07c', '#f0b050'],
  crystal:    ['#b4f8e8', '#74dccc', '#48b0b4'],
  windowLit:  ['#ffd98a', '#f0b060', '#c88048'],
  glowTeal:   ['#b8f8e8', '#8ce8d8', '#5cc8c4'],
  // ── 空中的浮尘（尘带 / 尘团用）──
  dust:       ['#f6d9ac', '#e8c193', '#cfa98a'],
  dustLight:  ['#fceac6', '#f2d3a4', '#dcb894'],
  sandWisp:   ['#f7ddaa', '#e9c08c', '#c9996d'],
  glowTealDim:['#dcd29c', '#bcb086', '#94886a'],   // 沙地被青色光映亮的外圈
  glowTealIn: ['#a8e0c8', '#84c0ac', '#5c9488'],   // 内圈
  dustDark:   ['#e8c69c', '#d6ad80', '#b8936c'],   // 尘团底部
};

// 描边色：大型结构用近黑暖色，小物件用略浅的同族深色，避免糊成一团
const lines = {
  road: '#7c5440', sandbag: '#6c5440', cactus: '#2c3c34', cactusDark: '#2c3c34', bush: '#5c4028',
  canvas: '#7c6048', canvasDark: '#6c5440', wood: '#44282a', woodPale: '#5c3a2c',
  bone: '#80706a', rock: '#54302e', rockB: '#44282c', rockPale: '#6c4034', stone: '#4c4044',
  sheet: '#5c4c4c', sheetDark: '#4c3c40', teal: '#1e3c48', tealDark: '#1c3440',
  water: '#28505c', rubber: '#1c141c', crystal: '#2c8c94', fire: '#a83c1c', fireCore: '#e08030',
  lamp: '#c88030', windowLit: '#a86028', glowGround: '#c87a4c', red: '#4c1c28', yellow: '#6c3c20',
  tealCloth: '#24484c', iron: '#2a2028',
};

export const MAT_NAMES = Object.keys(defs);
export const M = {};
MAT_NAMES.forEach((n, i) => { M[n] = i; });
export const LUT_N = MAT_NAMES.length;

function hex(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// ── HSL 小工具：用来生成“冷调投射阴影”色（暗部偏蓝紫，亮部偏暖）──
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
// 冷调阴影：色相朝蓝紫（约 250°）靠、略加饱和、压暗
function coolTone(c) {
  const [h, s, l] = rgb2hsl(c);
  // 沿色环“短边”朝蓝紫（250° ≈ 0.694）靠，避免绕经绿色
  let d = 0.80 - h;
  if (d > 0.5) d -= 1; else if (d < -0.5) d += 1;
  const nh = ((h + d * 0.9) + 1) % 1;
  return hsl2rgb([nh, Math.min(1, s * 0.50 + 0.03), Math.max(0.05, l * 0.70 + 0.01)]);
}

const ROWS = 5;   // 0=亮 1=中 2=暗(背光) 3=描边 4=冷调(投射阴影)
const data = new Uint8Array(LUT_N * ROWS * 4);
MAT_NAMES.forEach((name, i) => {
  const [l, m, sd] = defs[name].map(hex);
  const rows = [l, m, sd, hex(lines[name] || LINE_DEFAULT), coolTone(sd)];
  rows.forEach((c, row) => {
    const o = (row * LUT_N + i) * 4;
    data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255;
  });
});

// 行 0=亮 1=中 2=暗 3=描边 4=冷调阴影
export const lutTexture = new THREE.DataTexture(data, LUT_N, ROWS, THREE.RGBAFormat);
lutTexture.minFilter = THREE.NearestFilter;
lutTexture.magFilter = THREE.NearestFilter;
lutTexture.needsUpdate = true;

export function rampHex(name, row) {
  const i = MAT_NAMES.indexOf(name);
  const o = (row * LUT_N + i) * 4;
  return '#' + [data[o], data[o + 1], data[o + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
}

export const HAZE1 = '#e6b87c';   // 近处浮尘（比画面主色略灰，压对比）
export const HAZE2 = '#f4d6a8';   // 逆光方向 / 高空：更亮更浅
