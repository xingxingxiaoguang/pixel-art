// 调色板：矿村 —— 暖调赭石、锈铁、松绿；午后的山谷，影子偏冷。
// 每个材质 = 亮 / 中 / 暗 三阶 + 描边 + 冷调投影 + 倒影（第 6 行，本场景没有水面，保留给管线）。
import * as THREE from 'three';

const LINE_DEFAULT = '#2e2620';

const defs = {
  // ── 地面 ──
  grass:      ['#a7a86a', '#8a8d54', '#5f6540'],
  grassB:     ['#9ca062', '#80864e', '#585e3a'],
  earth:      ['#b39c78', '#96825f', '#6c5d47'],
  dirt:       ['#a48e6c', '#88745a', '#60503e'],
  gravel:     ['#a8a094', '#8b857b', '#655f57'],
  road:       ['#cdb997', '#b29d7c', '#857258'],
  roadDark:   ['#a89472', '#8c7a5e', '#665844'],
  rut:        ['#94815f', '#7a6a4e', '#554836'],
  shade:      ['#6a644e', '#6a644e', '#6a644e'],   // 物体脚下的 blob 阴影（自发光取亮阶）
  // ── 水（着色器要求 water / waterDeep 相邻；这里只给水槽用）──
  water:      ['#6a8a90', '#4e6c74', '#38505a'],
  waterDeep:  ['#3e5662', '#30454f', '#22343c'],
  // ── 岩石 ──
  rock:       ['#b3a48c', '#968870', '#6e6352'],
  rockB:      ['#a7977c', '#8a7c66', '#645a4a'],
  rockPale:   ['#c5b69a', '#a89a80', '#7c7160'],
  rockDark:   ['#8b7f6c', '#6f665a', '#4f483e'],
  // ── 石 / 砖 ──
  stone:      ['#aaa294', '#8e877b', '#69635a'],
  stoneB:     ['#a0988a', '#857f74', '#615b53'],
  stoneDark:  ['#7e7870', '#645f58', '#4a4640'],
  brick:      ['#a86a4e', '#8a5640', '#623e30'],
  // ── 木 ──
  wood:       ['#8f6b45', '#715436', '#4f3a27'],
  woodDark:   ['#5e4430', '#473325', '#30231a'],
  woodPale:   ['#c4a878', '#a38a60', '#76604a'],
  plank:      ['#a37c52', '#85623f', '#5f4631'],
  plankB:     ['#96704a', '#795a3b', '#56402d'],
  plankDark:  ['#6e5238', '#55402c', '#3a2c20'],
  log:        ['#8a6a48', '#6d5237', '#4d3a27'],
  // ── 金属 ──
  iron:       ['#6c6e72', '#525459', '#37393d'],
  ironDark:   ['#4c4e52', '#383a3e', '#26282c'],
  steel:      ['#9c9ea2', '#7e8084', '#5c5e62'],
  tin:        ['#9ea4a4', '#828888', '#5e6364'],
  tinB:       ['#949a9a', '#787e7e', '#565b5c'],
  rust:       ['#b86c3e', '#985430', '#6e3c22'],
  rustB:      ['#aa6238', '#8c4a2a', '#64351f'],
  rustDark:   ['#8a4e30', '#6e3b26', '#4e2a1b'],
  copper:     ['#b87448', '#96582f', '#6c3f22'],
  // ── 玻璃 / 灯 ──
  glass:      ['#8aa4ac', '#6d8790', '#4e646d'],
  windowLit:  ['#ffd48a', '#ffb060', '#d08040'],
  lamp:       ['#ffe8b0', '#ffc878', '#f09440'],
  glow:       ['#ffd890', '#ffb860', '#e08030'],
  forge:      ['#ffb050', '#ff8030', '#c0501c'],
  // ── 布 / 杂物 ──
  canvas:     ['#d8cdb4', '#bcb096', '#948a74'],
  tarp:       ['#6c7c5c', '#576649', '#404c37'],
  red:        ['#b8483a', '#96382e', '#6b2620'],
  yellow:     ['#d8b040', '#b8942c', '#8a6c1e'],
  // ── 树 ──
  pine:       ['#4e6a44', '#3f5a38', '#2c4229'],
  pineLight:  ['#6c8858', '#587446', '#405633'],
  pineDark:   ['#3c5438', '#2f4530', '#223422'],
  trunk:      ['#5c4634', '#463428', '#2e231b'],
  // ── 矿石 ──
  ore:        ['#8e8070', '#726455', '#514840'],
  coal:       ['#3c3a38', '#2c2a28', '#1d1b1a'],
  gold:       ['#d8a840', '#b8882c', '#8a6420'],
  // ── 人 ──
  skin:       ['#e8c0a0', '#cc9c7c', '#9c7060'],
  helmet:     ['#d8b040', '#b8942c', '#8a6c1e'],
  overall:    ['#4c5e7c', '#3c4c66', '#2c384e'],
  shirt:      ['#c8bca0', '#a89e86', '#827a68'],
  coat:       ['#6a5a48', '#544638', '#3c3028'],
  boots:      ['#3c342c', '#2c2620', '#1c1814'],
  // ── 烟 / 尘 / 暗 ──
  smoke:      ['#ddd7cb', '#c9c2b5', '#aba498'],
  smokeDark:  ['#c3bcae', '#aea799', '#968f83'],
  mist:       ['#d8cfbd', '#c6bda9', '#aaa392'],
  dark:       ['#34302c', '#262320', '#181614'],
};

// 描边色：大型结构用近黑的暖灰，小物件用同族深色
const lines = {
  rock: '#3e362e', rockB: '#3e362e', rockPale: '#4a4034', rockDark: '#2c2622',
  stone: '#2e2a26', stoneB: '#2e2a26', stoneDark: '#22201c', brick: '#2e1c16',
  plank: '#2c221a', plankB: '#2c221a', plankDark: '#1e1612', log: '#261c14',
  wood: '#261a12', woodDark: '#1a110c', woodPale: '#4a3a28',
  tin: '#2c3030', tinB: '#2c3030', rust: '#3a2016', rustB: '#3a2016', rustDark: '#2a1610',
  iron: '#141416', ironDark: '#0e0e10', steel: '#1c1c1e', copper: '#3a2010',
  glass: '#26343a', windowLit: '#a8581c', lamp: '#a8581c', glow: '#a8581c', forge: '#802c10',
  canvas: '#5c5242', tarp: '#2a3224', red: '#4a1410', yellow: '#5c4812',
  pine: '#1c2a1a', pineLight: '#263622', pineDark: '#141e14', trunk: '#1c1410',
  ore: '#2c2824', coal: '#0e0d0c', gold: '#5c4410',
  skin: '#6c4a3c', helmet: '#5c4812', overall: '#1a2232', shirt: '#5c5444', coat: '#241c16', boots: '#0c0a08',
  smoke: '#7c786e', smokeDark: '#5c5850', mist: '#8a8478', dark: '#0c0b0a',
  grass: '#3e4428', grassB: '#3a4026', earth: '#4a3e2e', dirt: '#3e3428', gravel: '#423c36',
  road: '#4a3e2e', roadDark: '#3e3428', rut: '#2e2620', shade: '#46422e',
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
const WATER_TINT = [78, 108, 116];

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
  const o = (row * LUT_N + i) * 4;
  return '#' + [data[o], data[o + 1], data[o + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
}

export const HAZE1 = '#c9bfa9';   // 近处烟霭（山谷里的尘）
export const HAZE2 = '#e4dbc6';   // 远处 / 逆光：更亮更淡
export const SKY = '#d3c9b4';
