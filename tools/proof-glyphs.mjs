import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { glyphRuns, layoutGlyphs } from '../isometric-pixel-template/src/core/glyphs.js';
import { dataUrlToBuffer, loadPlaywright } from './lib/capture.mjs';

const { values } = parseArgs({ options: {
  font: { type: 'string' }, text: { type: 'string' }, gap: { type: 'string' },
  png: { type: 'string' }, help: { type: 'boolean' },
} });
if (values.help) {
  console.log('npm run glyphs -- [--font 字稿.json] [--text "一行字"] [--gap 格数] [--png 路径.png]\n默认读当前项目的 src/theme/shop-sign.json。省略 --text 时取字稿中的 text 或 sample。');
  process.exit(0);
}

const font = values.font ?? 'src/theme/shop-sign.json';
if (!existsSync(font)) throw new Error(`找不到字稿 ${font}，请用 --font 指向本作品的 JSON 字稿`);
const face = JSON.parse(await readFile(font, 'utf8'));
const text = values.text ?? face?.text ?? face?.sample;
const layout = layoutGlyphs(face, text, values.gap === undefined ? undefined : Number(values.gap));
console.log(`${JSON.stringify(text)} · ${layout.width} × ${layout.height} px\n${layout.rows.join('\n')}`);

if (values.png !== undefined) {
  if (path.extname(values.png).toLowerCase() !== '.png') throw new Error('--png 需要 .png 输出路径');
  const runs = [...glyphRuns(layout)];
  const colors = face.colors ?? {};
  for (const ink of new Set(runs.map(run => run.ink))) {
    if (typeof colors[ink] !== 'string' || !/^#[0-9a-f]{6}$/i.test(colors[ink]))
      throw new Error(`请在 colors 中为笔触 ${ink} 指定 #RRGGBB 颜色`);
  }
  const { chromium } = await loadPlaywright();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const uri = await page.evaluate(({ width, height, runs, colors }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      for (const { x, y, width, ink } of runs) {
        ctx.fillStyle = colors[ink];
        ctx.fillRect(x, y, width, 1);
      }
      return canvas.toDataURL('image/png');
    }, { width: layout.width, height: layout.height, runs, colors });
    if (!uri.startsWith('data:image/png;base64,')) throw new Error('字样尺寸超出画布可导出范围');
    await mkdir(path.dirname(values.png), { recursive: true });
    await writeFile(values.png, dataUrlToBuffer(uri));
    console.log('已写入原生透明字样 ' + values.png);
  } finally {
    await browser.close();
  }
}
