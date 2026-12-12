// 空白项目和教学作品共用同一构建入口。只有显式改编作品时才复制创作选项。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

export const template = fileURLToPath(new URL('../../isometric-pixel-template/', import.meta.url));
const inputs = new Map([
  ['blank', 'starter'],
  ['harbour', 'src'],
]);

export async function scaffoldScene(dest, example = 'blank', overrides = {}) {
  if (!inputs.has(example)) throw new Error('新作品省略 --example，改编完整示例使用 --example harbour');
  if (example !== 'harbour' && Object.keys(overrides).length)
    throw new Error('--choose 用于改编 --example harbour');
  const from = inputs.get(example);
  const art = JSON.parse(await readFile(path.join(template, from, 'art.json'), 'utf8'));
  if (example === 'harbour') {
    const { resolveChoices } = await import('../../isometric-pixel-template/src/scene/choices.js');
    art.choices = resolveChoices(art.choices, overrides);
  }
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
  const lessons = '../isometric-pixel-template';
  const firstStep = example === 'blank'
    ? `这是供当前任务使用的空白工程。先结合用户意图与可用输入确定第一张图要验证什么，再从本工程的 [src/scene/world.js](src/scene/world.js) 接入所需内容。几何、导入资产和材质都由作品提供。[空白工程的两种接线](${lessons}/starter/README.md)`
    : `这是显式从完整示例生成的改编工程，已经带有修帆所资产、布局和色板。[本工程场景导览](src/scene/README.md)可以定位修改位置。[示例附录](${lessons}/appendix/README.md)说明可复用的机制、输入条件和原作的美术选择。`;
  const livePage = art.bake ? 'render.html' : 'index.html';
  const readme = `# ${pkg.name}

${firstStep}

## 打开自己的画面

在本目录运行下面两条命令。监听器生成取景页，适合在固定机位反复观察修改。终端第一次显示 \`${livePage}\` 后，用浏览器打开同名文件。让命令保持运行，修改源码后等终端再次显示文件名，再刷新页面。按 Ctrl+C 可以结束监听。

\`\`\`sh
npm install
npm run dev
\`\`\`

## 接着去哪里

- 加物件或改摆放时，从本项目的[场景导览](src/scene/README.md)进入。[色板](src/theme/palette.js)管材质颜色，[作品配置](src/art.json)管画幅和机位。
- 需要对齐创作意图、输入依赖和验证条件时，读[AI 创作指南](${lessons}/README.md)。要根据画面症状找原因，可以从[遇到问题](${lessons}/course/questions.md)进入。
- 准备交付时，在这里运行 \`npm run build\`。只取一张 PNG 时，接着运行 \`npm run shot\`，图片会写入 \`shots/\`。[截图所需的软件](../tools/README.md#截图和烘焙需要什么)
- 从源码试画用 \`npm run inspect -- --brief\`。先看 \`shots/inspect/brief.json\` 指向的原图，必要时按[取景手册](${lessons}/course/fieldwork/inspect.md)查询分件和承载面。遇到画面问题可查[经验索引](${lessons}/experience/INDEX.md)。

## 创作意图与接续

在这里保留值得后续作者知道的决定和原因。先用真实轮廓或体块验证最重要的关系，定好后再加材质和细节。让机位观察目的写在 [art.json](src/art.json) 的 \`study\`，需要追踪的少量物件可用 \`watch\`。这些信息按作品需要填写。
`;
  await writeFile(path.join(dest, 'README.md'), readme);
}
