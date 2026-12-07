// 教学色卡直接取本次渲染绑定的 LUT；不会维护一份容易过期的 RGB 表。
export async function paletteCard(page, names) {
  return page.evaluate((names) => {
    const { palette, uniforms } = window.__pixelScene.world;
    const { data, width, height } = uniforms.tLut.value.image;
    const canvas = document.createElement('canvas'),
      cell = 14,
      gap = 2;
    canvas.width = names.length * (cell + gap) - gap;
    canvas.height = height * (cell + gap) - gap;
    const ctx = canvas.getContext('2d');
    names.forEach((name, col) => {
      const id = palette.M[name];
      if (!Number.isInteger(id)) throw new Error('Unknown swatch ' + name);
      for (let row = 0; row < height; row++) {
        const offset = (row * width + id) * 4;
        ctx.fillStyle = 'rgb(' + Array.from(data.subarray(offset, offset + 3)).join(',') + ')';
        ctx.fillRect(col * (cell + gap), row * (cell + gap), cell, cell);
      }
    });
    return canvas.toDataURL('image/png');
  }, names);
}
