// 共用的截图底座：playwright 打开 index.html，按 art.json 的机位出原生分辨率帧。
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';

export function renderPage(dir) {
  const config = path.join(dir, 'src/art.json');
  const baked = existsSync(config) && JSON.parse(readFileSync(config, 'utf8')).bake;
  return path.join(dir, baked ? 'render.html' : 'index.html');
}

export async function openScene(htmlPath) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  try {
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
