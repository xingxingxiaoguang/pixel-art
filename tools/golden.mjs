// node tools/golden.mjs <scene-dir> [--frame hero] [--update]
// v2：每个机位保存原生尺寸和 base/final 两张亮度指纹。旧场景沿用 v1。
import assert from 'node:assert/strict';
import { verifyBake } from './lib/verify-bake.mjs';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { renderPage, openScene, frameNames } from './lib/capture.mjs';

const GRID = [32, 18], TIME = 0.75, TOLERANCE = 0.06;
const { positionals, values } = parseArgs({
  allowPositionals: true, options: { frame: { type: 'string' }, update: { type: 'boolean' } },
});
const dir = path.resolve(positionals[0] ?? '.');
const html = renderPage(dir), file = path.join(dir, 'test/golden.json');
if (!existsSync(html)) throw new Error('缺少 index.html，请先构建场景');
const { ZOOM_VIEWS: legacyViews, viewSizes, FRAMES, ART } = await import(pathToFileURL(path.join(dir, 'src/config.js')).href);
let ZOOM_VIEWS = legacyViews;
const version = viewSizes || legacyViews ? 2 : 1;
const declared = FRAMES.map(f => f.name);
assert.ok(declared.every(n => typeof n === 'string' && n.length) &&
  new Set(declared).size === declared.length, 'art.json 需要非空、唯一的机位名');
if (values.frame !== undefined) assert.ok(declared.includes(values.frame), `未知机位：${values.frame}`);
const names = values.frame !== undefined ? [values.frame] : (declared.length ? declared : [null]);

async function capture(page, name) {
  const zoom = FRAMES.find(f => f.name === name)?.zoom ?? 0;
  if (ZOOM_VIEWS) assert.ok(Number.isInteger(zoom) && ZOOM_VIEWS[zoom], `${name}: 无效缩放档位 ${zoom}`);
  return page.evaluate(({ name, grid, time, size }) => {
    const scene = size ? window.__pixelScene : window.__wasteland;
    if (name === null) scene.setZoom(0); else scene.setFrame(name);
    const src = document.getElementById('view');
    const small = document.createElement('canvas');
    [small.width, small.height] = grid;
    const ctx = small.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    const fingerprint = frame => {
      ctx.clearRect(0, 0, small.width, small.height);
      ctx.drawImage(src, 0, 0, small.width, small.height);
      const bytes = ctx.getImageData(0, 0, small.width, small.height).data, out = [], alpha = [];
      for (let i = 0; i < bytes.length; i += 4) {
        const lum = (0.2126 * bytes[i] + 0.7152 * bytes[i + 1] + 0.0722 * bytes[i + 2]) / 255;
        out.push(Math.round(lum * 100) / 100);
        if (frame) alpha.push(Math.round(bytes[i + 3] * 100 / 255) / 100);
      }
      if (frame && alpha.some(v => v < 1)) frame.alpha = alpha;
      return out;
    };
    if (!size) {
      scene.freeze(time);
      return fingerprint();
    }
    if (src.width !== size[0] || src.height !== size[1])
      throw new Error(`${name}: 原图 ${src.width}×${src.height}，配置 ${size.join('×')}`);
    const native = document.createElement('canvas');
    native.width = src.width; native.height = src.height;
    const nativeCtx = native.getContext('2d', { willReadFrequently: true });
    function pixels() {
      nativeCtx.clearRect(0, 0, src.width, src.height);
      nativeCtx.drawImage(src, 0, 0);
      return nativeCtx.getImageData(0, 0, src.width, src.height).data;
    }
    const frame = { size };
    for (const pass of ['base', 'final']) {
      scene.setPass(pass);
      scene.freeze(time);
      const before = pixels();
      frame[pass] = fingerprint(pass === 'final' ? frame : null);
      scene.freeze(2);
      scene.freeze(time);
      const after = pixels();
      const at = before.findIndex((v, i) => Math.abs(v - after[i]) > 6);
      if (at >= 0) {
        const px = Math.floor(at / 4);
        throw new Error(`${name}/${pass}: 回拨后像素 (${px % src.width},${Math.floor(px / src.width)}) 的通道差超过 6/255`);
      }
    }
    return frame;
  }, { name, grid: GRID, time: TIME, size: ZOOM_VIEWS?.[zoom] });
}

