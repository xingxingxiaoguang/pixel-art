// 取景与探索分别打成自包含页面，取景页用于烘焙二维成品。
import { build, context } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const watch = process.argv.includes('--watch');

// 地面噪点守门：tools/check-ground.mjs 会在 node 里把地面索引图画一遍，
// 统计「孤立高对比像素」占比。超预算就拒绝出包，避免单像素芝麻点被带到下一个场景。
function gate(tool, name, hint = '', args = []) {
  const file = path.join(root, '..', 'tools', tool);
  if (!existsSync(file)) {
    console.warn(`⚠️  未找到 tools/${tool}（场景被单独拷走了？），跳过${name}`);
    return;
  }
  try {
    execFileSync(process.execPath, [file, root, ...args], { stdio: 'inherit' });
  } catch {
    console.error(`${name}未通过，已中止构建。${hint ?? ''}`);
    process.exit(1);
  }
}
function checkGround() { gate('check-ground.mjs', '地面检查', '', ['--strict']); }
function checkPixels() { gate('check-pixels.mjs', '像素相位检查', '（检查 art.json 的相机/机位是否落在整像素上）'); }
function checkLines() { gate('check-lines.mjs', '代码预算检查', '（core 必须 ≤1000 行，总行数只能比基线少）'); }


const options = {
  entryPoints: { render: path.join(root, 'src/main.js'), play: path.join(root, 'play/main.js') },
  outdir: root,
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
  target: 'es2020',
  legalComments: 'inline',
  logLevel: 'warning',
};

async function emit(result) {
  if (result.errors.length || !result.outputFiles) return;
  const art = JSON.parse(await readFile(path.join(root, 'src/art.json'), 'utf8'));
  const title = (art.title ?? path.basename(root)).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  await Promise.all(result.outputFiles.map(async (file) => {
    const game = path.basename(file.path) === 'play.js';
    const tpl = await readFile(path.join(root, game ? 'play/template.html' : 'src/template.html'), 'utf8');
    const js = file.text.replace(/[ \t]+$/gm, '').replace(/^ +(?=\t)/gm, '').replace(/<\/script/gi, '<\\/script');
    const html = tpl.replaceAll('{{SCENE_TITLE}}', () => title).replace('/*__BUNDLE__*/', () => js);
    const filename = game ? 'play.html' : art.bake ? 'render.html' : 'index.html';
    await writeFile(path.join(root, filename), html);
    console.log(`${filename}  ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`);
  }));
  if (!watch && (art.bake || process.argv.includes('--bake'))) {
    execFileSync(process.execPath, [path.join(root, '..', 'tools/bake-scene.mjs'), root], { stdio: 'inherit' });
  }
}

if (watch) {
  const ctx = await context({
    ...options,
    plugins: [{ name: 'emit-html', setup(b) { b.onEnd(emit); } }],
  });
  await ctx.watch();
  console.log('watching…');
} else {
  checkGround();
  checkPixels();
  checkLines();
  await emit(await build(options));
}
