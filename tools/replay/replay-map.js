// Outdoor replay data. This module runs in Node and in a browser without a renderer.
const pair = (value, test = Number.isFinite) =>
  Array.isArray(value) && value.length === 2 && value.every(test);
const id = (value) => typeof value === "string" && /^[\w-]+$/.test(value);
const rotation = (degrees) => ((degrees % 360) + 360) % 360;
const chunkRows = new WeakMap();
const check = (condition, message) => {
  if (!condition) throw new Error(`Invalid replay map: ${message}`);
};

function indexChunks(terrain) {
  const rows = new Map();
  for (const chunk of terrain.chunks) {
    for (let row = chunk.row; row < chunk.row + chunk.height; row++) {
      if (!rows.has(row)) rows.set(row, []);
      rows.get(row).push(chunk);
    }
  }
  for (const entries of rows.values()) {
    entries.sort((a, b) => a.column - b.column);
    check(entries.every((chunk, index) => !index ||
      chunk.column >= entries[index - 1].column + entries[index - 1].width), "overlapping terrain chunks");
  }
  chunkRows.set(terrain, rows);
  return rows;
}

export function materialAt(terrain, column, row) {
  if (column < 0 || row < 0 || column >= terrain.width || row >= terrain.height) return undefined;
  if (terrain.tiles) return terrain.palette[terrain.tiles[row * terrain.width + column]];
  const rows = chunkRows.get(terrain) ?? indexChunks(terrain);
  const chunks = rows.get(row);
  if (!chunks) return undefined;
  let left = 0, right = chunks.length;
  while (left < right) {
    const middle = Math.floor((left + right) / 2), chunk = chunks[middle];
    if (column < chunk.column) right = middle;
    else if (column >= chunk.column + chunk.width) left = middle + 1;
    else return terrain.palette[chunk.tiles[(row - chunk.row) * chunk.width + column - chunk.column]];
  }
  return undefined;
}

function firstTerrainPoint(terrain) {
  const { origin, cellSize } = terrain;
  const regions = terrain.tiles ? [{ ...terrain, column: 0, row: 0 }] : terrain.chunks;
  for (const region of regions) {
    for (const [index, tile] of region.tiles.entries()) {
      if (tile < 0) continue;
      const x = origin[0] + (region.column + index % region.width + 0.5) * cellSize;
      const z = origin[1] + (region.row + Math.floor(index / region.width) + 0.5) * cellSize;
      if (containsTerrain(terrain, x, z)) return [x, z];
    }
  }
  return undefined;
}

