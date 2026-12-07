#!/usr/bin/env node
// 帧级金标：把每帧缩成 32×18 的亮度网格存成 JSON 指纹（不进 git 的 PNG），
// 下一个人改完代码跑一次，画面意外变化就报出来。
//
//   node tools/golden.mjs <scene-dir>            比对
//   node tools/golden.mjs <scene-dir> --update   记录/更新基线
//   node tools/golden.mjs <scene-dir> --frame hero
//
// 存的是可读数字，diff 里能看出是哪块画面变了，也不会被 .gitignore 的 *.png 吃掉。
import path from 'node:path';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { openScene, frameNames, grab } from './lib/capture.mjs';

const GW = 32, GH = 18;               // 指纹网格
const TOLERANCE = 0.06;               // 单格平均亮度允许偏差（0..1）

const args = process.argv.slice(2);
const dir = path.resolve(args.find(a => !a.startsWith('--')) ?? process.cwd());
const update = args.includes('--update');
const only = args.includes('--frame') ? args[args.indexOf('--frame') + 1] : null;
const html = path.join(dir, 'index.html');
const baseFile = path.join(dir, 'test', 'golden.json');

if (!existsSync(html)) { console.error(`找不到 ${html}，先 node build.mjs`); process.exit(1); }

// 在页面里把 canvas 缩到 32×18，取每格平均亮度（0..1，两位小数）
async function fingerprint(page, name) {
  return page.evaluate(async ({ frame, GW, GH }) => {
    const w = window.__wasteland;
    if (frame) w.setFrame(frame); else w.setZoom(0);
    w.freeze(0.75);
    await new Promise(r => setTimeout(r, 220));
    const src = document.getElementById('view');
    const c = document.createElement('canvas');
    c.width = GW; c.height = GH;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, GW, GH);
    const d = ctx.getImageData(0, 0, GW, GH).data;
    const out = [];
    for (let i = 0; i < GW * GH; i++) {
      const lum = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
      out.push(Math.round(lum * 100) / 100);
    }
    return { name: frame, grid: out };
  }, { frame: name, GW, GH });
}

const { browser, page, errors } = await openScene(html);
const names = only ? [only] : await frameNames(page);
const current = {};
for (const n of names) current[n] = (await fingerprint(page, n)).grid;
await browser.close();
if (errors.length) { console.error('页面报错：\n' + errors.join('\n')); process.exit(1); }

if (update) {
  let all = current;
  if (existsSync(baseFile)) {
    try { all = { ...JSON.parse(await readFile(baseFile, 'utf8')).frames, ...current }; } catch { /* 坏文件就重写 */ }
  }
  await mkdir(path.dirname(baseFile), { recursive: true });
  await writeFile(baseFile, JSON.stringify({ version: 1, grid: [GW, GH], tolerance: TOLERANCE, frames: all }, null, 1) + '\n');
  console.log(`✅ 记录 ${Object.keys(current).length} 帧 → ${path.relative(process.cwd(), baseFile)}`);
  process.exit(0);
}

if (!existsSync(baseFile)) { console.error(`没有基线：先跑 node tools/golden.mjs ${path.basename(dir)} --update`); process.exit(1); }
const base = JSON.parse(await readFile(baseFile, 'utf8'));
let bad = 0;
for (const [name, grid] of Object.entries(current)) {
  const ref = base.frames?.[name];
  if (!ref) { console.warn(`⚠️  ${name}: 基线里没有这一帧（--update 记录）`); continue; }
  let worst = 0, worstAt = -1, sum = 0;
  for (let i = 0; i < grid.length; i++) {
    const d = Math.abs(grid[i] - ref[i]);
    sum += d;
    if (d > worst) { worst = d; worstAt = i; }
  }
  const mean = sum / grid.length;
  const ok = worst <= TOLERANCE;
  if (!ok) bad++;
  const at = worstAt >= 0 ? ` 最差格 (${worstAt % GW},${Math.floor(worstAt / GW)})` : '';
  console.log(`${ok ? '✅' : '❌'} ${name.padEnd(8)} 平均差 ${mean.toFixed(3)}  最大差 ${worst.toFixed(3)}${ok ? '' : at}`);
}
process.exit(bad ? 1 : 0);
