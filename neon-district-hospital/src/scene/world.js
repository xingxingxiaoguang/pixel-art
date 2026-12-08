import { createWorld } from '../core/world.js';
import { Kit } from '../core/kit.js';
import { palette } from '../theme/palette.js';
import { nightSurface, wetNight } from '../theme/atmosphere.js';
import { paintGround } from './terrain.js';
import { hospital } from './hospital.js';
import { district } from './district.js';
import { street } from './street.js';

export function buildWorld() {
  const world = createWorld({ palette, paintGround, surface: nightSurface() });
  const kit = new Kit();
  district(kit);
  hospital(kit);
  street(kit);
  world.addMesh(kit);
  world.groups = kit.groupNames;
  world.atmosphere = wetNight();
  world.bounds = [-260, 0, -226, 206, 158, 160];
  world.staticShadows = true; // Rain and beacons are post effects; the meshes don't move.
  return world;
}
