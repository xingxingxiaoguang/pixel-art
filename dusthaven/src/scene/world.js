import * as THREE from 'three';
import { ART } from '../config.js';
import { createWorld } from '../core/world.js';
import { addLighting } from '../theme/lighting.js';
import { M } from '../theme/palette.js';
import { createAsset } from './assets.js';
import { createDefaultMap } from './map.js';
import { Surroundings } from './surroundings.js';

export function buildWorld() {
  const world = createWorld();
  const map = createDefaultMap();
  const scale = ART.scene.pixelsPerMeter;
  const village = new THREE.Group();
  village.name = map.name;
  village.scale.setScalar(scale);
  const surroundings = new Surroundings(map);
  village.add(world.addModel(surroundings.root));
  for (const [i, record] of map.objects.entries()) {
    const model = createAsset(record.asset);
    model.name = record.uid;
    model.position.set(record.x, 0, record.z);
    model.rotation.y = THREE.MathUtils.degToRad(record.rotation);
    const ramp = record.asset === 'rocks' ? M.sandstone : M.ink;
    village.add(world.addModel(model, { id: i + 1, ramp }));
  }
  world.scene.add(village);
  addLighting(world.scene, scale);
  world.updaters = [t => surroundings.animate(t)];
  return world;
}
