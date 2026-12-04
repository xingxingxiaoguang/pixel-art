// 调色板：烟雨江南 —— 冷调、低饱和、白墙黛瓦。
// 每个材质 = 亮 / 中 / 暗 三阶 + 描边 + 冷调投影 + 倒影（第 6 行）。
import * as THREE from 'three';

const LINE_DEFAULT = '#2b3138';

const defs = {
  // ── 地面 ──
  grass: ['#9fb57e', '#829c5e', '#5a7240'],
  grassB: ['#94aa72', '#769056', '#52683e'],
  earth:      ['#a9a08c', '#8d8471', '#6b6454'],
  dirt:       ['#9a8f7a', '#7e7462', '#5c5548'],
  moss:       ['#8f9d76', '#738560', '#51634a'],
  slab: ['#b6bcb5', '#9ba29b', '#757c78'],
  slabB:      ['#a7ada7', '#8d948f', '#696f6c'],
  slabJoint:  ['#8b918d', '#747a77', '#565c5b'],
  cobble:     ['#a4a89f', '#8a8f87', '#666c68'],
  brick:      ['#9aa0a0', '#7f8687', '#5e6567'],
  shade:      ['#6f7d64', '#6f7d64', '#6f7d64'],   // 树影 / 物体下的 blob 阴影（自发光取亮阶）
  // ── 水 ──
  water: ['#6f9598', '#527a80', '#385a62'],   // 亮阶 = 水面基色   // 波光
  waterDeep: ['#4a6a78', '#3a5866', '#28424f'],
  waterMist: ['#b8cccc', '#9db4b4', '#84a09f'],   // 水面烟霭：水色与烟色之间
  waterCrest: ['#93b2b0', '#7e9f9e', '#648484'],   // 深水 / 阴影 streak
  // ── 石 ──
  stone:      ['#b6b8b0', '#9a9d95', '#747871'],
  stoneB:     ['#acb0a9', '#90958e', '#6b7069'],
  stoneDark:  ['#7e847e', '#646a64', '#484d49'],
  // ── 墙 ──
  wall:       ['#f1eee6', '#dcdbd3', '#bcbdb7'],
  wallB:      ['#ebe8de', '#d5d4cc', '#b4b5af'],
  // ── 瓦 ──
  tile: ['#5f6d7a', '#475563', '#323d49'],
  tileB: ['#56646f', '#3f4c58', '#2b343e'],
  ridge: ['#7a8794', '#5f6c79', '#45515d'],
  eave:       ['#4c5660', '#3c4550', '#2b3138'],
  tileFar:    ['#9ea8b0', '#8a949c', '#767f88'],   // 预先混入雾色的远排瓦
  wallFar:    ['#dcddd7', '#c9cac4', '#b2b4ae'],
  // ── 木 ──
  wood:       ['#7d5e46', '#5f4434', '#422e24'],
  woodDark:   ['#5c4434', '#443026', '#2c1e1a'],
  woodPale:   ['#c2aa7a', '#a28c62', '#76644a'],
  lacquer:    ['#9a5238', '#7a3c2a', '#552418'],
  // ── 布 / 纸 ──
  indigo:     ['#46608a', '#354d74', '#223454'],
  indigoLight:['#7f94b4', '#667ca0', '#4a5c7e'],
  cloth:      ['#ece6d6', '#d2cbb8', '#aaa48f'],
  lantern:    ['#e8563c', '#c43a2c', '#8a221e'],
  lanternLit: ['#ffb46a', '#ff8e4a', '#e0602c'],
  paper:      ['#e6dcc4', '#cdc2a6', '#a69b80'],
  // ── 树 ──
  willow: ['#a4b55a', '#869a42', '#5a7030'],
  willowLight: ['#bccb72', '#9eb052', '#6e8438'],
  willowDark: ['#8aa050', '#6d863c', '#485c2a'],
  peach:      ['#f0aab8', '#d88298', '#aa5a70'],
  peachLight: ['#f8c6cf', '#e8a4b2', '#c07a8c'],
  leaf:       ['#7f9a5a', '#668048', '#445830'],
  trunk:      ['#5c4838', '#443328', '#2c201a'],
  bamboo:     ['#a8b470', '#8c9c58', '#647440'],
  // ── 人 / 动物 ──
  skin:       ['#e8c0a0', '#cc9c7c', '#9c7060'],
  hat:        ['#d8c090', '#b89c68', '#8a7248'],
  robeBlue:   ['#5a7098', '#44587e', '#2e3e5c'],
  robeWhite:  ['#eeeae0', '#d4cfc2', '#aca69a'],
  robeBrown:  ['#8a7058', '#6c5642', '#4a382c'],
  robeRed:    ['#b85048', '#963a34', '#66241e'],
  hair:       ['#3a3438', '#2a262a', '#1a161a'],
  duck:       ['#f2f2ea', '#d6d6cc', '#a6a69c'],
  duckDark:   ['#3a4048', '#2a3038', '#1a1e24'],
  beak:       ['#e8a050', '#cc8038', '#9a5c24'],
  bird:       ['#3c4048', '#2c3038', '#1c2024'],
  // ── 船 ──
  hull:       ['#6c5644', '#4e3c30', '#33261e'],
  hullLight:  ['#8a7058', '#6a5444', '#4a382c'],
  awning:     ['#3c4046', '#2c3036', '#1c2024'],
  awningB:    ['#4a4e54', '#383c42', '#24282c'],
  // ── 杂物 ──
  jar:        ['#8c7a66', '#6e5e4c', '#4c4034'],
  jarSeal:    ['#c8483a', '#a23228', '#6e1e18'],
  basket:     ['#c0a870', '#a08a58', '#74623c'],
  iron:       ['#5c5c62', '#44444a', '#2c2c32'],
  mist:       ['#dde3de', '#cbd3cd', '#b4beb8'],
  glow:       ['#ffe0a0', '#ffc070', '#f09040'],
  dark:       ['#34343a', '#26262c', '#18181c'],
};

