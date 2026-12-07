// 打包：src/main.js → 单个自包含的 index.html（离线可用，双击即可打开）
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
const checker = path.join(root, '..', 'tools', 'check-ground.mjs');
function checkGround() {
  if (!existsSync(checker)) {
    console.warn('⚠️  未找到 tools/check-ground.mjs（场景被单独拷走了？），跳过地面检查');
    return;
  }
  try {
    execFileSync(process.execPath, [checker, root], { stdio: 'inherit' });
  } catch {
    console.error('地面检查未通过，已中止构建。');
    process.exit(1);
  }
}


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
  checkGround();
await emit(await build(options));
}
