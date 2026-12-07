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
// 两道守门：地面噪点预算 + 像素相位（机位是否落在整像素上）。
// 任一不通过就 exit(1)，不写 index.html。
const gates = [
  ['check-ground.mjs', '地面检查'],
  ['check-pixels.mjs', '像素相位检查'],
];
function runGates() {
  for (const [file, label] of gates) {
    const tool = path.join(root, '..', 'tools', file);
    if (!existsSync(tool)) {
      console.warn(`⚠️  未找到 tools/${file}（场景被单独拷走了？），跳过${label}`);
      continue;
    }
    try {
      execFileSync(process.execPath, [tool, root], { stdio: 'inherit' });
    } catch {
      console.error(`${label}未通过，已中止构建。`);
      process.exit(1);
    }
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
  runGates();
await emit(await build(options));
}
