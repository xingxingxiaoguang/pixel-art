// 从仓库根运行 npm run scene:new -- my-scene。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

const root = fileURLToPath(new URL('../', import.meta.url));
const template = path.join(root, 'isometric-pixel-template');
const name = process.argv[2];
if (process.argv.length !== 3 || !/^[a-z0-9][a-z0-9-]*$/.test(name ?? '')) {
  throw new Error('用法：npm run scene:new -- my-scene（小写字母、数字和连字符）');
}
const dest = path.join(root, name);
await mkdir(dest); // 目标已存在就退出，保留已有场景。
const copy = (from, to = from) => cp(path.join(template, from), path.join(dest, to), { recursive: true });
for (const file of ['build.mjs', 'AGENTS.md', '.gitignore', 'pnpm-lock.yaml', 'src/config.js', 'src/core', 'src/export.js', 'src/main.js', 'src/template.html']) {
  await copy(file);
}
await copy('starter/theme', 'src/theme');
await copy('starter/scene', 'src/scene');
await copy('starter/art.json', 'src/art.json');
const pkg = JSON.parse(await readFile(path.join(template, 'package.json'), 'utf8'));
pkg.name = name;
pkg.description = name + ' · 等距像素场景';
await writeFile(path.join(dest, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
const readme = await readFile(path.join(template, 'starter/README.md'), 'utf8');
await writeFile(path.join(dest, 'README.md'), readme.replaceAll('{{SCENE_TITLE}}', name));
console.log(`已创建 ${name}/。进入目录后运行 npm install 和 npm run build。`);
