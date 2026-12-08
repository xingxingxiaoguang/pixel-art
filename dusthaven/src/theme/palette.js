import { createPalette } from '../core/palette.js';

// UV 材质保留自己的颜色。这一行只供模板的剪影、棱边和实例接缝取色。
export const { M, MAT_NAMES, LUT_N, lutTexture, rampHex } = createPalette({
  ink: ['#746f55', '#66694f', '#475343', '#3c493d', '#353d33'],
  sandstone: ['#a29473', '#918465', '#81745a', '#75684f', '#655b47'],
});
