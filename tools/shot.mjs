#!/usr/bin/env node
// 多机位出图：按 art.json 里声明的 frames 逐帧渲染，存 480×270 原图 + 2× 预览。
//
//   node tools/shot.mjs <scene-dir> [out-dir]
//   node tools/shot.mjs isometric-pixel-template
//   node tools/shot.mjs isometric-pixel-template --frame hero
//
// 依赖 playwright（见 tools/lib/capture.mjs 的查找顺序）。
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { openScene, frameNames, grab, grabPreview, dataUrlToBuffer } from './lib/capture.mjs';

const args = process.argv.slice(2);
const dir = path.resolve(args.find(a => !a.startsWith('--')) ?? process.cwd());
const only = args.includes('--frame') ? args[args.indexOf('--frame') + 1] : null;
const outDir = path.resolve(args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(dir, 'shots'));
const html = path.join(dir, 'index.html');

if (!existsSync(html)) {
  console.error(`找不到 ${html}，先 node build.mjs`);
  process.exit(1);
}
await mkdir(outDir, { recursive: true });

const { browser, page, errors } = await openScene(html);
const names = only ? [only] : await frameNames(page);
const written = [];
for (const name of names) {
  const raw = await grab(page, name);
  const file = path.join(outDir, `${name}.png`);
  await writeFile(file, dataUrlToBuffer(raw));
  await writeFile(path.join(outDir, `${name}@2x.png`), dataUrlToBuffer(await grabPreview(page, name, 960)));
  written.push(path.relative(dir, file));
}
await browser.close();

if (errors.length) {
  console.error('页面报错：\n' + errors.join('\n'));
  process.exit(1);
}
console.log(`✅ ${written.length} 帧 → ${path.relative(process.cwd(), outDir) || '.'}`);
for (const f of written) console.log(`   ${f}  (+ @2x)`);
