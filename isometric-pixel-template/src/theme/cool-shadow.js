// 废土模板的冷投影配方。仅改 LUT 的投影行，材质索引与笔触不变。
import * as THREE from 'three';
export function coolShadow(dark) {
  const color = new THREE.Color().setHex(parseInt(dark.slice(1), 16), THREE.LinearSRGBColorSpace);
  const { h, s, l } = color.getHSL({});
  const delta = THREE.MathUtils.euclideanModulo(0.62 - h + 0.5, 1) - 0.5;
  color.setHSL(h + delta * 0.9, s * 0.5 + 0.03, Math.max(0.05, l * 0.7 + 0.01));
  return '#' + color.getHexString(THREE.LinearSRGBColorSpace);
}
