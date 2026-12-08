import { F_NOLINE } from '../core/kit.js';
import { glyphRuns, layoutGlyphs } from '../core/glyphs.js';
import { M } from '../theme/palette.js';
import sign from '../theme/shop-sign.json' with { type: 'json' };

// 牌匾固定在铺面朝路的一侧。涂漆笔画和板面同向，都随建筑被遮挡。
function fascia(k, center, z, bottom) {
  const layout = layoutGlyphs(sign, sign.text);
  const left = center - Math.floor(layout.width / 2);
  const top = bottom + 2 + layout.height;
  k.box(left - 2, z - 1, layout.width + 4, 1, bottom, layout.height + 4, M.navy);
  const flags = k.flags;
  k.f(flags | F_NOLINE);
  for (const { x, y, width, ink } of glyphRuns(layout)) {
    if (!Object.hasOwn(sign.colors, ink)) throw new Error(`招牌笔触 ${ink} 缺少漆色`);
    k.wallZ(z, left + x, left + x + width, top - y - 1, top - y, M['sign-' + ink], 1, 0.2);
  }
  k.f(flags);
}

export function clothShop(k, x, z, floor) {
  const width = 30, depth = 17, front = z + depth;
  k.box(x - 1, z - 1, width + 2, depth + 5, floor - 1, 2, M.gravel);
  // 侧门通往库房，临街一侧留作敞开的售布窗口。
  k.box(x, z, width, depth - 4, floor + 1, 17, M.plaster);
  k.wallWithOpenings('x', x + width, z, front - 4, floor + 1, 17, M.plaster, [
    { kind: 'door', at: z + 3, w: 7, h: 13, fill: M.enamel, frame: M.timber },
  ]);
  k.wallZ(front - 4, x + 2, x + width - 2, floor + 4, floor + 17, M.beam);
  for (const dx of [0, width - 2]) k.box(x + dx, front - 1, 2, 2, floor + 1, 19, M.timber);
  k.shed(x - 1, z - 1, width + 2, depth + 3, floor + 18, 6, 6, 2, 2, M.enamel);
  for (const dx of [8, 21])
    k.shed(x + dx, z - 1, 1, depth + 3, floor + 18, 6.6, 6.6, 2.6, 2.6, M.enamel);

  k.box(x + 2, front - 3, width - 4, 5, floor + 1, 5, M.timber);
  k.box(x + 1, front - 3, width - 2, 6, floor + 6, 1, M.beam);
  // 一幅布样从台面搭下来，柜台从街上也能认出。
  k.flat(x + 4, front, 7, 3, floor + 7, M.canvas);
  k.wallZ(front + 3, x + 4, x + 11, floor + 2, floor + 7, M.canvas);
  for (const [i, paint] of [M.canvas, M.paper, M.paint].entries()) {
    const cx = x + 5 + i * 6;
    k.cylZ(front - 2.5, front + 1.8, cx, floor + 9, 2, 8, paint);
  }
  fascia(k, x + width / 2, front + 2, floor + 15);
}
