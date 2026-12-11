import { createHash, randomUUID } from "node:crypto";
import { access, mkdir, mkdtemp, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createServer } from "vite";
import { chromium } from "playwright";
import sharp from "sharp";
import { packSpriteAtlases, writeTerrainAssets } from "./replay-export.mjs";
import { readLayout } from "./map-io.mjs";
import { writeTiledMap } from "./tiled-map.js";
import { missingMapAssets, normalizeReplayMap } from "./replay-map.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const assetId = (value) => typeof value === "string" && /^[\w-]+$/.test(value);
const json = async (file) => JSON.parse(await readFile(file, "utf8"));
const jsonText = (value) => JSON.stringify(value, null, 2);
const defaultMap = "default-map.json", map = "map.json", tiledMap = "map.tmj", castersFile = "casters.json";
const commonInputs = ["package.json", "pnpm-lock.yaml", "tools/replay/capture", "tools/replay/export-replay.mjs",
  "tools/replay/replay-export.mjs", "tools/replay/map-io.mjs", "tools/replay/replay-map.js", "tools/replay/tiled-map.js"];

function validateConfig(config) {
  if (!Number.isInteger(config.captureSize) || config.captureSize % 2 || config.captureSize < 64 || config.captureSize > 2048 ||
      !Number.isFinite(config.pixelsPerUnit) || config.pixelsPerUnit <= 0 ||
      !Array.isArray(config.cameraDirection) || config.cameraDirection.length !== 3 ||
      !config.cameraDirection.every(Number.isFinite) || config.cameraDirection[1] <= 0 || Math.hypot(config.cameraDirection[0], config.cameraDirection[2]) === 0 ||
      !Number.isFinite(config.cameraDistance) || config.cameraDistance <= 0.1 ||
      !Number.isInteger(config.padding) || config.padding < 1 ||
      !Number.isFinite(config.depth?.min) || !Number.isFinite(config.depth?.max) || config.depth.min >= config.depth.max ||
      config.depth.encoding !== "rg16-unorm" || config.cameraDistance + config.depth.min <= 0.1 ||
      (config.viewDepthSpan !== undefined && (!Number.isFinite(config.viewDepthSpan) || config.viewDepthSpan <= 0)) ||
      !Number.isInteger(config.atlasSize) || config.atlasSize < 64 || config.atlasSize > 4096 ||
      (config.atlasSize & (config.atlasSize - 1)) !== 0 ||
      !(config.assets === "all" || (Array.isArray(config.assets) && config.assets.length &&
        config.assets.every(assetId) && new Set(config.assets).size === config.assets.length))) {
    throw new Error("Invalid export settings: check camera, dimensions, depth range and asset selection.");
  }
  frameSpecs({ id: "default", rotations: config.rotations }, config);
  const contact = config.groundContact;
  if (contact !== undefined && (!Number.isFinite(contact?.height) || contact.height <= 0 ||
      (contact.assets !== undefined && (!Array.isArray(contact.assets) || !contact.assets.every(assetId))))) {
    throw new Error("Ground contact needs a positive height and an optional list of asset IDs.");
  }
  const { texelsPerUnit, chunkCells, outside, materials, surfaceHeight } = config.terrain ?? {};
  if (!Number.isInteger(texelsPerUnit) || texelsPerUnit < 1 || texelsPerUnit > 128 ||
      !Number.isInteger(chunkCells) || chunkCells < 1 || chunkCells > 64 || !Number.isFinite(surfaceHeight) ||
      !materials || !Object.hasOwn(materials, outside) || Object.keys(materials).some((name) => !assetId(name)) ||
      Object.values(materials).some(({ edge }) => edge &&
        (!Object.hasOwn(materials, edge.into) || !Number.isInteger(edge.step) || edge.step < 1 ||
          !Number.isInteger(edge.width) || edge.width < 1))) {
    throw new Error("Invalid terrain material rules.");
  }
}

function groundContactHeight(asset, config) {
  if (asset.groundContact !== undefined && typeof asset.groundContact !== "boolean") {
    throw new Error(`${asset.id}: groundContact must be true or false`);
  }
  const inherited = config.groundContact?.assets?.includes(asset.id) ?? false;
  return config.outlines && (asset.groundContact ?? inherited)
    ? config.groundContact?.height ?? 1 / config.pixelsPerUnit
    : 0;
}

