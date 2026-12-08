// Tiled interchange for replay maps. Pixi renders the normalized layout with
// the scene's own materials, camera, depth and lighting.
const classes = new Set(["Asset", "Spawn", "Fence", "Opening", "Boundary", "Decal"]);
const properties = ({ properties = [] }) => Object.fromEntries(properties.map(({ name, value }) => [name, value]));
const prop = (name, value, type = typeof value === "number" ? (Number.isInteger(value) ? "int" : "float") :
  typeof value === "boolean" ? "bool" : "string") => ({ name, value, type });
const check = (condition, message) => {
  if (!condition) throw new Error(`Invalid Tiled replay map: ${message}`);
};

function* layerTree(layers, x = 0, y = 0) {
  for (const layer of layers) {
    const offset = [x + layer.offsetx, y + layer.offsety];
    if (layer.type === "group") yield* layerTree(layer.layers, ...offset);
    else yield { layer, offset };
  }
}

function jsonProperty(value, fallback, label) {
  if (value === undefined) return fallback;
  check(typeof value === "string", `${label} must be a JSON string property`);
  try { return JSON.parse(value); }
  catch { throw new Error(`Invalid Tiled replay map: ${label} contains invalid JSON`); }
}

export async function readMapDocument(document, { readTileset, name } = {}) {
  if (document?.type !== "map" || !Array.isArray(document.layers)) return document;
  const { parseMapAsync } = await import("pixi-tiledmap");
  const sources = [...new Set((document.tilesets ?? []).flatMap(({ source }) => source ? [source] : []))];
  check(!sources.length || readTileset, "external TSJ files need a tileset reader");
  const externalTilesets = new Map(await Promise.all(sources.map(async (source) => {
    const tileset = await readTileset(source);
    check(tileset?.type === "tileset", `${source} must be a JSON tileset (.tsj)`);
    return [source, tileset];
  })));
  const map = await parseMapAsync(document, { externalTilesets });
  const settings = properties(map);
  check(settings.replayVersion === undefined || settings.replayVersion === 1, "unsupported replayVersion");
  check(["orthogonal", "isometric"].includes(map.orientation), "use an orthogonal or projected isometric map");
  const cellSize = settings.cellSize ?? 2, seed = settings.seed ?? 0;
  const worldOrigin = [settings.originX ?? 0, settings.originZ ?? 0];
  const origin = [...worldOrigin];
  const pxX = map.orientation === "isometric" ? map.tileheight : map.tilewidth, pxZ = map.tileheight;
  check(Number.isSafeInteger(cellSize) && cellSize > 0 && pxX > 0 && pxZ > 0, "invalid grid size");
  const dx = (x) => x * cellSize / pxX, dz = (y) => y * cellSize / pxZ;
  const layers = [...layerTree(map.layers)];
  const tiles = layers.filter(({ layer }) => layer.type === "tilelayer");
  const named = tiles.filter(({ layer }) => layer.name.toLowerCase() === "terrain" || layer.class === "Terrain");
  const ground = named.length ? named : tiles;
  check(ground.length === 1, "expected a single Terrain tile layer");
  const { layer, offset: [layerX, layerY] } = ground[0];
  check(map.orientation === "orthogonal" || (layerX === 0 && layerY === 0), "isometric terrain layer must have zero offset");
  origin[0] += dx(layerX);
  origin[1] += dz(layerY);

  const palette = jsonProperty(settings.terrainPalette, [], "terrainPalette");
  check(Array.isArray(palette) && palette.every((entry) => typeof entry === "string"), "terrainPalette");
  const gidToMaterial = new Map();
  function materialIndex(tile) {
    if (!tile) return -1;
    check(!tile.horizontalFlip && !tile.verticalFlip && !tile.diagonalFlip && !tile.rotatedHex120,
      `terrain GID ${tile.gid} has a transform; terrain materials use world texture axes`);
    if (!gidToMaterial.has(tile.gid)) {
      const definition = map.tilesets[tile.tilesetIndex]?.tiles.get(tile.localId);
      const material = definition && properties(definition).material;
      check(typeof material === "string" && material.length, `terrain GID ${tile.gid} needs a tile material property`);
      if (!palette.includes(material)) palette.push(material);
      gidToMaterial.set(tile.gid, palette.indexOf(material));
    }
    return gidToMaterial.get(tile.gid);
  }

  const terrain = { origin, width: layer.width || map.width, height: layer.height || map.height, cellSize, seed, palette };
  if (layer.chunks) {
    const chunks = layer.chunks.filter((chunk) => chunk.tiles.some(Boolean));
    check(chunks.length, "empty infinite Terrain layer");
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const chunk of chunks) {
      x0 = Math.min(x0, chunk.x); z0 = Math.min(z0, chunk.y);
      x1 = Math.max(x1, chunk.x + chunk.width); z1 = Math.max(z1, chunk.y + chunk.height);
    }
    const { gridWidth, gridHeight } = settings;
    if (gridWidth !== undefined || gridHeight !== undefined) {
      check([gridWidth, gridHeight].every((size) => Number.isSafeInteger(size) && size > 0), "invalid sparse map extent");
      x0 = Math.min(0, x0); z0 = Math.min(0, z0);
      x1 = Math.max(gridWidth, x1); z1 = Math.max(gridHeight, z1);
    }
    terrain.origin = [origin[0] + x0 * cellSize, origin[1] + z0 * cellSize];
    terrain.width = x1 - x0;
    terrain.height = z1 - z0;
    terrain.chunks = chunks.map((chunk) => ({
      column: chunk.x - x0, row: chunk.y - z0, width: chunk.width, height: chunk.height, tiles: chunk.tiles.map(materialIndex),
    }));
  } else terrain.tiles = layer.tiles.map(materialIndex);

  const objects = [], fences = [], decals = [], openings = [], fenceIds = new Map();
  let spawn;
  for (const { layer, offset: [ox, oz] } of layers) {
    if (layer.type !== "objectgroup") continue;
    check(map.orientation === "orthogonal" || (ox === 0 && oz === 0), "isometric object layers must have zero offset");
    for (const object of layer.objects) {
      const data = properties(object);
      const kind = classes.has(object.type) ? object.type : typeof data.asset === "string" ? "Asset" : null;
      if (!kind) {
        check(settings.replayVersion !== 1 || !["Objects", "Fences and openings", "Spawn and boundary", "Ground decals"].includes(layer.name),
          `unknown replay object class on ${layer.name} (ID ${object.id})`);
        continue;
      }
      const at = (x, z) => [worldOrigin[0] + dx(ox) + dx(x), worldOrigin[1] + dz(oz) + dz(z)];
      const [x, z] = at(object.x, object.y);
      const points = (list) => list.map((p) => at(object.x + p.x, object.y + p.y));
      if (kind === "Asset") {
        check(object.point, `Asset ${object.id} must be a point at its foot pivot`);
        const { replayData, uid, asset, y, role, ...extras } = data;
        const nested = jsonProperty(replayData, {}, `Asset ${object.id} replayData`);
        check(nested && typeof nested === "object" && !Array.isArray(nested), "Asset replayData must be an object");
        objects.push({ ...extras, ...nested, uid: uid ?? `tiled-${object.id}`, asset,
          x, z, rotation: -object.rotation, ...(y === undefined ? {} : { y }), ...(role === undefined ? {} : { role }) });
      } else if (kind === "Spawn") {
        check(object.point && !spawn, "expected at most one Spawn point");
        spawn = [x, z];
      } else if (kind === "Fence") {
        const route = object.polyline ?? object.polygon;
        check(route && !object.rotation, `Fence ${object.id} must be a polyline or polygon with no rotation`);
        const fence = { id: data.uid ?? `tiled-${object.id}`, kit: data.kit, points: points(route),
          closed: Boolean(object.polygon), openings: [] };
        fences.push(fence);
        fenceIds.set(object.id, fence);
      } else if (kind === "Opening") {
        check(object.point, `Opening ${object.id} must be a point`);
        openings.push(data);
      } else if (kind === "Boundary") {
        check(object.polygon && !object.rotation && !terrain.boundary, "expected at most one unrotated Boundary polygon");
        terrain.boundary = points(object.polygon);
      } else if (kind === "Decal") {
        check(!object.rotation && object.width > 0 && object.height > 0, `Decal ${object.id} must be an unrotated rectangle`);
        const color = typeof data.color === "string" && data.color.replace(/^#ff([a-f0-9]{6})$/i, "#$1");
        decals.push({ rect: [x, z, dx(object.width), dz(object.height)], color,
          ...(data.material === undefined ? {} : { material: data.material }) });
      }
    }
  }
  for (const { fence: id, segment, offset, width, gate } of openings) {
    check(fenceIds.has(id), "Opening fence must reference a Fence object ID");
    fenceIds.get(id).openings.push({ segment, offset, width, ...(gate === undefined ? {} : { gate }) });
  }
  terrain.decals = decals;
  return { version: 2, name: settings.sceneName ?? name, terrain, spawn, objects, fences };
}

