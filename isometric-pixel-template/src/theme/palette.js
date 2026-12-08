import ramps from './ramps.json' with { type: 'json' };
import shopSign from './shop-sign.json' with { type: 'json' };
import { createPalette } from '../core/palette.js';
import { ART } from '../config.js';
import { coolShadow } from './cool-shadow.js';

const rows = Object.fromEntries(
  Object.entries(ramps).map(([name, colors]) => [
    name,
    ART.choices.shadow === 'cool' ? [...colors.slice(0, 4), coolShadow(colors[2])] : colors,
  ])
);
// 给字稿符号单独命名，调招牌漆色时仍保留其他物件的材质名字与编号。
const signPaints = Object.fromEntries(Object.entries(shopSign.colors).map(([ink, rgb]) => ['sign-' + ink, rgb]));
export const palette = createPalette({ ...rows, ...signPaints });
export const { M, MAT_NAMES, LUT_N, lutTexture, rampHex } = palette;