function frameSpecs(asset, config) {
  const { id, frames, rotations } = asset;
  const input = frames ?? (rotations ?? config.rotations)?.map((rotation) => ({ rotation }));
  if (!Array.isArray(input) || !input.length) throw new Error(`${id}: provide at least one capture frame`);
  const result = input.map(({ rotation = 0, animation = "still", index = 0 }) => {
    if (!Number.isFinite(rotation) || !assetId(animation) || !Number.isSafeInteger(index) || index < 0) {
      throw new Error(`${id}: invalid frame rotation, animation or index`);
    }
    const heading = rotation >= 0 ? rotation % 360 : (rotation % 360 + 360) % 360;
    return { id: `${id}__r${heading.toString().padStart(3, "0")}__${animation}__${index.toString().padStart(3, "0")}`,
      asset: id, rotation: heading, animation, index };
  });
  if (new Set(result.map((frame) => frame.id)).size !== result.length) throw new Error(`${id}: duplicate capture frame`);
  if (asset.defaultAnimation !== undefined && !result.some(({ animation }) => animation === asset.defaultAnimation)) {
    throw new Error(`${id}: default animation has no capture frames`);
  }
  return result;
}

async function fingerprint(config, inputs, output) {
  const hash = createHash("sha256").update(jsonText(config));
  const seen = new Set();
  async function visit(file) {
    const relative = path.relative(root, file);
    if (seen.has(relative)) return;
    seen.add(relative);
    if (file === output || path.relative(file, output).split(path.sep)[0] !== "..") {
      throw new Error(`Export output overlaps an input: ${file}`);
    }
    if ((await stat(file)).isDirectory()) {
      for (const entry of (await readdir(file, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
        if (entry.isFile() || entry.isDirectory()) await visit(path.join(file, entry.name));
      }
    } else {
      hash.update(jsonText(relative)).update(createHash("sha256").update(await readFile(file)).digest());
    }
  }
  for (const input of [...commonInputs.map((file) => path.join(root, file)), ...inputs].sort()) await visit(input);
  return hash.digest("hex");
}

function bounds(data, width, height) {
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (data[(y * width + x) * 4 + 3] === 0) continue;
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  return { left, top, right, bottom };
}

async function captureGroup(page, definitions, config, raw, { emission, contactHeight }) {
  const images = [];
  let left = config.captureSize, top = config.captureSize, right = -1, bottom = -1;
  for (const definition of definitions) {
    const rendered = await page.evaluate(({ spec, emission, contactHeight }) => window.replayCapture.render(spec, emission, contactHeight),
      { spec: definition, emission, contactHeight });
    const masks = {};
    const colorChannel = emission ? "color" : "albedo";
    const buffers = {};
    for (const [channel, encoded] of Object.entries(rendered)) {
      const input = Buffer.from(encoded, "base64");
      const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      if (info.width !== config.captureSize || info.height !== config.captureSize || info.channels !== 4) {
        throw new Error(`${definition.id}/${channel}: unexpected capture dimensions`);
      }
      masks[channel] = data;
      const box = bounds(data, info.width, info.height);
      if ((channel === colorChannel || channel === "normal" || channel === "depth") && box.right < 0) {
        throw new Error(`${definition.id}/${channel}: no visible pixels`);
      }
      if (box.right >= 0) {
        if (box.left === 0 || box.top === 0 || box.right === info.width - 1 || box.bottom === info.height - 1) {
          throw new Error(`${definition.id}/${channel} touches the capture edge. Increase captureSize; nothing was published.`);
        }
        left = Math.min(left, box.left); top = Math.min(top, box.top);
        right = Math.max(right, box.right); bottom = Math.max(bottom, box.bottom);
      }
      // Data channels are RGBA PNGs with no gamma/profile conversion. Their alpha
      // stays binary and all channels will receive exactly the same crop.
      buffers[channel] = input;
      if (channel === "depth") for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] && ((data[i] === 0 && data[i + 1] === 0) || (data[i] === 255 && data[i + 1] === 255))) {
          throw new Error(`${definition.id} exceeds the configured local depth range.`);
        }
      }
    }
    for (let i = 3; i < masks[colorChannel].length; i += 4) {
      const alpha = masks[colorChannel][i];
      if ((alpha !== 0 && alpha !== 255) || masks.depth[i] !== alpha || masks.normal[i] !== alpha) {
        throw new Error(`${definition.id}: color, normal and depth need matching binary coverage. Check transparent or custom surfaces.`);
      }
    }
    images.push({ definition, buffers });
  }
  if (right < 0) throw new Error(`No visible pixels for ${definitions[0].asset}`);
  left = Math.max(0, left - config.padding); top = Math.max(0, top - config.padding);
  right = Math.min(config.captureSize - 1, right + config.padding);
  bottom = Math.min(config.captureSize - 1, bottom + config.padding);
  const crop = { left, top, width: right - left + 1, height: bottom - top + 1 };
  const pivot = { x: config.captureSize / 2 - left, y: config.captureSize / 2 - top };
  const records = [], frames = [];
  for (const { definition, buffers } of images) {
    const record = { ...definition, channels: {} };
    for (const channel of Object.keys(buffers)) {
      const name = `${definition.id}--${channel}`;
      const buffer = await sharp(buffers[channel]).extract(crop).png().toBuffer();
      if (raw) await writeFile(path.join(raw, `${name}.png`), buffer);
      records.push({ name, buffer, width: crop.width, height: crop.height, pivot });
      record.channels[channel] = name;
    }
    if (record.channels.albedo) record.channels.color = record.channels.albedo;
    frames.push(record);
  }
  return { records, frames, crop, pivot };
}

