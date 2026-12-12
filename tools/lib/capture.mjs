// 共用的截图底座：playwright 打开 index.html，按 art.json 的机位出原生分辨率帧。
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const PW_CANDIDATES = [
  process.env.PLAYWRIGHT_PATH,
  '/Users/xxxg/.npm/_npx/31e32ef8478fbf80/node_modules/playwright/index.mjs',
  '/Users/xxxg/.npm/_npx/31e32ef8478fbf80/node_modules/playwright-core/index.mjs',
].filter(Boolean);

export function renderPage(dir) {
  const config = path.join(dir, 'src/art.json');
  const baked = existsSync(config) && JSON.parse(readFileSync(config, 'utf8')).bake;
  return path.join(dir, baked ? 'render.html' : 'index.html');
}

export async function loadPlaywright(sceneDir = process.cwd()) {
  const local = createRequire(path.join(sceneDir, 'package.json'));
  try { return local('playwright'); } catch { /* 继续找仓库依赖 */ }
  try { return await import('playwright'); } catch { /* 继续找本地缓存 */ }
  for (const c of PW_CANDIDATES) {
    try { return await import(pathToFileURL(c).href); } catch { /* 下一个 */ }
  }
  throw new Error('找不到 playwright。装一个（npm i -D playwright）或设置 PLAYWRIGHT_PATH 指向它的 index.mjs');
}

export async function openScene(htmlPath, {sceneDir = path.dirname(path.resolve(htmlPath)), init} = {}) {
  const { chromium } = await loadPlaywright(sceneDir);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    if (init) await page.addInitScript(init);
    await page.goto(pathToFileURL(path.resolve(htmlPath)).href);
    await page.waitForFunction('window.__pixelScene || window.__frames > 6 || window.__pixelSceneError', null, { timeout: 30000 });
    const error = await page.evaluate(() => window.__pixelSceneError);
    if (error) throw new Error(error);
    return { browser, page, errors };
  } catch (error) {
    await browser.close();
    throw error;
  }
}

export async function frameNames(page) {
  return page.evaluate(() => (window.__pixelScene ?? window.__wasteland).frameNames());
}

// 两张 PNG 取自同一次定帧；预览只放大原图像素。
export async function grabPair(page, name, { pass = 'final', time = 0.75 } = {}) {
  return page.evaluate(({ frame, pass, time }) => {
    const scene = window.__pixelScene ?? window.__wasteland;
    if (frame) scene.setFrame(frame); else scene.setZoom(0);
    if (scene.setPass) scene.setPass(pass);
    else if (pass !== 'final') throw new Error('当前场景只支持 final 渲染层');
    scene.freeze(time);
    const src = document.getElementById('view');
    const preview = document.createElement('canvas');
    preview.width = src.width * 2; preview.height = src.height * 2;
    const ctx = preview.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, preview.width, preview.height);
    return { raw: src.toDataURL('image/png'), preview: preview.toDataURL('image/png') };
  }, { frame: name ?? null, pass, time });
}

export function dataUrlToBuffer(url) {
  return Buffer.from(url.split(',')[1], 'base64');
}
