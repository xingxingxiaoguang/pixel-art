import { build, context } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const here = (path) => new URL(path, import.meta.url);
const options = {
  absWorkingDir: fileURLToPath(here('.')),
  loader: { '.html': 'empty' },
  entryPoints: ['src/main.js'], bundle: true, minify: true, write: false,
  target: 'es2020', format: 'iife', legalComments: 'inline',
};
async function emit(result) {
  if (result.errors.length) return;
  const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const tpl = await readFile(here('./src/template.html'), 'utf8');
  const art = JSON.parse(await readFile(here('./src/art.json'), 'utf8'));
  const code = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const png = await readFile(here('./preview.png')).catch(e => { if(e.code !== 'ENOENT') throw e; return null; });
  const still = png ? 'data:image/png;base64,' + png.toString('base64') : 'data:,';
  const html = tpl.replace('{{STILL}}', () => still).replaceAll('{{TITLE}}', () => escape(art.title)).replace('/*__BUNDLE__*/', () => code);
  await writeFile(here('./index.html'), html);
  console.log(`index.html · ${(Buffer.byteLength(html) / 1024).toFixed(0)} kB`);
}
if (process.argv.includes('--watch')) {
  const ctx = await context({ ...options, plugins: [{ name: 'html', setup(b) {
    b.onLoad({ filter: /src\/template\.html$/ }, args => ({ contents: 'export {};', loader: 'js', watchFiles: [args.path] }));
    b.onEnd(emit);
  } }] });
  await ctx.watch();
  console.log('正在监听 src/（含取景页版式）');
} else {
  const sceneDir = fileURLToPath(here('.'));
  for (const [script, ...args] of [
    ['../tools/check-ground.mjs', sceneDir, '--strict'],
    ['../tools/check-pixels.mjs', sceneDir],
    ['./tools/check-scene.mjs'],
  ]) {
    execFileSync(process.execPath, [fileURLToPath(here(script)), ...args], { stdio: 'inherit' });
  }
  if (!process.argv.includes('--check')) await emit(await build(options));
}
