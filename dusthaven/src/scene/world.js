import * as THREE from 'three';
import { ART } from '../config.js';
import { createWorld } from '../core/world.js';
import { F_GROUND_CONTACT } from '../core/shaders.js';
import { addLighting } from '../theme/lighting.js';
import { M } from '../theme/palette.js';
import { createAsset } from './assets.js';
import { createDefaultMap } from './map.js';
import { Surroundings } from './surroundings.js';

export function buildWorld({ map = createDefaultMap(), actors = [] } = {}) {
  const world = createWorld();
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
    const flags = ART.outline?.groundContact?.assets?.includes(record.asset) ? F_GROUND_CONTACT : 0;
    village.add(world.addModel(model, { id: record.asset === 'approach' ? 0 : i + 1, ramp, flags }));
  }
  for (const [i, actor] of actors.entries())
    village.add(world.addModel(actor, { id: map.objects.length + i + 1, ramp: M.ink }));
  world.scene.add(village);
  addLighting(world.scene, scale);
  world.updaters = [t => surroundings.animate(t)];
  return world;
}
