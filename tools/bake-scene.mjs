// 烘焙完成后，baked/ 可独立离线播放。静帧只依赖截图工具，帧动画另需 Pillow。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { renderPage, openScene, frameNames, dataUrlToBuffer } from './lib/capture.mjs';

const dir = path.resolve(process.argv[2] ?? '.');
const art = JSON.parse(await readFile(path.join(dir, 'src/art.json'), 'utf8'));
const { time = 0.75, count = 1, fps = 1 } = art.bake ?? {};
if (!Number.isFinite(time) || time < 0 || !Number.isSafeInteger(count) || count < 1 ||
    !Number.isFinite(fps) || fps <= 0 || fps > 1000) throw new RangeError('bake 需要非负起点、正整数帧数和可用毫秒表示的帧率');
const encode = fileURLToPath(new URL('./lib/pack-animation.py', import.meta.url));
const { browser, page, errors } = await openScene(renderPage(dir));
const temporary = await mkdtemp(path.join(dir, '.pixel-bake-'));
const frames = [];
try {
  const names = await frameNames(page);
  for (const name of names.length ? names : [null]) {
    const ordinal = frames.length + 1;
    const stem = ordinal + '-' + ((name ?? 'view').replace(/[^\p{L}\p{N}_-]/gu, '_') || 'view');
    const sequence = path.join(temporary, String(ordinal));
    await mkdir(sequence);
    const size = await page.evaluate(name => {
      const scene = window.__pixelScene;
      if (name !== null) scene.setFrame(name); else scene.setZoom(0);
      return scene.view;
    }, name);
    for (let i = 0; i < count; i++) {
      const uri = await page.evaluate(t => {
        window.__pixelScene.freeze(t);
        return document.getElementById('view').toDataURL('image/png');
      }, time + i / fps);
      await writeFile(path.join(sequence, i + '.png'), dataUrlToBuffer(uri));
    }
    const still = stem + '.png', motion = count > 1 ? stem + '.webp' : null;
    await copyFile(path.join(sequence, '0.png'), path.join(temporary, still));
    if (motion) execFileSync('python3', [encode, sequence, path.join(temporary, motion), String(fps)], { stdio: 'inherit' });
    frames.push({ name: name ?? 'view', size, still, motion });
    console.log(`✓ ${name ?? 'view'}  ${size.join('×')}  ${count} 帧`);
  }
  if (errors.length) throw new Error(errors.join('\n'));
  const template = await readFile(new URL('./lib/baked.html', import.meta.url), 'utf8');
  const metadata = { title: art.title ?? path.basename(dir), frames };
  const play = art.play ? 'play.html' : undefined;
  const viewer = info => template.replace('/*__SCENE__*/', () => JSON.stringify(info).replaceAll('<', '\\u003c'));
  const files = frames.flatMap(f => [f.still, f.motion].filter(Boolean));
  await writeFile(path.join(temporary, 'index.html'), viewer({ ...metadata, play: play && `../${play}` }));
  if (art.bake) {
    for (const frame of frames) for (const key of ['still', 'motion']) {
      if (!frame[key]) continue;
      const bytes = await readFile(path.join(temporary, frame[key]));
      frame[key] = 'data:image/' + (key === 'still' ? 'png' : 'webp') + ';base64,' + bytes.toString('base64');
    }
    await writeFile(path.join(temporary, 'standalone.html'), viewer({ ...metadata, play }));
  }
  const out = path.join(dir, 'baked');
  await mkdir(out, { recursive: true });
  for (const file of [...files, 'index.html']) await rename(path.join(temporary, file), path.join(out, file));
  if (art.bake) await rename(path.join(temporary, 'standalone.html'), path.join(dir, 'index.html'));
} finally {
  await browser.close();
  await rm(temporary, { recursive: true, force: true });
}
