import * as THREE from 'three';
import { ART } from '../config.js';

export function addLighting(scene, scale) {
  const light = ART.atmosphere;
  scene.add(new THREE.HemisphereLight(light.sky, light.ground, light.fill));
  const sun = new THREE.DirectionalLight(light.sun, light.key);
  sun.position.fromArray(ART.lightDir).multiplyScalar(scale);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const radius = 40 * scale;
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, bottom: -radius, top: radius, near: scale, far: 140 * scale });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.07 * scale;
  scene.add(sun);
}