// 描边色：大型结构用近黑的青灰，小物件用同族深色
const lines = {
  wall: '#3a4450', wallB: '#3a4450', wallFar: '#7a8288',
  tile: '#1e262e', tileB: '#1e262e', ridge: '#1e262e', eave: '#1a2028', tileFar: '#5a646e',
  water: '#2a3c46', waterCrest: '#3a5058', waterDeep: '#24343e',
  stone: '#343a3c', stoneB: '#343a3c', stoneDark: '#242a2a',
  slab: '#4a5052', slabB: '#4a5052', slabJoint: '#343a3c', cobble: '#4a5052', brick: '#3e4448',
  grass: '#3e4c34', grassB: '#3a4832', earth: '#4a4238', dirt: '#3e3830', moss: '#36442e',
  wood: '#2a1c18', woodDark: '#1c1210', woodPale: '#4a3c2c', lacquer: '#3a1410',
  lantern: '#5a1410', lanternLit: '#a8481c', indigo: '#1a2640', indigoLight: '#2e3c58', cloth: '#6c6454',
  paper: '#5c5040', willow: '#3c4c24', willowLight: '#4c5c2c', willowDark: '#2c3a1c',
  peach: '#6c3044', peachLight: '#8a4858', leaf: '#28381c', trunk: '#1c1410', bamboo: '#3a4a28',
  skin: '#6c4a3c', hat: '#5c4a2c', robeBlue: '#1c2438', robeWhite: '#6c685c', robeBrown: '#2c2018', robeRed: '#3a1210',
  hair: '#0c0a0c', duck: '#6c6c64', duckDark: '#0c1014', beak: '#6c3c14', bird: '#0c0e12',
  hull: '#1c1410', hullLight: '#2c2018', awning: '#0e1014', awningB: '#14161a',
  jar: '#2c241c', jarSeal: '#4a100c', basket: '#4a3c24', iron: '#141418', mist: '#9aa8a2', glow: '#a8541c', dark: '#0c0c10',
  shade: '#4c5844',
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
// 阴影色：色相朝青蓝（约 215° ≈ 0.6）靠、抽掉一半饱和、略压暗。
// 烟雨天的投影不该太黑，所以只压到 0.78
function coolTone(c, hue = 0.6, sat = 0.42, lum = 0.78) {
  const [h, s, l] = rgb2hsl(c);
  let d = hue - h;
  if (d > 0.5) d -= 1; else if (d < -0.5) d += 1;
  const nh = ((h + d * 0.9) + 1) % 1;
  return hsl2rgb([nh, Math.min(1, s * sat + 0.04), Math.max(0.05, l * lum + 0.02)]);
}
const mix = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
const WATER_TINT = [82, 122, 128];   // = water 中阶，倒影往水色靠

export const ROWS = 6;   // 0=亮 1=中 2=暗(背光) 3=描边 4=冷调(投影) 5=倒影
const data = new Uint8Array(LUT_N * ROWS * 4);
MAT_NAMES.forEach((name, i) => {
  const [l, m, sd] = defs[name].map(hex);
  const refl = mix(m.map(c => c * 0.55), WATER_TINT, 0.15);   // 倒影 = 自己的中阶压暗 40%，再偏一点水色 —— 认得出是什么东西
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
  const o = (row * LUT_N + i) * 4;
  return '#' + [data[o], data[o + 1], data[o + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
}

export const HAZE1 = '#c6cfcb';   // 近处烟霭（灰绿）
export const HAZE2 = '#e2e6e0';   // 远处 / 高空：更亮更淡
export const SKY = '#d3dad4';
