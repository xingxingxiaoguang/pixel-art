// 正式构建、热更新、取景共用一个入口。依赖从作品解析，允许只在作品目录安装。
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';

function compiler(dir) {
  return createRequire(path.join(dir, 'package.json'))('esbuild');
}
function options(dir) {
  return {
    absWorkingDir: dir, entryPoints: ['src/main.js'], outfile: 'scene.js',
    loader: { '.gltf': 'text', '.glb': 'binary', '.png': 'dataurl' },
    bundle: true, format: 'iife', target: 'es2020', minify: true,
    legalComments: 'inline', write: false, logLevel: 'warning',
  };
}

async function render(dir, result) {
  const template = await readFile(path.join(dir, 'src/template.html'), 'utf8');
  const art = JSON.parse(await readFile(path.join(dir, 'src/art.json'), 'utf8'));
  const title = (art.title ?? path.basename(dir)).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const js = result.outputFiles.find(f => f.path.endsWith('.js')).text;
  const page = template.replaceAll('{{SCENE_TITLE}}', () => title);
  const html = page.replace('/*__BUNDLE__*/', () => js.replace(/<\/script/gi, '<\\/script'));
  const file = art.bake ? 'render.html' : 'index.html';
  return { art, file, html, page, js };
}

// 仅取景时保留源映射。输出 JS 与正式版本相同，检查不会覆盖交付页，也无需烘焙。
export async function inspectSource(dir) {
  const result = await compiler(dir).build({ ...options(dir), sourcemap: 'external', sourcesContent: false });
  const scene = await render(dir, result);
  const saved = await readFile(path.join(dir, scene.file), 'utf8').catch(err => {
    if (err.code !== 'ENOENT') throw err;
    return null;
  });
  const status = saved === null ? 'missing' : saved === scene.html ? 'current' : 'different';
  const map = JSON.parse(result.outputFiles.find(f => f.path.endsWith('.map')).text);
  return { ...scene, status, map };
}

export async function buildScene(dir, args = process.argv.slice(2)) {
  const watch = args.includes('--watch');
  function run(tool, ...extra) {
    execFileSync(process.execPath, [path.join(dir, '..', 'tools', tool), dir, ...extra], { stdio: 'inherit' });
  }
  async function emit(result) {
    if (result.errors.length || !result.outputFiles) return;
    const {file, html, art} = await render(dir, result);
    await writeFile(path.join(dir, file), html);
    console.log(file+'  '+(Buffer.byteLength(html)/1024).toFixed(1)+' KB');
    if (!watch && (art.bake || args.includes('--bake'))) run('bake-scene.mjs');
  }
  const esbuild = compiler(dir);
  if (watch) {
    const ctx = await esbuild.context({ ...options(dir),
      plugins: [{ name: 'emit-html', setup(b) { b.onEnd(emit); } }] });
    await ctx.watch();
    console.log('watching…');
  } else {
    run('check-ground.mjs', '--strict');
    run('check-pixels.mjs');
    await emit(await esbuild.build(options(dir)));
  }
}
