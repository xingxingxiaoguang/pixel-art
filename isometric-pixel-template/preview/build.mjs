// 烘焙模板外层的同景对照。每个组合经过正式生成器、地面检查和构建；
// 预览最终只读取像素图，作品、空白 starter 和 core 都不需要知道这个页面。
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, writeFile, symlink, rm, rename } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { scaffoldScene, template } from '../../tools/lib/scaffold.mjs';
import { dataUrlToBuffer, loadPlaywright } from '../../tools/lib/capture.mjs';
import { catalog, resolveChoices } from '../src/scene/choices.js';

const art = JSON.parse(await readFile(path.join(template, 'src/art.json'), 'utf8'));
const authored = resolveChoices(art.choices);
const axes = Object.keys(catalog);
const combinations = axes.reduce(
  (rows, key) =>
    rows.flatMap((row) => Object.keys(catalog[key].options).map((value) => ({ ...row, [key]: value }))),
  [{}]
);
const reading = JSON.parse(await readFile(new URL('reading.json', import.meta.url), 'utf8'));
const frames = art.frames?.length
  ? art.frames.map((f) => ({ name: f.name, label: f.label ?? f.name, study: f.study, reading: reading[f.name] }))
  : [{ name: '', label: '主机位' }];
const time = art.bake?.time ?? 0;
const scratch = await mkdtemp(path.join(os.tmpdir(), 'harbour-preview-'));
const scene = path.join(scratch, 'harbour');
let browser;
try {
  await scaffoldScene(scene, 'harbour');
  await symlink(path.resolve(template, '../tools'), path.join(scratch, 'tools'), 'dir');
  // 既支持场景内安装，也支持仓库根安装。临时样例不在仓库的模块查找路径上。
  for (const [base, dest] of [[template, scene], [path.resolve(template,'..'), scratch]]) {
    const deps = path.join(base, 'node_modules');
    if (existsSync(deps)) await symlink(deps, path.join(dest, 'node_modules'), 'dir');
  }
  const { chromium } = await loadPlaywright(template);
  browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const html = pathToFileURL(path.join(scene, 'index.html')).href;
  const variants = {};
  for (const choices of combinations) {
    // 只取同一时刻，直接打开三维取景页。它与二维动画的取样使用同一个 freeze。
    const { bake, ...capture } = art;
    await writeFile(path.join(scene, 'src/art.json'), JSON.stringify({ ...capture, choices }));
    execFileSync(process.execPath, ['build.mjs'], { cwd: scene, stdio: ['ignore', 'pipe', 'inherit'] });
    const page = await browser.newPage();
    try {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      await page.goto(html);
      await page.waitForFunction(() => window.__pixelScene || window.__pixelSceneError);
      const key = axes.map((axis) => choices[axis]).join('/');
      variants[key] = await page.evaluate(
        ({ frames, time }) => {
          if (window.__pixelSceneError) throw new Error(window.__pixelSceneError);
          const p = window.__pixelScene;
          return Object.fromEntries(
            frames.map(({ name }) => {
              if (name) p.setFrame(name);
              p.freeze(time);
              return [name, p.renderer.domElement.toDataURL('image/png')];
            })
          );
        },
        { frames, time }
      );
      if (errors.length) throw new Error(errors.join('\n'));
    } finally {
      await page.close();
    }
  }
  const payload = { title: art.title, catalog, authored, frames, time, variants };
  const layout = await readFile(new URL('page.html', import.meta.url), 'utf8');
  const output = layout.replace('/*__PIXELS__*/', () => JSON.stringify(payload).replaceAll('<', '\\u003c'));
  // 在目标文件系统写完再替换，构建失败时保留上一份完整预览。
  const staging = await mkdtemp(path.join(template, '.preview-'));
  try {
    await writeFile(path.join(staging, 'preview.html'), output);
    // 教材插图直接取预览里原作的同一帧，改店面后随预览一起更新。
    const original = variants[axes.map(axis => authored[axis]).join('/')];
    for (const [frame, file] of [['harbour', 'screenshot.png'], ['sail-loft', 'references/images/sail-loft.png']]) {
      const staged = path.join(staging, path.basename(file));
      await writeFile(staged, dataUrlToBuffer(original[frame]));
      await rename(staged, path.join(template, file));
    }
    await rename(path.join(staging, 'preview.html'), path.join(template, 'preview.html'));
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
  console.log(`✓ ${combinations.length} 种组合 × ${frames.length} 个机位 → preview.html`);
} finally {
  await browser?.close();
  await rm(scratch, { recursive: true, force: true });
}