export function normalizeReplayMap(map, terrainRules, kits) {
  const t = map?.terrain && { ...map.terrain };
  check(map?.version === 2 && t, "expected replay map version 2");
  check(pair(t.origin, Number.isSafeInteger) && [t.width, t.height, t.cellSize, t.seed].every(Number.isSafeInteger) &&
    t.width > 0 && t.height > 0 && t.cellSize > 0 && t.cellSize * terrainRules.texelsPerUnit <= 1024 &&
    Number.isSafeInteger(t.origin[0] + t.width * t.cellSize) && Number.isSafeInteger(t.origin[1] + t.height * t.cellSize),
  "terrain needs an integer origin, positive width, height and cell size, and an integer seed");
  check(Array.isArray(t.palette) && t.palette.length && new Set(t.palette).size === t.palette.length &&
    t.palette.every((material) => typeof material === "string" && Object.hasOwn(terrainRules.materials, material)), "unknown or duplicate terrain material");
  const validTiles = (region) => Array.isArray(region.tiles) && region.tiles.length === region.width * region.height &&
    region.tiles.every((tile) => Number.isInteger(tile) && tile >= -1 && tile < t.palette.length);
  if (t.chunks !== undefined) {
    check(t.tiles === undefined && Array.isArray(t.chunks) && t.chunks.length > 0 && t.chunks.every((chunk) =>
      chunk && [chunk.column, chunk.row, chunk.width, chunk.height].every(Number.isSafeInteger) &&
      chunk.column >= 0 && chunk.row >= 0 && chunk.width > 0 && chunk.height > 0 &&
      chunk.column + chunk.width <= t.width && chunk.row + chunk.height <= t.height && validTiles(chunk)), "invalid terrain chunks");
    indexChunks(t);
  } else check(validTiles(t), "tile count or palette index");
  check(t.boundary === undefined || (Array.isArray(t.boundary) && t.boundary.length >= 3 && t.boundary.every((point) => pair(point))), "boundary polygon");
  const decals = t.decals ?? [];
  check(Array.isArray(decals) && decals.every((decal) => {
    const r = decal?.rect;
    return Array.isArray(r) && r.length === 4 && r.every(Number.isFinite) && r[2] > 0 && r[3] > 0 &&
      /^#[0-9a-f]{6}$/i.test(decal.color) && (decal.material === undefined || t.palette.includes(decal.material));
  }), "ground decals");
  const objects = map.objects ?? [], fences = map.fences ?? [];
  t.decals = decals;
  const center = [t.origin[0] + t.width * t.cellSize / 2, t.origin[1] + t.height * t.cellSize / 2];
  const spawn = map.spawn ?? (containsTerrain(t, ...center) ? center : firstTerrainPoint(t));
  check(pair(spawn) && containsTerrain(t, ...spawn), "spawn lies outside terrain");
  const uids = new Set();
  check(Array.isArray(objects) && objects.every((object) => {
    if (!object || !id(object.uid) || uids.has(object.uid) || !id(object.asset) ||
        ![object.x, object.y ?? 0, object.z, object.rotation ?? 0].every(Number.isFinite) ||
        (object.role !== undefined && typeof object.role !== "string")) return false;
    uids.add(object.uid);
    return true;
  }), "object records or duplicate IDs");
  expandFencePaths(fences, kits);
  return {
    version: 2, name: typeof map.name === "string" ? map.name : "Untitled map",
    terrain: t, spawn,
    objects: objects.map((object) => ({ ...object, rotation: rotation(object.rotation ?? 0) })),
    fences: fences.map((fence) => ({ ...fence, closed: fence.closed ?? false, openings: fence.openings ?? [] })),
  };
}

export function containsTerrain(terrain, x, z) {
  const { origin, width, height, cellSize, boundary } = terrain;
  if (x < origin[0] || z < origin[1] || x >= origin[0] + width * cellSize || z >= origin[1] + height * cellSize) return false;
  if (!materialAt(terrain, Math.floor((x - origin[0]) / cellSize), Math.floor((z - origin[1]) / cellSize))) return false;
  if (!boundary) return true;
  let inside = false;
  for (let i = 0, j = boundary.length - 1; i < boundary.length; j = i++) {
    const [a, b] = boundary[i], [c, d] = boundary[j];
    if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) inside = !inside;
  }
  return inside;
}

