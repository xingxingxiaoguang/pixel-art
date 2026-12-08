import { F_NOLINE, F_EMIT } from '../core/kit.js';
import { M } from '../theme/palette.js';

export const NL = F_NOLINE, E = F_NOLINE | F_EMIT;
const glyphs = {
  A:'010/101/111/101/101', C:'111/100/100/100/111', D:'110/101/101/101/110',
  E:'111/100/110/100/111', G:'111/100/101/101/111', H:'101/101/111/101/101',
  I:'111/010/010/010/111', L:'100/100/100/100/111', M:'10001/11011/10101/10001/10001',
  N:'1001/1101/1011/1001/1001', O:'111/101/101/101/111', P:'110/101/110/100/100',
  R:'110/101/110/101/101', S:'111/100/111/001/111', T:'111/010/010/010/010',
  U:'101/101/101/101/111', Y:'101/101/010/010/010',
  '0':'111/101/101/101/111', '1':'010/110/010/010/111', '2':'111/001/111/100/111',
  '3':'111/001/111/001/111', '4':'101/101/111/001/001', '7':'111/001/010/010/010',
  '+':'000/010/111/010/000', '>':'100/010/001/010/100', ' ':'00/00/00/00/00',
};
export function face(k, axis, at, a0, a1, y0, y1, material, lift = .12) {
  return axis === 'z'
    ? k.wallZ(at, a0, a1, y0, y1, material, 1, lift)
    : k.wallX(at, -a1, -a0, y0, y1, material, 1, lift);
}
export function type(k, axis, at, a, y, text, s = 1, material = M.ice, lift = .2) {
  const saved = k.flags;
  k.f(E);
  for (const c of text) {
    const rows = glyphs[c]?.split('/');
    if (!rows) throw new Error(`缺少像素字形: ${c}`);
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '1') {
        face(k, axis, at, a+i*s, a+(i+1)*s, y+(4-j)*s, y+(5-j)*s, material, lift);
      }
    });
    a += (rows[0].length + 1) * s;
  }
  k.f(saved);
}
export function cross(k, axis, at, a, y, size, color) {
  const s = size / 3;
  k.f(E);
  face(k, axis, at, a+s, a+s*2, y, y+size, color, .18);
  face(k, axis, at, a, a+size, y+s, y+s*2, color, .192);
  k.f(0);
}
