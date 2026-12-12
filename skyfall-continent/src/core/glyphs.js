// 字样左上角是 (0, 0)，每个字符可以有自己的宽度。点表示透底，
// 其他印刷 ASCII 符号由作品映射到颜色、材质或其他笔触。
export function layoutGlyphs(face, text, gap = face?.gap ?? 0) {
  if (!face || typeof face !== 'object' || Array.isArray(face)) throw new Error('字稿需要是包含 height 和 glyphs 的对象');
  const { height, glyphs } = face;
  if (!Number.isSafeInteger(height) || height < 1) throw new Error('height 需要正整数行数');
  if (!Number.isSafeInteger(gap) || gap < 0) throw new Error('gap 需要非负整数格数');
  if (!glyphs || typeof glyphs !== 'object' || Array.isArray(glyphs)) throw new Error('需要 glyphs 字形表');
  if (typeof text !== 'string' || !text.length || /[\r\n]/.test(text)) throw new Error('请输入一行非空文字');

  const characters = [...text];
  const used = new Set(characters);
  const missing = [...used].filter(key => !Object.hasOwn(glyphs, key));
  if (missing.length) throw new Error('请补画字形 ' + missing.map(key => JSON.stringify(key)).join('、'));
  for (const key of used) {
    const rows = glyphs[key];
    if (!Array.isArray(rows) || rows.length !== height) throw new Error(`字形 ${key} 应有 ${height} 行`);
    for (const [i, row] of rows.entries()) {
      if (typeof row !== 'string' || !/^[!-~]+$/.test(row) || row.length !== rows[0].length)
        throw new Error(`字形 ${key} 第 ${i + 1} 行需要与首行等宽，用 . 留空，用可见 ASCII 符号落笔`);
    }
  }
  const space = '.'.repeat(gap);
  const rows = Array.from({ length: height }, (_, y) => characters.map(key => glyphs[key][y]).join(space));
  return { width: rows[0].length, height, rows };
}

// 同一行相连的同色格只需一笔，可画成 Canvas 矩形或墙面上的一块 Kit 几何。
export function* glyphRuns({ rows }) {
  for (const [y, row] of rows.entries()) {
    for (const match of row.matchAll(/([^.])\1*/g))
      yield { x: match.index, y, width: match[0].length, ink: match[1] };
  }
}