// The straight asset runs along local +X. Paths may turn at any bay boundary.
// An opening removes bays. Its optional gate is a single reusable module.
export function expandFencePaths(paths, kits) {
  check(Array.isArray(paths), "fences must be an array");
  const objects = [], colliders = [], ids = new Set(), nodes = new Map(), bays = new Set();
  for (const fence of paths) {
    check(fence && id(fence.id) && !ids.has(fence.id) && id(fence.kit) && Object.hasOwn(kits, fence.kit), "fence ID or kit");
    ids.add(fence.id);
    const kit = kits[fence.kit], { points, closed = false, openings = [] } = fence;
    check(Array.isArray(points) && points.length >= (closed ? 3 : 2) &&
      points.every((point) => pair(point, Number.isSafeInteger)) && typeof closed === "boolean" &&
      Array.isArray(openings), `fence ${fence.id} path`);
    const segments = points.length - Number(!closed);
    const bySegment = Array.from({ length: segments }, () => []);
    for (const opening of openings) {
      check(opening && Number.isInteger(opening.segment) && opening.segment >= 0 &&
        opening.segment < segments, `fence ${fence.id} opening segment`);
      bySegment[opening.segment].push(opening);
    }

    function node(x, z, axis, gate = false) {
      const key = `${fence.kit}:${x},${z}`;
      if (!nodes.has(key)) nodes.set(key, { kit, x, z, axes: new Set(), gate });
      const entry = nodes.get(key);
      entry.axes.add(axis);
      entry.gate ||= gate;
    }
    function module(asset, segment, offset, x, z, rotation, width = 0) {
      const uid = `fence:${fence.id}:${segment}:${offset}`;
      objects.push({ uid, asset, x, z, rotation, ...(width ? {} : { assetCollision: true }) });
      if (width) colliders.push({
        uid, x, z, halfX: width / 2, halfZ: kit.thickness / 2, angle: rotation * Math.PI / 180,
      });
    }
    for (const [segment, gaps] of bySegment.entries()) {
      const [x0, z0] = points[segment], [x1, z1] = points[(segment + 1) % points.length];
      const dx = Math.sign(x1 - x0), dz = Math.sign(z1 - z0);
      const length = Math.abs(x1 - x0) + Math.abs(z1 - z0);
      check((Boolean(dx) !== Boolean(dz)) && length % kit.step === 0, `fence ${fence.id} segment ${segment} must be axis-aligned and a multiple of ${kit.step}`);
      const heading = dx > 0 ? 0 : dx < 0 ? 180 : dz < 0 ? 90 : 270;
      gaps.sort((a, b) => a.offset - b.offset);
      let end = -1;
      for (const { offset, width, gate } of gaps) {
        check(Number.isInteger(offset) && offset >= 0 && offset > end && offset % kit.step === 0 &&
          Number.isInteger(width) && width > 0 && width % kit.step === 0 && offset + width <= length,
        `fence ${fence.id} opening range (leave a bay between openings)`);
        end = offset + width;
        if (gate !== undefined) {
          const insert = id(gate) && Object.hasOwn(kit.gates, gate) && kit.gates[gate];
          check(insert?.width === width, `fence ${fence.id} fitting for ${width} m opening`);
          module(insert.asset, segment, offset, x0 + dx * (offset + width / 2), z0 + dz * (offset + width / 2), heading);
        }
      }
      let gapIndex = 0;
      for (let offset = 0; offset <= length; offset += kit.step) {
        const gap = gaps[gapIndex];
        const inGap = gap && offset >= gap.offset && offset <= gap.offset + gap.width;
        const x = x0 + dx * offset, z = z0 + dz * offset;
        if (!inGap || offset === gap.offset || offset === gap.offset + gap.width) node(x, z, dx ? "x" : "z", inGap && gap.gate !== undefined);
        if (inGap && offset === gap.offset + gap.width) gapIndex++;
        const open = inGap && offset < gap.offset + gap.width;
        if (offset === length) continue;
        const mx = x + dx * kit.step / 2, mz = z + dz * kit.step / 2;
        const bay = `${mx},${mz}:${dx ? "x" : "z"}:${kit.step}`;
        check(!bays.has(bay), `fence ${fence.id} repeats a bay at ${mx}, ${mz}`);
        bays.add(bay);
        if (!open) module(kit.panel, segment, offset, mx, mz, dx ? 0 : 90, kit.step);
      }
    }
  }
  for (const [key, node] of nodes) {
    const { kit, x, z, axes, gate } = node, uid = `fence:post:${key}`;
    if (gate) continue;
    objects.push({ uid, asset: axes.size > 1 ? kit.corner : kit.post, x, z, rotation: 0 });
    colliders.push({ uid, x, z, halfX: kit.postWidth / 2, halfZ: kit.postWidth / 2 });
  }
  return { objects, colliders };
}

export function missingMapAssets(map, assets, kits) {
  const { objects } = expandFencePaths(map.fences, kits);
  return [...new Set([...map.objects, ...objects].map(({ asset }) => asset))].filter((asset) => !Object.hasOwn(assets, asset));
}
