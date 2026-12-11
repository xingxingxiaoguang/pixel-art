import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { expandFencePaths, normalizeReplayMap } from '../../tools/replay/replay-map.js';
import { readMapDocument } from '../../tools/replay/tiled-map.js';

const folder = fileURLToPath(new URL('../appendix/', import.meta.url));
const json = async (name) => JSON.parse(await readFile(path.join(folder, 'scene', name), 'utf8'));
const manifest = await json('manifest.json');
const native = await json(manifest.map);
const rules = await json(manifest.terrain.rules);
const tiled = normalizeReplayMap(await readMapDocument(await json(manifest.tiledMap)), rules, manifest.fenceKits);
const near = (a, b) => Math.abs(a - b) < 1e-8;
assert.deepEqual(tiled.terrain, native.terrain);
assert.deepEqual(tiled.fences, native.fences);
assert.deepEqual(tiled.spawn, native.spawn);
assert.equal(tiled.objects.length, native.objects.length);
for (const [i, object] of tiled.objects.entries()) {
  const expected = native.objects[i];
  for (const field of ['uid', 'asset', 'role']) assert.equal(object[field], expected[field]);
  for (const field of ['x', 'y', 'z', 'rotation']) assert(near(object[field] ?? 0, expected[field] ?? 0));
}
const fenceObjects = expandFencePaths(tiled.fences, manifest.fenceKits).objects;
assert.equal(fenceObjects.filter(({ asset }) => asset === 'fence-panel').length, 32);
assert(tiled.fences.some(({ openings }) => openings.some(({ width }) => width === 8)));
assert(tiled.objects.some(({ asset, role }) => asset === 'watertower' && role === 'tower'));
assert(tiled.objects.some(({ asset, role }) => asset === 'well' && role === 'water'));
assert.equal(tiled.objects.filter(({ uid }) => uid.startsWith('resident-')).length, 4);
assert(!manifest.frames.some(({ channels }) => Object.hasOwn(channels, 'shadow')));

const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.tmj': 'application/json', '.png': 'image/png', '.zip': 'application/zip' };
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
  const target = path.resolve(folder, relative);
  if (!target.startsWith(folder)) { response.writeHead(403).end(); return; }
  try {
    const content = await readFile(target);
    response.writeHead(200, { 'Content-Type': types[path.extname(target)] ?? 'application/octet-stream' }).end(content);
  } catch { response.writeHead(404).end(); }
});

let browser;
try {
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1250, height: 1000 } });
  const errors = [], requests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => requests.push(request.url()));
  async function ready() {
    await page.waitForFunction(() => window.__dusthavenReplay || window.__dusthavenReplayError);
    assert.equal(await page.evaluate(() => window.__dusthavenReplayError), undefined);
  }
  const checksum = () => page.evaluate(() => {
    const pixels = window.__dusthavenReplay.pixels();
    let hash = 2166136261;
    for (const byte of pixels) hash = Math.imul(hash ^ byte, 16777619);
    return hash;
  });
  const size = () => page.locator('#viewport canvas').evaluate(({ width, height }) => [width, height]);

  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await ready();
  assert(requests.some((url) => url.endsWith('/scene/map.tmj')));
  assert(!requests.some((url) => url.includes('replay-data.js')));
  assert.deepEqual(await size(), [960, 576]);
  const daylight = await checksum();
  assert.equal(await page.evaluate(() => window.__dusthavenReplay.scene.actors.length), native.objects.length + fenceObjects.length);
  await page.getByRole('button', { name: '月夜' }).click();
  assert.notEqual(await checksum(), daylight);
  await page.getByRole('button', { name: '午后' }).click();
  assert.equal(await checksum(), daylight);
  await page.getByRole('button', { name: '修理铺' }).click();
  assert.deepEqual(await size(), [360, 216]);
  await page.getByRole('button', { name: '水站广场' }).click();
  assert.deepEqual(await size(), [600, 360]);
  await page.getByLabel('查看通道').selectOption('normal');
  const normal = await checksum();
  await page.getByLabel('查看通道').selectOption('depth');
  assert.notEqual(await checksum(), normal);
  await page.getByLabel('查看通道').selectOption('color');
  await page.getByRole('button', { name: '聚落入口' }).click();
  const entry = await checksum();
  await page.locator('#viewport canvas').press('ArrowRight');
  assert.notEqual(await checksum(), entry);
  await page.getByRole('button', { name: '聚落全景' }).click();
  assert.equal(await checksum(), daylight);

  await page.context().setOffline(true);
  requests.length = 0;
  await page.goto(pathToFileURL(path.join(folder, 'index.html')).href);
  await ready();
  assert(requests.some((url) => url.endsWith('/replay-data.js')));
  assert(requests.every((url) => !/^https?:/.test(url)));
  assert.equal(await checksum(), daylight);
  assert.deepEqual(errors, []);
  console.log(`TMJ verified: ${native.objects.length} placed records, ${tiled.fences.length} fence paths, ${native.objects.length + fenceObjects.length} rendered instances.`);
  console.log('Local and served replay pixels match. Named views, panning, real-time light and channel controls passed.');
} finally {
  await browser?.close();
  await new Promise((done) => server.close(done));
}
