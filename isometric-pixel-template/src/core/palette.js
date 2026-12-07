import * as THREE from 'three';

// 单色填满五行。显式色阶依次对应亮、中、暗、描边、投影。
export function createPalette(materials) {
  const MAT_NAMES = Object.keys(materials), LUT_N = Math.max(1, MAT_NAMES.length);
  if (LUT_N > 256) throw new RangeError('材质索引超过 8 位范围');
  const M = Object.fromEntries(MAT_NAMES.map((name, i) => [name, i]));
  const data = new Uint8Array(LUT_N * 5 * 4).fill(255);
  function rampHex(name, row) {
    const value = materials[name];
    return Array.isArray(value) ? value[row] : value;
  }
  for (const name of MAT_NAMES) for (let row = 0; row < 5; row++) {
    const hex = rampHex(name, row);
    if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`材质 ${name} 第 ${row} 阶需要 #RRGGBB`);
    const rgb = parseInt(hex.slice(1), 16);
    data.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255], (row * LUT_N + M[name]) * 4);
  }
  const lutTexture = new THREE.DataTexture(data, LUT_N, 5);
  lutTexture.needsUpdate = true;
  return { M, MAT_NAMES, LUT_N, lutTexture, rampHex };
}
