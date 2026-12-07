import { createWorld } from '../core/world.js';
import { paintGround } from './terrain.js';

export function buildWorld() {
  return createWorld(paintGround);
}