function mapFiles(layout, rules) {
  return { [map]: jsonText(layout), [tiledMap]: jsonText(writeTiledMap(layout, rules)) };
}

function checkLayout(input, catalog, selected, config, kits) {
  const layout = normalizeReplayMap(input, config.terrain, kits);
  const unknown = missingMapAssets(layout, catalog, kits);
  if (unknown.length) throw new Error(`Map references unregistered assets: ${unknown.join(", ")}`);
  const missing = missingMapAssets(layout, selected, kits);
  if (missing.length) console.log(`Asset filter omits map assets: ${missing.join(", ")}`);
  return layout;
}

async function publishMap(output, layout, rules) {
  const updates = [];
  for (const [name, data] of Object.entries(mapFiles(layout, rules))) {
    const file = path.join(output, name);
    const previous = await readFile(file, "utf8");
    if (previous !== data) updates.push({ file, data, previous, temporary: `${file}.${process.pid}.tmp` });
  }
  const applied = [];
  try {
    for (const update of updates) await writeFile(update.temporary, update.data);
    for (const update of updates) {
      await rename(update.temporary, update.file);
      applied.push(update);
    }
  } catch (error) {
    for (const { temporary, previous, file } of applied) {
      await writeFile(temporary, previous);
      await rename(temporary, file);
    }
    throw error;
  } finally {
    await Promise.all(updates.map(({ temporary }) => rm(temporary, { force: true })));
  }
}

async function replaceDirectory(staged, output, oldExists) {
  const backup = `${output}.previous-${randomUUID()}`;
  if (oldExists) await rename(output, backup);
  try {
    await rename(staged, output);
  } catch (error) {
    if (oldExists) {
      try { await rename(backup, output); }
      catch (rollback) { throw new AggregateError([error, rollback], `Previous bundle retained at ${backup}`); }
    }
    throw error;
  }
  if (oldExists) await rm(backup, { recursive: true, force: true });
}

async function existingBundle(output) {
  try {
    const entries = await readdir(output);
    if (!entries.length) return { exists: true };
    const saved = await json(path.join(output, "manifest.json")).catch(() => null);
    if (saved?.schemaVersion === 3 && Array.isArray(saved.files)) return { exists: true, saved };
    throw new Error(`Output directory already contains files and has no scene bundle manifest: ${output}`);
  } catch (error) {
    if (error.code === "ENOENT") return { exists: false };
    throw error;
  }
}

function validateFenceKits(kits, catalog) {
  for (const [id, kit] of Object.entries(kits)) {
    if (!assetId(id) || !Number.isSafeInteger(kit?.step) || kit.step <= 0 || !Number.isFinite(kit.thickness) ||
        kit.thickness <= 0 || !Number.isFinite(kit.postWidth) || kit.postWidth <= 0) {
      throw new Error(`Invalid fence kit: ${id}`);
    }
    for (const asset of [kit.panel, kit.post, kit.corner, ...Object.values(kit.gates ?? {}).map((gate) => gate.asset)]) {
      if (!Object.hasOwn(catalog, asset)) throw new Error(`Fence kit ${id} references unregistered asset: ${asset}`);
    }
    for (const [gate, { width }] of Object.entries(kit.gates ?? {})) {
      if (!assetId(gate) || !Number.isSafeInteger(width) || width <= 0 || width % kit.step !== 0) {
        throw new Error(`Invalid fence opening: ${id}/${gate}`);
      }
    }
  }
}