export function writeTiledMap(map, rules, image = rules.atlas) {
  const { terrain, name, spawn, objects, fences } = map;
  const { origin, width, height, cellSize, seed } = terrain;
  // Power-of-two units preserve world-space placements on a JSON round trip.
  const ppu = 32, tileSize = cellSize * ppu;
  const materials = [...new Set([...terrain.palette, ...Object.keys(rules.materials)])];
  let imagewidth = 0, imageheight = 0;
  for (const { rect: [x, y, w, h] } of Object.values(rules.materials)) {
    imagewidth = Math.max(imagewidth, x + w);
    imageheight = Math.max(imageheight, y + h);
  }
  const gid = (index) => index < 0 ? 0 : index + 1;
  const layer = (id, name, type, data) => ({ id, name, type, visible: true, opacity: 1, x: 0, y: 0, ...data });
  let nextobjectid = 1;
  const place = (type, name, [x, z], shape) => ({
    id: nextobjectid++, name, type, x: x * ppu, y: z * ppu,
    width: 0, height: 0, visible: true, rotation: 0, ...shape,
  });
  const route = (points) => points.map(([x, z]) => ({ x: (x - points[0][0]) * ppu, y: (z - points[0][1]) * ppu }));
  const props = objects.map(({ uid, asset, x, y, z, rotation, role, ...extras }) => {
    const metadata = [prop("uid", uid), prop("asset", asset)];
    if (y !== undefined) metadata.push(prop("y", y));
    if (role !== undefined) metadata.push(prop("role", role));
    const nested = Object.create(null);
    for (const [key, value] of Object.entries(extras)) {
      if (["string", "number", "boolean"].includes(typeof value) && key !== "replayData") metadata.push(prop(key, value));
      else nested[key] = value;
    }
    if (Object.keys(nested).length) metadata.push(prop("replayData", JSON.stringify(nested)));
    return place("Asset", asset, [x, z], { point: true, rotation: (360 - rotation) % 360, properties: metadata });
  });
  const paths = [];
  for (const fence of fences) {
    const path = place("Fence", fence.id, fence.points[0], {
      [fence.closed ? "polygon" : "polyline"]: route(fence.points),
      properties: [prop("uid", fence.id), prop("kit", fence.kit)],
    });
    paths.push(path);
    for (const { segment, offset, width, gate } of fence.openings ?? []) {
      const [x0, z0] = fence.points[segment], [x1, z1] = fence.points[(segment + 1) % fence.points.length];
      const distance = offset + width / 2;
      const metadata = [prop("fence", path.id, "object"), prop("segment", segment), prop("offset", offset), prop("width", width)];
      if (gate !== undefined) metadata.push(prop("gate", gate));
      paths.push(place("Opening", gate ?? "Gap", [x0 + Math.sign(x1 - x0) * distance, z0 + Math.sign(z1 - z0) * distance],
        { point: true, properties: metadata }));
    }
  }
  const markers = [place("Spawn", "Spawn", spawn, { point: true })];
  if (terrain.boundary) markers.push(place("Boundary", "Boundary", terrain.boundary[0], { polygon: route(terrain.boundary) }));
  const decals = terrain.decals.map(({ rect: [x, z, w, h], color, material }) => {
    const metadata = [prop("color", `#ff${color.slice(1)}`, "color")];
    if (material !== undefined) metadata.push(prop("material", material));
    return place("Decal", material ?? "Decal", [x, z], { width: w * ppu, height: h * ppu, properties: metadata });
  });
  const infinite = Boolean(terrain.chunks);
  const grid = infinite ? { chunks: terrain.chunks.map(({ column, row, width, height, tiles }) =>
    ({ x: column, y: row, width, height, data: tiles.map(gid) })) } : { data: terrain.tiles.map(gid) };
  const objectLayer = (id, name, objects) => layer(id, name, "objectgroup", {
    draworder: "index", offsetx: -origin[0] * ppu, offsety: -origin[1] * ppu, objects,
  });
  return {
    type: "map", class: "ReplayMap", version: "1.10", orientation: "orthogonal", renderorder: "right-down",
    tilewidth: tileSize, tileheight: tileSize, width, height, infinite, nextlayerid: 6, nextobjectid,
    properties: [prop("replayVersion", 1), prop("sceneName", name), prop("originX", origin[0]), prop("originZ", origin[1]),
      prop("cellSize", cellSize), prop("seed", seed), prop("terrainPalette", JSON.stringify(terrain.palette)),
      ...(infinite ? [prop("gridWidth", width), prop("gridHeight", height)] : [])],
    tilesets: [{ firstgid: 1, name: "Terrain materials", tilewidth: tileSize, tileheight: tileSize,
      tilecount: materials.length, columns: 0, tilerendersize: "grid", tiles: materials.map((material, id) => {
        const [x, y, width, height] = rules.materials[material].rect;
        return { id, image, imagewidth, imageheight, x, y, width, height, properties: [prop("material", material)] };
      }) }],
    layers: [layer(1, "Terrain", "tilelayer", { width, height, ...grid }), objectLayer(2, "Ground decals", decals),
      objectLayer(3, "Objects", props), objectLayer(4, "Fences and openings", paths), objectLayer(5, "Spawn and boundary", markers)],
  };
}
