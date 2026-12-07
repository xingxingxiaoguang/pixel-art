#!/usr/bin/env node
// 多产物导出：export/ 下放 index.html + model.glb + manifest.json（机位/调色/版本）。
//
//   node tools/export-glb.mjs <scene-dir>
//
// model.glb 是「带顶点色的几何」：材质索引已经烘进顶点色，下游可以重新着色。
import path from 'node:path';
import { mkdir, writeFile, copyFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { openScene } from './lib/capture.mjs';

const dir = path.resolve(process.argv[2] ?? process.cwd());
const html = path.join(dir, 'index.html');
const out = path.join(dir, 'export');
if (!existsSync(html)) { console.error(`找不到 ${html}，先 node build.mjs`); process.exit(1); }
await mkdir(out, { recursive: true });

const { browser, page, errors } = await openScene(html);
const b64 = await page.evaluate(() => window.__wasteland.exportGLB());
const frames = await page.evaluate(() => window.__wasteland.frameNames());
const view = await page.evaluate(() => window.__wasteland.view);
await browser.close();
if (errors.length) { console.error('页面报错：\n' + errors.join('\n')); process.exit(1); }

const glb = Buffer.from(b64, 'base64');
await writeFile(path.join(out, 'model.glb'), glb);
await copyFile(html, path.join(out, 'index.html'));

const art = JSON.parse(await readFile(path.join(dir, 'src/art.json'), 'utf8'));
const pkg = JSON.parse(await readFile(path.join(dir, 'package.json'), 'utf8'));
const manifest = {
  format: 'pixel-scene.manifest/1',
  scene: pkg.name,
  version: pkg.version,
  view,
  camera: art.camera,
  atmosphere: art.atmosphere,
  outline: art.outline,
  frames: art.frames ?? [],
  assets: { glb: 'model.glb', page: 'index.html' },
  builtAt: new Date().toISOString(),
};
await writeFile(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

const kb = (glb.length / 1024).toFixed(1);
console.log(`✅ export/  model.glb ${kb} KB · index.html · manifest.json（${frames.length} 帧）`);
