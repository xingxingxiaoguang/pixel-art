// 验证成品入口能离线播放，静帧与烘焙源逐像素一致，平移只移动已烘焙的像素。
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

export async function verifyBake(dir, renderer, names, { time = 0.75, count = 1 }) {
  const viewer = await renderer.context().browser().newPage({ offline: true, reducedMotion: 'reduce' });
  try {
    await viewer.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        if (kind.includes('webgl')) throw new Error('二维交付页请求了 WebGL');
        return original.call(this, kind, ...args);
      };
    });
    for (const name of names) {
      const { size, uri } = await renderer.evaluate(({ name, time }) => {
        const p = window.__pixelScene;
        if (name === null) p.setZoom(0); else p.setFrame(name);
        p.setPass('final');
        p.freeze(time);
        return { size: p.view, uri: document.getElementById('view').toDataURL() };
      }, { name, time });
      const [width, height] = size;
      await viewer.setViewportSize({ width, height });
      const url = pathToFileURL(path.join(dir, 'index.html'));
      url.hash = name ?? '';
      await viewer.goto(url.href);
      await viewer.locator('img').evaluate(img => img.decode());
      const screenshot = async () => 'data:image/png;base64,' + (await viewer.screenshot({
        omitBackground: true, style: '[data-scene-control] { visibility: hidden; }',
      })).toString('base64');
      const still = await screenshot();
      await viewer.evaluate(() => window.__pixelBake.panBy(1, 0));
      const moved = await screenshot();
      const mismatches = await viewer.evaluate(async ({ uri, still, moved, width, height }) => {
        async function pixels(url) {
          const img = new Image();
          img.src = url;
          await img.decode();
          const canvas = document.createElement('canvas');
          canvas.width = width; canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          return new Uint32Array(ctx.getImageData(0, 0, width, height).data.buffer);
        }
        const [source, a, b] = await Promise.all([uri, still, moved].map(pixels));
        let stillDiff = 0, panDiff = 0;
        for (let i = 0; i < a.length; i++) {
          if (source[i] !== a[i]) stillDiff++;
          if (i % width < width - 1 && a[i + 1] !== b[i]) panDiff++;
        }
        return [stillDiff, panDiff];
      }, { uri, still, moved, width, height });
      assert.deepEqual(mismatches, [0, 0], `${name ?? 'view'}: 静帧或平移重叠区存在像素差异`);
      if (count > 1) {
        await viewer.emulateMedia({ reducedMotion: 'no-preference' });
        await viewer.waitForFunction(() => document.querySelector('img').src.startsWith('data:image/webp;'));
        await viewer.locator('img').evaluate(img => img.decode());
        await viewer.emulateMedia({ reducedMotion: 'reduce' });
      }
      console.log(`✅ ${name ?? 'view'}/bake  静帧与平移重叠区均为 0 个差异像素`);
    }
  } finally {
    await viewer.close();
  }
}
