import ramps from './ramps.json' with { type: 'json' };
import { createPalette } from '../core/palette.js';
import { ART } from '../config.js';
import { coolShadow } from './cool-shadow.js';

const rows = Object.fromEntries(
  Object.entries(ramps).map(([name, colors]) => [
    name,
    ART.choices.shadow === 'cool' ? [...colors.slice(0, 4), coolShadow(colors[2])] : colors,
  ])
);
export const palette = createPalette(rows);
export const { M, MAT_NAMES, LUT_N, lutTexture, rampHex } = palette;
