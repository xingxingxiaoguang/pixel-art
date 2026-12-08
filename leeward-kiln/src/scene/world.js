import { createWorld } from '../core/world.js';
import { Kit } from '../core/kit.js';
import { palette } from '../theme/palette.js';
import { desertAir, basinSurface } from '../theme/horizon.js';
import { paintGround } from './terrain.js';
import { hall, chimney, tower } from './hall.js';
import { rotaryKiln, cyclone, conveyor } from './kiln.js';
import { yard } from './yard.js';
import { workshopDamage, gearGrave } from './damage.js';
import { mountainBasin } from './ranges.js';
import { escarpment } from './escarpment.js';
import { wind } from './wind.js';

export function buildWorld() {
  const world=createWorld({palette,paintGround,surface:basinSurface});
  const k=new Kit();
  for(const draw of [hall,chimney,tower,conveyor,rotaryKiln,yard,workshopDamage,gearGrave]) k.group(draw);
  k.group(()=>cyclone(k,77,-53));
  k.group(()=>cyclone(k,99,-53,.8));
  world.updaters=wind(world,k);
  world.addMesh(k);
  mountainBasin(world);
  escarpment(world);
  world.bounds=[-318,-2,-330,224,125,178];
  world.atmosphere=desertAir();
  return world;
}
