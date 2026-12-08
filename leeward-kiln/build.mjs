import { build, context } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';

const check = () => {
  execFileSync(process.execPath, ['tools/check-ground.mjs', '.', '--strict'], {stdio:'inherit'});
  execFileSync(process.execPath, ['tools/check-pixels.mjs', '.'], {stdio:'inherit'});
};
const options = {
  entryPoints: ['src/main.js'], bundle: true, write: false, minify: true, target: 'es2020',
  plugins: [{
    name: 'standalone-scene',
    setup(ctx) {
      ctx.onStart(check);
      ctx.onEnd(async result => {
        if (result.errors.length) return;
        const template = await readFile('src/template.html', 'utf8');
        const bundle = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
        await writeFile('index.html', template.replace('/*__BUNDLE__*/', () => bundle));
        console.log('已写入 index.html');
      });
    },
  }],
};
if (process.argv.includes('--watch')) await (await context(options)).watch();
else await build(options);
