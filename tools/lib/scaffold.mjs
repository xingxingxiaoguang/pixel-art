// 空白项目和教学作品共用同一构建入口。只有显式改编作品时才复制创作选项。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolveChoices } from '../../isometric-pixel-template/src/scene/choices.js';

export const template = fileURLToPath(new URL('../../isometric-pixel-template/', import.meta.url));
const inputs = new Map([
  ['blank', 'starter'],
  ['harbour', 'src'],
]);

export async function scaffoldScene(dest, example = 'blank', overrides = {}) {
  if (!inputs.has(example)) throw new Error('教学作品使用 --example harbour；省略时创建空白项目');
  if (example === 'blank' && Object.keys(overrides).length)
    throw new Error('--choose 用于改编 --example harbour');
  const from = inputs.get(example);
  const art = JSON.parse(await readFile(path.join(template, from, 'art.json'), 'utf8'));
  if (example === 'harbour') art.choices = resolveChoices(art.choices, overrides);
  await mkdir(dest);
  const copy = (from, to = from) => cp(path.join(template, from), path.join(dest, to), { recursive: true });
  for (const file of [
    'build.mjs',
    'AGENTS.md',
    '.gitignore',
    'pnpm-lock.yaml',
    'src/config.js',
    'src/core',
    'src/export.js',
    'src/main.js',
    'src/template.html',
  ]) {
    await copy(file);
  }
  for (const file of ['theme', 'scene']) await copy(path.join(from, file), path.join('src', file));
  await writeFile(path.join(dest, 'src/art.json'), JSON.stringify(art, null, 2) + '\n');
  const pkg = JSON.parse(await readFile(path.join(template, 'package.json'), 'utf8'));
  delete pkg.scripts.studies;
  delete pkg.scripts.preview;
  pkg.scripts.build = 'node build.mjs';
  pkg.scripts.verify = 'npm run build';
  pkg.name = path.basename(dest);
  pkg.description = pkg.name + ' · 等距像素场景';
  await writeFile(path.join(dest, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  // 教材留在同级模板；工程首页同时指向自己的可编辑文件和教材里的对应做法。
  const firstStep = example === 'blank'
    ? '这里是空白场景。第一次构建会看到透明画布。跟着[电杆练习](../isometric-pixel-template/starter/README.md)修改色板和场景，就能看见第一个物件。'
    : '这里是从潮汐修帆所生成的工程。想改船厂里的某件东西，先看[场景目录说明](src/scene/README.md)。可切换的画法在[作品选项](src/scene/choices.json)中，当前选择保存在自己的 art.json 里。';
  const readme = `# ${pkg.name}

${firstStep}

## 先打开哪些文件

- [src/scene/world.js](src/scene/world.js) 决定项目里画什么、放在哪里；[src/theme/palette.js](src/theme/palette.js) 定义它可以使用的颜色。
- [src/art.json](src/art.json) 记录画幅、机位和烘焙设置；[通用工具导览](src/core/README.md) 解释已经随工程复制的几何、地面和模型工具。
- 要找具体画法，打开同级模板的[完整能力地图](../isometric-pixel-template/CAPABILITIES.md)或[带图的单项实验](../isometric-pixel-template/references/README.md)。

在本目录运行 \`npm install\` 和 \`npm run build\`，然后打开生成的 \`index.html\`。要保存图片，运行 \`npm run shot\`，原图在 \`shots/\`。构建与出图使用仓库的[共享工具](../tools/README.md)。
`;
  await writeFile(path.join(dest, 'README.md'), readme);
}
