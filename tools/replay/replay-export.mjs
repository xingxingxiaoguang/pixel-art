import { writeFile } from "node:fs/promises";
import path from "node:path";
import { MaxRectsPacker } from "maxrects-packer";
import sharp from "sharp";

export async function writeTerrainAssets(sources, settings, destination) {
  const names = Object.keys(settings.materials);
  let x = 0, height = 0;
  const materials = {}, composite = [];
  for (const name of names) {
    const { width, height: h, png } = sources[name];
    materials[name] = { ...settings.materials[name], rect: [x, 0, width, h] };
    composite.push({ input: Buffer.from(png, "base64"), left: x, top: 0 });
    x += width;
    height = Math.max(height, h);
  }
  const atlas = "terrain.png", rules = "terrain.json";
  await sharp({ create: { width: x, height, channels: 4, background: "#00000000" } })
    .composite(composite).png().toFile(path.join(destination, atlas));
  await writeFile(path.join(destination, rules), JSON.stringify({
    version: 1, ...settings, materials, atlas,
  }, null, 2));
  return { atlas, rules };
}

export async function packSpriteAtlases(records, { atlasSize, destination, prefix }) {
  // Use the same established packing algorithm as AssetPack, with sharp for PNG
  // composition. No image rotation, automatic trimming, resizing or lossy encoding.
  const packer = new MaxRectsPacker(atlasSize, atlasSize, 2, {
    smart: true, pot: true, square: false, allowRotation: false,
  });
  packer.addArray(records.map((record) => ({ width: record.width, height: record.height, data: record })));
  const atlases = [];
  const files = [];
  for (const [index, bin] of packer.bins.entries()) {
    const name = `${prefix}-${index}`;
    const frames = {};
    const composite = [];
    for (const rect of bin.rects) {
      const { name: frameName, buffer, width, height, pivot } = rect.data;
      if (rect.oversized || width > atlasSize || height > atlasSize) throw new Error(`Atlas frame too large: ${frameName}`);
      composite.push({ input: buffer, left: rect.x, top: rect.y });
      frames[frameName] = {
        frame: { x: rect.x, y: rect.y, w: width, h: height },
        rotated: false, trimmed: false,
        spriteSourceSize: { x: 0, y: 0, w: width, h: height },
        sourceSize: { w: width, h: height },
        pivot: { x: pivot.x / width, y: pivot.y / height },
      };
    }
    await sharp({ create: { width: bin.width, height: bin.height, channels: 4, background: "#00000000" } })
      .composite(composite).png().toFile(path.join(destination, `${name}.png`));
    await writeFile(path.join(destination, `${name}.json`), JSON.stringify({
      frames,
      meta: { app: "MaxRects + sharp", version: "1", image: `${name}.png`, format: "RGBA8888", size: { w: bin.width, h: bin.height }, scale: "1" },
    }));
    atlases.push(`${name}.json`);
    files.push(`${name}.json`, `${name}.png`);
  }
  return { atlases, files };
}
