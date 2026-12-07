import data from './models/winch.gltf';
import { loadRigidModel } from '../core/load-model.js';
import { placeModel } from '../core/placement.js';
import { M } from '../theme/palette.js';

export async function addWinch(world, at, unitsPerUnit, id) {
  const model = await loadRigidModel(data);
  model.traverse((part) => {
    if (part.isMesh) part.castShadow = part.receiveShadow = true;
  });
  // 底板长 2.4 米，底脚中心偏离原点 45 厘米。先量尺寸与枢轴，再调光和线色。
  return world.addModel(placeModel(model, at, { pivot: [0.45, 0, 0], unitsPerUnit }), { id, ramp: M.beam });
}
