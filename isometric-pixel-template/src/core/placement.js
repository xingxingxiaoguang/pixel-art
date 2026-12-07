import * as THREE from 'three';
import { G, V } from '../config.js';

// at 是 Kit 网格落点，pivot 是源模型内部的枢轴，unitsPerUnit 是每源单位对应的世界单位。
// 先将枢轴平移到局部原点，再整体变换，可保留子网格自己的摆放与共享几何。
export function placeModel(model, at, { pivot = [0, 0, 0], unitsPerUnit = 1, yaw = 0 } = {}) {
  if (!(Number.isFinite(unitsPerUnit) && unitsPerUnit > 0)) throw new RangeError('Invalid model scale');
  const anchor = new THREE.Group(),
    offset = new THREE.Group();
  anchor.position.set(at[0] * G, at[1] * V, at[2] * G);
  anchor.rotation.y = yaw;
  anchor.scale.setScalar(unitsPerUnit);
  offset.position.fromArray(pivot).negate();
  offset.add(model);
  anchor.add(offset);
  return anchor;
}
