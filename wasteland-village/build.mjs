// 打包：src/main.js → 单个自包含的 index.html（离线可用，双击即可打开）
import { build, context } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const watch = process.argv.includes('--watch');

const options = {
  entryPoints: [path.join(root, 'src/main.js')],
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
  const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const tpl = await readFile(path.join(root, 'src/template.html'), 'utf8');
  const html = tpl.replace('/*__BUNDLE__*/', () => js);
  await writeFile(path.join(root, 'index.html'), html);
  console.log(`index.html  ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`);
}

if (watch) {
  const ctx = await context({
    ...options,
    plugins: [{ name: 'emit-html', setup(b) { b.onEnd(emit); } }],
  });
  await ctx.watch();
  console.log('watching…');
} else {
  await emit(await build(options));
}
