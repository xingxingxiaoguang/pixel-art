import { materialAt } from "../replay-map.js";

// Texture coordinates and edge noise are anchored in world space. Each chunk
// reads the same tile and four neighbors, regardless of how the grid is split.
const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const mod = (value, period) => ((value % period) + period) % period;
const snap = (value) => Math.round(value);

function noise(seed, x, z, side, step) {
  let hash = seed ^ Math.imul(x, 0x9e3779b1) ^ Math.imul(z, 0x85ebca77) ^ Math.imul(side * 65536 + step, 0xc2b2ae3d);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

export function chunkRect(t, size, bx, bz) {
  const column = bx * size, row = bz * size;
  return { column, row, columns: Math.min(size, t.width - column), rows: Math.min(size, t.height - row) };
}

export function paintTerrainChunk(t, rules, atlas, chunk, border = 0) {
  const { column, row, columns, rows } = chunk, scale = rules.texelsPerUnit;
  const cell = t.cellSize * scale;
  const canvas = document.createElement("canvas");
  canvas.width = columns * cell + border * 2;
  canvas.height = rows * cell + border * 2;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const wx = t.origin[0] * scale + column * cell - border, wz = t.origin[1] * scale + row * cell - border;
  if (t.boundary) {
    ctx.beginPath();
    for (const [x, z] of t.boundary) ctx.lineTo(x * scale - wx, z * scale - wz);
    ctx.closePath();
    ctx.clip();
  }
  const pattern = new Map();
  function paintRect(material, x, z, width, height) {
    if (!pattern.has(material)) {
      const [sx, sy, sw, sh] = rules.materials[material].rect;
      const tile = document.createElement("canvas");
      tile.width = sw; tile.height = sh;
      tile.getContext("2d").drawImage(atlas, sx, sy, sw, sh, 0, 0, sw, sh);
      const repeat = ctx.createPattern(tile, "repeat");
      repeat.setTransform(new DOMMatrix().translate(-mod(wx, sw), -mod(wz, sh)));
      pattern.set(material, repeat);
    }
    ctx.fillStyle = pattern.get(material);
    ctx.fillRect(x, z, width, height);
  }
  const decals = t.decals.map(({ rect: [x, z, width, height], ...decal }) => ({
    ...decal, x: snap(x * scale) - wx, z: snap(z * scale) - wz,
    right: snap((x + width) * scale) - wx, bottom: snap((z + height) * scale) - wz,
  })).filter(({ x, z, right, bottom }) => x < canvas.width && z < canvas.height && right > 0 && bottom > 0);
  const extra = Math.ceil(border / cell);
  const startRow = Math.max(row - extra, 0), endRow = Math.min(row + rows + extra, t.height);
  const startCol = Math.max(column - extra, 0), endCol = Math.min(column + columns + extra, t.width);
  for (let r = startRow; r < endRow; r++) for (let c = startCol; c < endCol; c++) {
    const x = (c - column) * cell + border, z = (r - row) * cell + border;
    const material = materialAt(t, c, r);
    if (!material) continue;
    paintRect(material, x, z, cell, cell);
    const edge = rules.materials[material].edge;
    if (edge) for (const [side, [dx, dz]] of directions.entries()) {
      if ((materialAt(t, c + dx, r + dz) ?? rules.outside) !== edge.into) continue;
      for (let step = 0; step < cell; step += edge.step) {
        const run = Math.min(edge.step, cell - step);
        const rough = Math.min(cell, 1 + Math.floor(noise(t.seed, wx + x, wz + z, side, step) * edge.width));
        paintRect(edge.into, x + (dx > 0 ? cell - rough : dz ? step : 0),
          z + (dz > 0 ? cell - rough : dx ? step : 0), dx ? rough : run, dz ? rough : run);
      }
    }
    for (const decal of decals) {
      if (decal.material && decal.material !== material) continue;
      const left = Math.max(x, decal.x), top = Math.max(z, decal.z);
      const right = Math.min(x + cell, decal.right), bottom = Math.min(z + cell, decal.bottom);
      if (left >= right || top >= bottom) continue;
      ctx.fillStyle = decal.color;
      ctx.fillRect(left, top, right - left, bottom - top);
    }
  }
  return canvas;
}
