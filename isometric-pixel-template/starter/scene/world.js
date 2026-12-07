import { createWorld } from '../core/world.js';
import { palette } from '../theme/palette.js';
import { paintGround } from './terrain.js';

export function buildWorld() {
  return createWorld({ palette, paintGround });
}
