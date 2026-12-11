import { createPalette } from '../core/palette.js';

// UV 材质保留自己的颜色。这一行只供模板的剪影、棱边和实例接缝取色。
export const { M, MAT_NAMES, LUT_N, lutTexture, rampHex } = createPalette({
  ink: ['#80604c', '#76534e', '#54414d', '#4b3545', '#3b2e3e'],
  sandstone: ['#bc8a66', '#a4745e', '#976a57', '#82594f', '#714c49'],
});