async function captureBundle({ config, source, prefix, fenceKits, input, sourceHash, staging, raw }) {
  const server = await createServer({ root, configFile: false, publicDir: false, logLevel: "error",
    resolve: { dedupe: ["three"] },
    optimizeDeps: { noDiscovery: true },
    server: { host: "127.0.0.1", port: 0, hmr: false } });
  let browser;
  const errors = [];
  try {
    await server.listen();
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/replay/capture/index.html`);
    await page.waitForFunction(() => Boolean(window.openReplayCapture));
    const sourceUrl = "/" + path.relative(root, source).split(path.sep).map(encodeURIComponent).join("/");
    const { assets: entries, map: sourceMap, projection, interiors, omissions } = await page.evaluate(
      ({ sourceUrl, config }) => window.openReplayCapture(sourceUrl, config), { sourceUrl, config });
    if (!Array.isArray(entries) || !entries.length || entries.some(({ id }) => !assetId(id))) {
      throw new Error("Register at least one asset and use stable asset IDs containing only letters, digits, _ or -.");
    }
    const catalog = Object.fromEntries(entries.map((asset) => [asset.id, asset]));
    if (Object.keys(catalog).length !== entries.length) throw new Error("Duplicate asset ID in scene source.");
    if (!Array.isArray(omissions) || omissions.some((note) => typeof note !== "string" || !note.trim())) {
      throw new Error("Scene omissions must be a list of descriptions.");
    }
    if (config.assets !== "all") {
      for (const id of config.assets) if (!Object.hasOwn(catalog, id)) throw new Error(`Unknown asset: ${id}`);
    }
    const selected = Object.fromEntries(entries.filter((asset) => asset.always ||
      config.assets === "all" || config.assets.includes(asset.id)).map((asset) => [asset.id, asset]));
    const groups = Object.values(selected).map((asset) => ({
      asset, frames: frameSpecs(asset, config), contactHeight: groundContactHeight(asset, config),
    }));
    validateFenceKits(fenceKits, catalog);
    const baseLayout = checkLayout(sourceMap, catalog, selected, config, fenceKits);
    const layout = input ? checkLayout(input, catalog, selected, config, fenceKits) : baseLayout;
    const models = Object.create(null), assets = Object.create(null), frames = [], records = [];
    for (const { asset, frames: specs, contactHeight } of groups) {
      const { id, name = id, rotations, frames: definitions, always, emission, groundContact, ...metadata } = asset;
      console.log(`Capturing ${id}: ${specs.length} frames`);
      const capture = await captureGroup(page, specs, config, raw, { emission: emission === true, contactHeight });
      const { crop, pivot } = capture;
      assets[id] = { ...metadata, name, outlines: config.outlines, groundContact: contactHeight > 0,
        frameSize: { width: crop.width, height: crop.height }, pivot, crop };
      if (!emission) models[id] = await page.evaluate((id) => window.replayCapture.caster(id), id);
      frames.push(...capture.frames);
      records.push(...capture.records);
    }
    const terrainSources = await page.evaluate((names) => window.replayCapture.terrainTextures(names), Object.keys(config.terrain.materials));
    if (errors.length) throw new Error(`Browser rendering errors:\n${errors.join("\n")}`);
    const terrain = await writeTerrainAssets(terrainSources, config.terrain, staging);
    const rules = await json(path.join(staging, terrain.rules));
    const packed = await packSpriteAtlases(records, { atlasSize: config.atlasSize, destination: staging, prefix });
    const manifest = {
      schemaVersion: 3, sourceHash, config, projection, assets, frames, terrain, interiors, ...packed,
      map, tiledMap, defaultMap, fenceKits, outdoor: { casters: castersFile },
      ...(omissions.length ? { omissions } : {}),
      catalog: entries.map(({ id }) => id),
      files: [...packed.files, terrain.atlas, terrain.rules, map, tiledMap, defaultMap, castersFile],
      channels: {
        color: "sRGB unlit color with ink; aliases albedo for outdoor assets",
        albedo: "sRGB unlit color with ink; outdoor objects and characters",
        emission: "sRGB emissive contribution; optional",
        normal: "linear RGB = view-space normal * 0.5 + 0.5; alpha is coverage",
        depth: "linear data: q = R * 256 + G; localDepth = min + q / 65535 * (max - min); smaller is closer",
      },
      limitations: ["fixed camera and baked rotations", "single planar ground", "outdoor shadows use simplified caster meshes",
        "opaque capture models; transparent effects need a separate pass"],
    };
    const documents = { ...mapFiles(layout, rules), [defaultMap]: jsonText(baseLayout),
      [castersFile]: jsonText({ version: 1, casters: models }), "manifest.json": jsonText(manifest) };
    await Promise.all(Object.entries(documents).map(([name, data]) => writeFile(path.join(staging, name), data)));
    return manifest;
  } finally {
    await browser?.close();
    await server.close();
  }
}

export async function exportReplay({
  config, source, output, inputs = [], prefix = "scene", fenceKits = {}, mapFile, normalizeInput = (value) => value,
  assets, force, rawOutput,
}) {
  if (!assetId(prefix)) throw new Error("The atlas prefix must be an asset ID.");
  if (!source || !output) throw new Error("A scene source and output directory are required.");
  source = path.resolve(source);
  output = path.resolve(output);
  const sourcePath = path.relative(root, source);
  if (sourcePath.startsWith(`..${path.sep}`) || path.isAbsolute(sourcePath)) {
    throw new Error("Place the adapter and scene source in the export workspace.");
  }
  config = { ...config, assets: assets?.split(",").map((id) => id.trim()).filter(Boolean) ?? config.assets ?? "all" };
  validateConfig(config);
  const input = mapFile ? normalizeInput(await readLayout(mapFile)) : null;
  const hashInputs = [source, ...inputs.map((file) => path.resolve(file))];
  const hashConfig = { config, prefix, fenceKits };
  const sourceHash = await fingerprint(hashConfig, hashInputs, output);
  await mkdir(path.dirname(output), { recursive: true });
  const lock = `${output}.lock`;
  await mkdir(lock).catch((error) => {
    if (error.code === "EEXIST") throw new Error(`Another export is using ${output} (lock: ${lock}).`);
    throw error;
  });
  let work;
  try {
    const { exists, saved } = await existingBundle(output);
    if (!force && saved?.sourceHash === sourceHash &&
        await Promise.all(saved.files.map((file) => access(path.join(output, file)))).then(() => true, () => false)) {
      const rules = await json(path.join(output, saved.terrain.rules));
      const catalog = Object.fromEntries(saved.catalog.map((id) => [id, true]));
      const layout = checkLayout(input ?? await json(path.join(output, saved.defaultMap)), catalog, saved.assets, config, fenceKits);
      await publishMap(output, layout, rules);
      console.log(`Export cache hit: reused ${saved.frames.length} frames, material textures and caster meshes.`);
      return saved;
    }
    work = await mkdtemp(path.join(path.dirname(output), ".scene-export-"));
    const staging = path.join(work, "bundle");
    const raw = rawOutput && path.join(work, "raw");
    await mkdir(staging);
    if (raw) await mkdir(raw);
    const manifest = await captureBundle({ config, source, prefix, fenceKits, input, sourceHash, staging, raw });
    if (await fingerprint(hashConfig, hashInputs, output) !== sourceHash) {
      throw new Error("Capture inputs changed during export. Run the export again.");
    }
    await replaceDirectory(staging, output, exists);
    if (raw) {
      await mkdir(path.dirname(rawOutput), { recursive: true });
      const rawExists = await stat(rawOutput).then(() => true, (error) => {
        if (error.code === "ENOENT") return false;
        throw error;
      });
      await replaceDirectory(raw, rawOutput, rawExists);
    }
    console.log(`Exported ${Object.keys(manifest.assets).length} assets, ${manifest.frames.length} frames, ${manifest.atlases.length} atlas pages → ${output}`);
    return manifest;
  } finally {
    if (work) await rm(work, { recursive: true, force: true });
    await rm(lock, { recursive: true, force: true });
  }
}

export async function readExportProfile(file) {
  const url = pathToFileURL(path.resolve(file));
  const { default: profile } = await import(url);
  if (typeof profile?.source !== "string" || (profile.inputs !== undefined && !Array.isArray(profile.inputs))) {
    throw new Error("An export profile needs a source module and an optional array of input paths.");
  }
  return { ...profile,
    source: fileURLToPath(new URL(profile.source, url)),
    inputs: [fileURLToPath(url), ...(profile.inputs ?? []).map((input) => fileURLToPath(new URL(input, url)))],
  };
}
