import * as THREE from 'three';
import { ART } from '../config.js';

// 原生材质接受半球光与日光。Kit 使用同一日照方向，五个色阶由本主题另外绘制。
export function lightHarbour(world) {
  const a = ART.atmosphere;
  world.scene.add(new THREE.HemisphereLight(a.sky, a.bounce, a.ambient));
  const sun = new THREE.DirectionalLight(a.sun, a.intensity);
  sun.castShadow = true;
  world.scene.add(sun, sun.target);
  world.keyLight = sun;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0003;
}
