// npm run studies. Bundle the same renderer with an independent scene entry;
// the fixtures and their light/camera decisions are absent from the starter.
import { checkFoundation } from './inspect-foundations.mjs';
import { build } from 'esbuild';
import { cp, readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { loadPlaywright, dataUrlToBuffer } from '../../tools/lib/capture.mjs';

const dir = fileURLToPath(new URL('./', import.meta.url));
const art = JSON.parse(await readFile(new URL('../src/art.json', import.meta.url), 'utf8'));
const views = {
  'native-kit': [[208,72],[0,0]],
  'thin-members': [[176,56],[0,0]],
  'outlines': [[168,54],[0,0]],
  'edge-types': [[144,44],[0,0]],
  'flat-ground': [[144,80],[0,0]],
  materials: [
    [320, 80],
    [0, 0],
  ],
  'materials-neutral': [
    [320, 80],
    [0, 0],
  ],
  silhouettes: [
    [208, 204],
    [0, 0],
  ],
  mixed: [
    [160, 92],
    [-4, -4],
  ],
  'bank-bare': [
    [160, 84],
    [17, 41],
  ],
  'bank-planted': [
    [160, 84],
    [17, 41],
  ],
  paving: [
    [72, 44],
    [0, 0],
  ],
  alpha: [
    [64, 64],
    [0, 0],
  ],
  coverage: [
    [64, 64],
    [0, 0],
  ],
};

const { values } = parseArgs({ options: { try: { type: 'string' }, list: { type: 'boolean' } } });
if (values.list) {
  console.log(Object.keys(views).join('\n'));
  process.exit(0);
}
const study = values.try;
if (study !== undefined && !Object.hasOwn(views, study)) throw new Error('找不到这个实验。用 --list 查看实验名。');
const names = study ? [study] : Object.keys(views);
const temp = await mkdtemp(path.join(os.tmpdir(), 'pixel-studies-'));
const output = path.join(temp, 'images');

let browser;
try {
  const bundle = await build({
    stdin: {
      resolveDir: dir,
      contents: `
      import { buildStudy } from './studies.js';
      import { createPipeline } from '../src/core/pipeline.js';
      const name=location.hash.slice(1);
      buildStudy(name).then(world=>{
        window.__pixelScene=createPipeline(document.querySelector('canvas'),world);
        window.__pixelScene.freeze(0);
      }).catch(e=>{document.body.dataset.error=e.message;console.error(e);});
    `,
    },
    loader: { '.gltf': 'text' },
    bundle: true,
    minify: true,
    write: false,
    plugins: [
      {
        name: 'study-framing',
        setup(b) {
          b.onLoad({ filter: /[/\\]src[/\\]art\.json$/ }, () => ({
            loader: 'js',
            contents: `
        const name=location.hash.slice(1), [resolution,target]=${JSON.stringify(views)}[name];
        const art=${JSON.stringify(art)};
        export default {...art,resolution,camera:{target},frames:[],
          ground:name==='flat-ground'?{x0:-30,z0:-30,size:60}:art.ground,
          outline:name==='outlines'?{enabled:true,blend:1,groups:{clay:'#943928',indigo:'#293c75'}}:art.outline,
          background:['coverage','alpha','thin-members','outlines'].includes(name)?null:art.background};
      `,
          }));
        },
      },
    ],
  });
  const html = path.join(temp, 'studies.html');
  await writeFile(
    html,
    '<canvas></canvas><script>' +
      bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') +
      '</script>'
  );
  await mkdir(output, { recursive: true });
  const { chromium } = await loadPlaywright(path.join(dir, '..'));
  browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-unsafe-swiftshader'] });
  for (const name of names) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.goto(pathToFileURL(html).href + '#' + name);
    await page.waitForFunction(() => window.__pixelScene || document.body.dataset.error);
    assert.equal(await page.locator('body').getAttribute('data-error'), null);
    const uri = await page.locator('canvas').evaluate((c) => c.toDataURL('image/png'));
    await writeFile(path.join(output, name + '.png'), dataUrlToBuffer(uri));
    if (name === 'mixed') {
      for (const pass of ['normal', 'id']) {
        const layer = await page.evaluate((pass) => {
          window.__pixelScene.setPass(pass);
          return document.querySelector('canvas').toDataURL('image/png');
        }, pass);
        await writeFile(path.join(output, name + '-' + pass + '.png'), dataUrlToBuffer(layer));
      }
    }
    if (!study && (name === 'alpha' || name === 'coverage')) {
      const result = await page.evaluate((name) => {
        const p = window.__pixelScene,
          c = document.createElement('canvas');
        c.width = c.height = 64;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        function pixels() {
          ctx.clearRect(0, 0, 64, 64);
          ctx.drawImage(p.renderer.domElement, 0, 0);
          return ctx.getImageData(0, 0, 64, 64).data;
        }
        const before = pixels(),
          center = (32 * 64 + 32) * 4;
        if (name === 'alpha') return [...before.slice(center, center + 4)];
        function compare(a, b, dx) {
          let changed = 0,
            opaque = 0;
          for (let y = 26; y < 38; y++)
            for (let x = 26; x < 38; x++) {
              const i = (y * 64 + x) * 4 + 3;
              if (a[i + dx * 4] !== b[i]) changed++;
              if (a[i]) opaque++;
            }
          return { changed, opaque };
        }
        p.panBy(1, 0);
        const after = pixels(),
          camera = compare(before, after, 1);
        // Move the card right by one native pixel, independently of the camera.
        const mesh = p.scene.children.find((o) => o.isMesh);
        mesh.position.x += Math.SQRT1_2;
        mesh.position.z -= Math.SQRT1_2;
        p.render();
        return { camera, object: compare(after, pixels(), -1) };
      }, name);
      if (name === 'alpha') {
        assert.ok(
          Math.abs(result[3] - 128) <= 1 && Math.abs(result[0] - 212) <= 2,
          'Translucent pixel lost color or opacity: ' + result
        );
      } else {
        assert.deepEqual(result, {
          camera: { changed: 0, opaque: 72 },
          object: { changed: 0, opaque: 72 },
        });
      }
      console.log(name, JSON.stringify(result));
    }
    if (!study) await checkFoundation(page, name, output);
    assert.deepEqual(errors, []);
    await page.close();
  }
  // 所有图片和检查都完成后才更新教材，以免一次失败的试画改写标准图。
  await cp(output, path.join(dir, study ? 'variants' : 'images'), { recursive: true });
  console.log(study ? '你的试画已存入 references/variants/' + study + '.png' : '已重画并核对 ' + names.length + ' 个标准实验');
} finally {
  await browser?.close();
  await rm(temp, { recursive: true, force: true });
}
