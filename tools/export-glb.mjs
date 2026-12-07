#!/usr/bin/env node
// 多产物导出：export/ 下放 index.html + model.glb + manifest.json（机位/调色/版本）。
//
//   node tools/export-glb.mjs <scene-dir>
//
// Kit 材质索引写入顶点色，原生模型保留 UV 与基础贴图。
import path from 'node:path';
import { mkdir, writeFile, copyFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { renderPage, openScene } from './lib/capture.mjs';

const dir = path.resolve(process.argv[2] ?? process.cwd());
const html = renderPage(dir);
const out = path.join(dir, 'export');
if (!existsSync(html)) { console.error(`找不到 ${html}，先 node build.mjs`); process.exit(1); }
await mkdir(out, { recursive: true });

const art = JSON.parse(await readFile(path.join(dir, 'src/art.json'), 'utf8'));
const { browser, page, errors } = await openScene(html);
const b64 = await page.evaluate(time => {
  const scene = window.__pixelScene ?? window.__wasteland;
  scene.freeze(time);
  return scene.exportGLB();
}, art.bake?.time ?? 0.75);
const frames = await page.evaluate(() => window.__wasteland.frameNames());
const view = await page.evaluate(() => window.__wasteland.view);
const outline = await page.evaluate(() => window.__pixelScene?.world?.outline);
await browser.close();
if (errors.length) { console.error('页面报错：\n' + errors.join('\n')); process.exit(1); }

const glb = Buffer.from(b64, 'base64');
await writeFile(path.join(out, 'model.glb'), glb);
await copyFile(html, path.join(out, 'index.html'));

const pkg = JSON.parse(await readFile(path.join(dir, 'package.json'), 'utf8'));
const manifest = {
  format: 'pixel-scene.manifest/1',
  scene: pkg.name,
  version: pkg.version,
  view,
  camera: art.camera,
  atmosphere: art.atmosphere,
  outline: outline ?? art.outline,
  choices: art.choices,
  frames: art.frames ?? [],
  assets: { glb: 'model.glb', page: 'index.html' },
  builtAt: new Date().toISOString(),
};
await writeFile(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

const kb = (glb.length / 1024).toFixed(1);
console.log(`✅ export/  model.glb ${kb} KB · index.html · manifest.json（${frames.length} 帧）`);
