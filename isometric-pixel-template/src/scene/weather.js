import * as THREE from 'three';
import { placeModel } from '../core/placement.js';
import { Kit, F_NOLINE } from '../core/kit.js';
import { G, V } from '../config.js';
import { chimneyTop } from './buildings.js';
import { M } from '../theme/palette.js';

export function harbourWeather(world) {
  // 靠杆端在每个姿态中固定，旗尾的高度、覆盖度单独绘制。
  const flags = [-1, 0, 1].map((lift) => {
    const flag = new Kit().f(F_NOLINE);
    const fold = [-2.5, 0.5, 2.5];
    flag.ribbon([0, 0, 0], fold, 3, M.oxide);
    flag.ribbon(fold, [-5.5, 2 * lift, 5.5], 2.7, M.paint, 1, 0.52);
    const cloth = world.addMesh(flag, false);
    cloth.position.set(48 * G, 69 * V, -37 * G);
    return cloth;
  });
  const puffs = [];
  for (let i = 0; i < 3; i++) {
    const geometry = new THREE.IcosahedronGeometry(2.1);
    const material = new THREE.MeshBasicMaterial({
      color: '#f7edda',
      transparent: true,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    world.addModel(placeModel(mesh, chimneyTop), { flags: 2 });
    puffs.push(mesh);
  }
  return (step, seconds) => {
    // 旗布换手画姿态；烟沿连续时间采样。二者回拨时都直接从绝对时间重建。
    const pose = [0, 1, 2, 1][Math.floor(step * 2) % 4];
    flags.forEach((cloth, i) => {
      cloth.visible = i === pose;
    });
    puffs.forEach((puff, i) => {
      const f = (seconds / 2 + i / 3) % 1;
      puff.position.set(-7 * f, 12 * f, 0);
      puff.scale.setScalar(0.4 + 1.4 * f);
      puff.material.opacity = 0.44 * Math.sin(Math.PI * f);
    });
  };
}
