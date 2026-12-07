// 共用的截图底座：playwright 打开 index.html，按 art.json 的机位出原生 480×270 帧。
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PW_CANDIDATES = [
  process.env.PLAYWRIGHT_PATH,
  '/Users/xxxg/.npm/_npx/31e32ef8478fbf80/node_modules/playwright/index.mjs',
  '/Users/xxxg/.npm/_npx/31e32ef8478fbf80/node_modules/playwright-core/index.mjs',
].filter(Boolean);

export async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* 继续找本地缓存 */ }
  for (const c of PW_CANDIDATES) {
    try { return await import(pathToFileURL(c).href); } catch { /* 下一个 */ }
  }
  throw new Error('找不到 playwright。装一个（npm i -D playwright）或设置 PLAYWRIGHT_PATH 指向它的 index.mjs');
}

export async function openScene(htmlPath) {
  const { chromium } = await loadPlaywright();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(pathToFileURL(path.resolve(htmlPath)).href);
  await page.waitForFunction('window.__frames > 6', null, { timeout: 30000 });
  return { browser, page, errors };
}

export async function frameNames(page) {
  return page.evaluate(() => window.__wasteland.frameNames());
}

// 切到某帧并等两帧渲染完成，返回原生 480×270 的 dataURL
export async function grab(page, name) {
  return page.evaluate(async (frame) => {
    const w = window.__wasteland;
    if (frame) w.setFrame(frame);
    else w.setZoom(0);
    w.freeze(0.75);
    await new Promise(r => setTimeout(r, 220));
    return document.getElementById('view').toDataURL('image/png');
  }, name ?? null);
}

export async function grabPreview(page, name, width = 960) {
  return page.evaluate(async ({ frame, width }) => {
    const w = window.__wasteland;
    if (frame) w.setFrame(frame); else w.setZoom(0);
    w.freeze(0.75);
    await new Promise(r => setTimeout(r, 220));
    const src = document.getElementById('view');
    const scale = Math.max(1, Math.round(width / src.width));
    const c = document.createElement('canvas');
    c.width = src.width * scale; c.height = src.height * scale;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  }, { frame: name ?? null, width });
}

export function dataUrlToBuffer(url) {
  return Buffer.from(url.split(',')[1], 'base64');
}