const { browser, page, errors } = await openScene(html);
const current = Object.create(null);
try {
  assert.deepEqual(await frameNames(page), declared, '页面机位与源码不一致，请重新构建');
  const viewport = page.viewportSize();
  if (viewSizes) ZOOM_VIEWS = viewSizes([viewport.width, viewport.height]);
  if (ZOOM_VIEWS) {
    // 覆盖没有被任何验收机位使用的缩放档位。
    const actual = await page.evaluate(count => Array.from({ length: count }, (_, zoom) => {
      window.__pixelScene.setZoom(zoom);
      const canvas = document.getElementById('view');
      return [canvas.width, canvas.height];
    }), ZOOM_VIEWS.length);
    assert.deepEqual(actual, ZOOM_VIEWS, '页面缩放尺寸与源码不一致');
  }
  for (const name of names) current[name ?? 'view'] = await capture(page, name);
  if (ART?.bake) await verifyBake(dir, page, names, ART.bake);
  assert.deepEqual(errors, [], '页面渲染报错');
} finally {
  await browser.close();
}

const header = { version, grid: GRID, tolerance: TOLERANCE };
if (version === 2) header.time = TIME;
if (values.update) {
  let frames = current;
  if (values.frame !== undefined && existsSync(file)) {
    const { frames: previous, ...oldHeader } = JSON.parse(await readFile(file, 'utf8'));
    assert.deepEqual(oldHeader, header, '升级金标格式时请完整运行 golden:update');
    frames = { ...previous, ...current };
  }
  await mkdir(path.dirname(file), { recursive: true });
  const temp = file + '.' + process.pid + '.tmp';
  await writeFile(temp, JSON.stringify({ ...header, frames }, null, 1) + '\n');
  await rename(temp, file);
  console.log(`✅ 已记录 ${names.length} 个机位到 ${path.relative(dir, file)}（v${version}）`);
} else {
  if (!existsSync(file)) throw new Error('缺少基线，请先运行 npm run golden:update');
  const { frames, ...savedHeader } = JSON.parse(await readFile(file, 'utf8'));
  assert.deepEqual(savedHeader, header, '金标版本或采样参数不匹配');
  if (values.frame === undefined) assert.deepEqual(Object.keys(frames).sort(), Object.keys(current).sort(), '基线机位集合不匹配');
  const failures = [];
  for (const name of Object.keys(current)) {
    assert.ok(Object.hasOwn(frames, name), `缺少机位基线：${name}`);
    if (version === 2) assert.deepEqual(current[name].size, frames[name].size, `${name}: 原生尺寸偏离基线`);
    const channels = version === 2 ? ['base', 'final'] : ['final'];
    // v2 旧金标以及全不透明画面都省略 alpha。透明底的黑色轮廓用覆盖率验收。
    if (version === 2 && (current[name].alpha || frames[name].alpha)) channels.push('alpha');
    for (const pass of channels) {
      const label = `${name}/${pass}`;
      const opaque = pass === 'alpha' ? Array(GRID[0] * GRID[1]).fill(1) : undefined;
      const grid = version === 2 ? current[name][pass] ?? opaque : current[name];
      const ref = version === 2 ? frames[name][pass] ?? opaque : frames[name];
      assert.ok(Array.isArray(ref) && ref.length === grid.length &&
        ref.every(v => Number.isFinite(v) && v >= 0 && v <= 1), `${label}: 亮度基线缺失或损坏`);
      const differences = grid.map((v, i) => Math.abs(v - ref[i]));
      const worst = Math.max(...differences), at = differences.indexOf(worst);
      const ok = worst <= TOLERANCE + Number.EPSILON;
      console.log(`${ok ? '✅' : '❌'} ${label}  ${pass === 'alpha' ? '最大覆盖率差' : '最大亮度差'} ${worst.toFixed(3)}${ok ? '' : `，格 (${at % GRID[0]}, ${Math.floor(at / GRID[0])})`}`);
      if (!ok) failures.push(label);
    }
  }
  if (failures.length) process.exitCode = 1;
}
