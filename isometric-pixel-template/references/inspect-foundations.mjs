import { paletteCard } from './palette-card.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { writeFile } from 'node:fs/promises';
import { dataUrlToBuffer } from '../../tools/lib/capture.mjs';
import { measureNoise } from '../../tools/groundkit.mjs';

export async function checkFoundation(page, name, out) {
  if (name === 'native-kit') {
    const uri = await paletteCard(page, ['plaster', 'timber', 'tile', 'navy', 'canvas', 'cliff']);
    await writeFile(path.join(out, 'kit-ramps.png'), dataUrlToBuffer(uri));
  }
  if (name === 'thin-members') {
    const samples = await page.evaluate(() => {
      const p = window.__pixelScene,
        canvas = document.createElement('canvas');
      const [w, h] = p.view;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const read = () => {
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(p.renderer.domElement, 0, 0);
        return ctx.getImageData(0, 0, w, h).data;
      };
      const pixels = read();
      const solid = (x, y) => pixels[(y * w + x) * 4 + 3] === 255;
      const pole = w / 2 + 14;
      const widths = Array.from(
        { length: 18 },
        (_, i) => [-1, 0, 1].filter((dx) => solid(pole + dx, h / 2 + i - 6)).length
      );
      let cableColumns = 0;
      for (let x = pole + 2; x < pole + 57; x++) {
        if (Array.from({ length: 10 }, (_, i) => solid(x, h / 2 - 18 + i)).some(Boolean)) cableColumns++;
      }
      p.panBy(1, 0);
      const after = read();
      let changed = 0;
      // 检查一像素的右侧样条。左侧亚像素杆专门展示采样失败。
      for (let y = 0; y < h; y++)
        for (let x = w / 2; x < w - 1; x++) {
          if (pixels[(y * w + x + 1) * 4 + 3] !== after[(y * w + x) * 4 + 3]) changed++;
        }
      return { widths, cableColumns, changed };
    });
    assert.ok(
      samples.widths.every((w) => w === 1),
      '竖杆应逐行占 1 px ' + JSON.stringify(samples)
    );
    assert.equal(samples.cableColumns, 55, '横线与下垂部分须连续');
    assert.equal(samples.changed, 0, '相机平移后线杆覆盖应对齐');
    console.log('thin-members: 1 px stem, 55/55 cable columns, aligned pan');
  }
  if (name === 'outlines') {
    const result = await page.evaluate(() => {
      const p = window.__pixelScene,
        canvas = document.createElement('canvas');
      const [w, h] = p.view;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const read = () => {
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(p.renderer.domElement, 0, 0);
        return ctx.getImageData(0, 0, w, h).data;
      };
      const final = read();
      p.setPass('base');
      const base = read();
      const uri = p.renderer.domElement.toDataURL();
      p.setPass('final');
      const changes = [0, 0, 0],
        inks = [0, 0];
      for (let i = 0; i < base.length; i += 4) {
        const region = Math.min(2, Math.floor(((i / 4) % w) / (w / 3)));
        if (base[i] !== final[i] || base[i + 1] !== final[i + 1] || base[i + 2] !== final[i + 2])
          changes[region]++;
        const rgb = final[i] * 65536 + final[i + 1] * 256 + final[i + 2];
        if (region === 0 && rgb === 0x943928) inks[0]++;
        if (region === 1 && rgb === 0x293c75) inks[1]++;
      }
      return { uri, changes, inks };
    });
    assert.ok(
      result.inks.every((n) => n > 0),
      '分组线色应出现在对应建筑'
    );
    assert.equal(result.changes[2], 0, '免描边物件应保留自己的颜色');
    await writeFile(path.join(out, 'outlines-base.png'), dataUrlToBuffer(result.uri));
    console.log('outlines: two distinct group inks; exempt object unchanged');
  }
  if (name === 'edge-types') {
    const widths = await page.evaluate(() => {
      const p = window.__pixelScene,
        canvas = document.createElement('canvas');
      [canvas.width, canvas.height] = p.view;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      function read(pass) {
        p.setPass(pass);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(p.renderer.domElement, 0, 0);
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      }
      const base = read('base'),
        final = read('final');
      return [-32, 32].map((center) =>
        Array.from({ length: 12 }, (_, row) => {
          let count = 0;
          for (let dx = -4; dx < 4; dx++) {
            const i = 4 * ((canvas.height / 2 + row - 6) * canvas.width + canvas.width / 2 + center + dx);
            if (base[i] !== final[i] || base[i + 1] !== final[i + 1] || base[i + 2] !== final[i + 2])
              count++;
          }
          return count;
        })
      );
    });
    assert.ok(
      widths.every((rows) => rows.every((n) => n === 1)),
      'ID 接缝和同组折角应各占一列像素 ' + JSON.stringify(widths)
    );
    console.log('edge-types: 1 px coplanar ID seam and 1 px same-object crease');
  }
  if (name === 'flat-ground') {
    const field = await page.evaluate(() => {
      const p = window.__pixelScene,
        { gp } = p.world,
        lut = p.world.uniforms.tLut.value.image;
      const lum = Array.from({ length: lut.width }, (_, i) => {
        const j = (lut.width + i) * 4;
        return 0.299 * lut.data[j] + 0.587 * lut.data[j + 1] + 0.114 * lut.data[j + 2];
      });
      return { n: gp.n, d: [...gp.d], lum };
    });
    const noise = measureNoise(field, (i) => field.lum[i]);
    assert.ok(new Set(field.d).size >= 5 && noise.ratio <= 0.0012);
    console.log('flat-ground:', (100 * noise.ratio).toFixed(3) + '% isolated');
  }
}
