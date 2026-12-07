#!/usr/bin/env node
// 多机位出图：按 art.json 里声明的 frames 逐帧渲染，存机位原图 + 2× 预览。
//
//   node tools/shot.mjs <scene-dir> [out-dir]
//   node tools/shot.mjs isometric-pixel-template
//   node tools/shot.mjs isometric-pixel-template --frame hero
//
// 依赖 playwright（见 tools/lib/capture.mjs 的查找顺序）。
import path from 'node:path';
import { parseArgs } from 'node:util';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { renderPage, openScene, frameNames, grabPair, dataUrlToBuffer } from './lib/capture.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { frame: { type: 'string' }, out: { type: 'string' }, pass: { type: 'string', default: 'final' }, time: { type: 'string', default: '0.75' } },
});
const dir = path.resolve(positionals[0] ?? process.cwd());
const outDir = path.resolve(values.out ?? positionals[1] ?? path.join(dir, 'shots'));
const pass = values.pass, time = Number(values.time);
if (!['base', 'final', 'normal', 'id'].includes(pass)) throw new Error('--pass 可选 base / final / normal / id');
if (!values.time.trim() || !Number.isFinite(time) || time < 0) throw new Error('--time 需要非负有限秒数');
const suffix = (pass === 'final' ? '' : '.' + pass) + (time !== 0.75 ? `.t${time}` : '');
const html = renderPage(dir);

if (!existsSync(html)) {
  console.error(`找不到 ${html}，先 node build.mjs`);
  process.exit(1);
}
await mkdir(outDir, { recursive: true });

const { browser, page, errors } = await openScene(html);
const written = [];
try {
  const names = values.frame ? [values.frame] : await frameNames(page);
  for (const name of names.length ? names : [null]) {
    const { raw, preview } = await grabPair(page, name, { pass, time });
    const stem = path.join(outDir, (name ?? 'view') + suffix);
    await writeFile(stem + '.png', dataUrlToBuffer(raw));
    await writeFile(stem + '@2x.png', dataUrlToBuffer(preview));
    written.push(path.relative(dir, stem + '.png'));
  }
} finally {
  await browser.close();
}

if (errors.length) {
  console.error('页面报错：\n' + errors.join('\n'));
  process.exit(1);
}
console.log(`✅ ${written.length} 帧 → ${path.relative(process.cwd(), outDir) || '.'}`);
for (const f of written) console.log(`   ${f}  (+ @2x)`);
