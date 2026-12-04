// 动态：柳枝、酒旗、晾布、鸭子、飞鸟、蒸汽、波光、行船 —— 全部 8 步/秒 的帧动画
import { WATER_Y, CANAL } from './config.js';
import { M } from './palette.js';
import { L } from './layout.js';
import { Kit, mulberry32, F_EMIT, F_NOLINE, F_WATER } from './kit.js';
import { willowSprite, rack, ducks, birds, boat, peachSprite } from './props.js';
import { flagPos } from './buildings.js';

const K = () => new Kit();
const FR = (n, fn) => Array.from({ length: n }, (_, f) => { const k = K(); fn(k, f); return k; });

// ── 酒旗：竖幅，右缘随风摆 ──
function flagSprite(k, p, f) {
  const W = 6, H = 11, g = Array.from({ length: H }, () => Array(W).fill('.'));
  for (let j = 0; j < H; j++) {
    // 波从上往下传：越靠下越晚、幅度越大
    const wave = Math.round((Math.sin(j * 0.5 - f * Math.PI / 2) * 0.5 + 0.5) * (j > 7 ? 2 : j > 3 ? 1 : 0));
    const x1 = W - 1 - (j === 0 ? 2 : 0) - wave;
    for (let i = 0; i <= x1; i++) g[j][i] = i === 0 ? 'b' : (i === x1 || j === 0 || j === H - 1) ? 'b' : 'w';
  }
  // 「酒」字的笔画示意：三竖一点
  for (const [i, j] of [[2, 3], [2, 4], [2, 5], [2, 6], [4, 3], [4, 4], [4, 5], [4, 6], [4, 7], [3, 8]]) if (g[j][i] === 'w') g[j][i] = 'd';
  k.sprite(p.x, p.z, p.y - H, g.map(r => r.join('')), { b: M.indigo, w: M.cloth, d: M.indigo }, { bias: 0.35 });
}

// ── 桃树树冠（静态，但走精灵通道）──
export function peachCrowns(deco) { for (let i = 0; i < L.peach.length; i++) { const s = peachSprite(100 + i); deco.sprite(L.peach[i].x, L.peach[i].z, 5, s.rows, s.map, { bias: 0.3 }); } }

// ── 各类帧组 ──
export function buildFrames() {
  const fr = {};
  fr.willow = FR(4, (k, f) => { L.willows.forEach((w, i) => { const s = willowSprite(7 + i, f, 4, w.small); k.sprite(w.x, w.z, w.small ? 5 : 7, s.rows, s.map, { bias: 0.3 }); }); });
  fr.willowR = FR(4, (k, f) => { L.willows.forEach((w, i) => { if (w.z < 56 || w.z >= CANAL.z0) return; const s = willowSprite(7 + i, f, 4, w.small); k.sprite(w.x, w.z, w.small ? 5 : 7, s.rows, s.map, { bias: 0.3 }); }); }).map(k => k.reflect(WATER_Y));
  fr.rack = FR(2, (k, f) => rack(k, L.rack, f));
  fr.flag = FR(4, (k, f) => flagPos.forEach(p => flagSprite(k, p, f)));
  fr.duck = FR(2, (k, f) => ducks(k, f));
  fr.bird = FR(2, (k, f) => birds(k, f));
  fr.steam = FR(2, (k, f) => {
    const s = L.stalls[0];
    const rows = f ? ['.mm..', 'm..m.', '..m..', '.....'] : ['..m..', '.m.m.', 'm...m', '.m...'];
    k.sprite(s.x + s.w - 6, s.z + 4, 9, rows, { m: [M.mist, 0.6] }, { bias: 0.4 });
  });
  fr.ripple = FR(3, (k, f) => {
    k.id(1).f(F_WATER | F_EMIT | F_NOLINE);
    const rnd = mulberry32(42);
    for (let i = 0; i < 48; i++) {
      const x = CANAL.x0 + 20 + rnd() * (CANAL.x1 - CANAL.x0 - 40), z = CANAL.z0 + 16 + rnd() * (CANAL.z1 - CANAL.z0 - 19);   // 只在近岸半边，不压远岸倒影
      const len = 2 + Math.floor(rnd() * 5), phase = Math.floor(rnd() * 3);
      if ((i + f) % 3 !== phase) continue;    // 每条波光只在自己的一帧里出现
      k.sprite(x, z, WATER_Y + 0.3, ['c'.repeat(len)], { c: M.waterCrest }, { flags: F_WATER | F_EMIT | F_NOLINE, bias: 0.4 });
    }
  });
  return fr;
}

// ── 行船：沿 +x 每 8 px 一格前进，带倒影（船身以原点为中心，网格位置由更新器设置）──
export function buildMovingBoat() {
  const b = L.boats[0];
  const k = K();
  boat(k, -8, 0);
  return { kit: k, refl: k.reflect(WATER_Y), boat: b };
}
