import {
  Container, GlProgram, Matrix, Mesh, MeshGeometry, Shader, State, Texture, UniformGroup,
} from "pixi.js";
import { BakedLibrary, bakedSurface, spriteVertex, textureRect } from "./depth-sprite.js";
import { OutdoorLighting, outdoorLight } from "./outdoor-lighting.js";
import { expandFencePaths, materialAt, normalizeReplayMap } from "../replay-map.js";
import { chunkRect, paintTerrainChunk } from "./replay-terrain.js";
import { readMapDocument } from "../tiled-map.js";

export { createDepthSurface } from "./depth-surface.js";
export { BakedLibrary } from "./depth-sprite.js";

const spriteFragment = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uColorTexture, uDepthTexture, uNormalTexture;
uniform vec4 uColorRect, uDepthRect, uNormalRect;
uniform float uBaseDepth, uDepthOrigin, uDepthMin, uDepthRange, uChannel, uViewDepthSpan;
out vec4 finalColor;
${bakedSurface}
${outdoorLight}
void main() {
  vec4 color = texture(uColorTexture, uColorRect.xy + vUV * uColorRect.zw);
  vec4 packedDepth = texture(uDepthTexture, uDepthRect.xy + vUV * uDepthRect.zw);
  if (color.a < 0.5 || packedDepth.a < 0.5) discard;
  vec2 rg = floor(packedDepth.rg * 255.0 + 0.5);
  float depth = uDepthMin + dot(rg, vec2(256.0, 1.0)) * (uDepthRange / 65535.0);
  gl_FragDepth = clamp(0.5 + (uBaseDepth + depth - uDepthOrigin) / uViewDepthSpan, 0.0, 1.0);
  if (uChannel == 2.0) color.rgb = vec3(clamp(0.5 + depth / uDepthRange, 0.0, 1.0));
  if (uChannel == 0.0 || uChannel == 3.0) {
    vec3 point = surfacePosition(depth);
    vec3 viewNormal = texture(uNormalTexture, uNormalRect.xy + vUV * uNormalRect.zw).rgb * 2.0 - 1.0;
    vec3 normal = surfaceNormal(viewNormal);
    color.rgb = uChannel == 3.0 ? vec3(lightVisibility(point, normal, 1.0)) : lightSurface(color.rgb, point, normal);
  }
  finalColor = vec4(color.rgb, 1.0);
}`;

const groundVertex = `#version 300 es
  precision highp float;
  in vec2 aPosition;
  uniform mat3 uProjectionMatrix;
  uniform mat3 uWorldTransformMatrix;
  uniform mat3 uTransformMatrix;
  uniform mat3 uViewToGround;
  flat out mat3 vNdcToGround;
  void main() {
    mat3 toNdc = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
    gl_Position = vec4((toNdc * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
    vNdcToGround = uViewToGround * inverse(toNdc);
  }`;
const groundFragment = `#version 300 es
  precision highp float;
  flat in mat3 vNdcToGround;
  uniform vec2 uResolution;
  uniform sampler2D uTerrain;
  uniform vec2 uChunkOrigin;
  uniform float uTexelsPerUnit;
  uniform vec3 uPlaneDepth;
  uniform float uDepthOrigin;
  uniform vec3 uNormalColor;
  uniform float uChannel, uGroundHeight, uViewDepthSpan;
  out vec4 finalColor;
  ${outdoorLight}
  void main() {
    // Sample from the screen pixel center so retessellating the plane cannot
    // move the nearest-neighbor sample to a different world texel.
    vec2 ndc = gl_FragCoord.xy * 2.0 / uResolution - 1.0;
    vec2 world = (vNdcToGround * vec3(ndc, 1.0)).xy;
    ivec2 texel = ivec2(floor(world * uTexelsPerUnit - uChunkOrigin));
    vec4 terrain = texelFetch(uTerrain, clamp(texel, ivec2(0), textureSize(uTerrain, 0) - 1), 0);
    if (terrain.a < 0.5) discard;
    float depth = uPlaneDepth.x + dot(uPlaneDepth.yz, world) - uDepthOrigin;
    gl_FragDepth = clamp(0.5 + depth / uViewDepthSpan, 0.0, 1.0);
    if (uChannel == 1.0) terrain.rgb = uNormalColor;
    if (uChannel == 2.0) terrain.rgb = vec3(gl_FragDepth);
    vec3 point = vec3(world.x, uGroundHeight, world.y);
    vec3 normal = vec3(0.0, 1.0, 0.0);
    if (uChannel == 0.0) terrain.rgb = lightSurface(terrain.rgb, point, normal);
    if (uChannel == 3.0) terrain.rgb = vec3(lightVisibility(point, normal, 1.0));
    finalColor = vec4(terrain.rgb, 1.0);
  }`;

const channelIndex = { color: 0, normal: 1, depth: 2, visibility: 3 };

function destroyMesh(mesh) {
  const { geometry, shader } = mesh;
  mesh.destroy();
  geometry.destroy(true);
  shader.destroy(false);
}

export class OutdoorReplay {
  #instances = new WeakSet();

  static async load({ manifestUrl, mapUrl, library: sharedLibrary, resources, allowMissingAssets = false }) {
    const library = sharedLibrary ?? await BakedLibrary.load(manifestUrl, resources);
    let replay;
    try {
      const { rules, map, image, casters } = await OutdoorReplay.#readScene(library, mapUrl);
      replay = new OutdoorReplay(library, rules, image, allowMissingAssets, casters);
      replay.ownsLibrary = !sharedLibrary;
      replay.setMap(map);
      return replay;
    } catch (error) {
      if (replay) replay.destroy();
      else if (!sharedLibrary) library.destroy();
      throw error;
    }
  }

  static async #readScene(library, mapUrl) {
    const { manifest, resources } = library;
    const rulesUrl = new URL(manifest.terrain.rules, library.url);
    const layoutUrl = mapUrl ? new URL(mapUrl, document.baseURI) : new URL(manifest.map, library.url);
    const [rules, map, models] = await Promise.all([
      resources.json(rulesUrl),
      resources.json(layoutUrl).then((value) => readMapDocument(value, {
        readTileset: (source) => resources.json(new URL(source, layoutUrl)),
        name: decodeURIComponent(layoutUrl.pathname.split("/").at(-1)),
      })),
      resources.json(new URL(manifest.outdoor.casters, library.url)),
    ]);
    if (models.version !== 1) throw new Error(`Unsupported caster model version ${models.version}`);
    if (rules.version !== 1) throw new Error(`Unsupported terrain rule version ${rules.version}`);
    const image = await resources.image(new URL(rules.atlas, rulesUrl));
    return { rules, map, image, casters: models.casters };
  }

  constructor(library, rules, terrainImage, allowMissingAssets, casters) {
    this.library = library;
    this.rules = rules;
    this.terrainImage = terrainImage;
    this.allowMissingAssets = allowMissingAssets;
    this.world = new Container();
    this.ground = new Container();
    this.objects = new Container();
    this.world.addChild(this.ground, this.objects);
    this.actors = [];
    this.chunks = new Map();
    this.channel = "color";
    this.depth = true;
    this.showShadows = true;
    this.depthOrigin = 0;
    this.groundProgram = GlProgram.from({ vertex: groundVertex, fragment: groundFragment, name: "replay-terrain" });
    const { right, up, forward } = library.manifest.projection;
    this.lighting = new OutdoorLighting(casters, forward, rules.surfaceHeight);
    this.spriteProgram = GlProgram.from({ vertex: spriteVertex, fragment: spriteFragment, name: "outdoor-lit-sprite" });
    const ppu = library.manifest.config.pixelsPerUnit;
    this.cameraUniforms = new UniformGroup({
      uRight: { value: new Float32Array(right), type: "vec3<f32>" },
      uUp: { value: new Float32Array(up), type: "vec3<f32>" },
      uForward: { value: new Float32Array(forward), type: "vec3<f32>" },
      uPpu: { value: ppu, type: "f32" },
      uViewDepthSpan: { value: library.manifest.config.viewDepthSpan ?? 128, type: "f32" },
    });
    this.viewToGround = new Matrix(right[0] * ppu, -up[0] * ppu, right[2] * ppu, -up[2] * ppu,
      right[1] * ppu * rules.surfaceHeight, -up[1] * ppu * rules.surfaceHeight).invert();
    this.planeDepth = new Float32Array([rules.surfaceHeight * forward[1], forward[0], forward[2]]);
    this.normalColor = new Float32Array([right[1], up[1], -forward[1]].map((n) => n * 0.5 + 0.5));
  }

  setMap(input) {
    const { assets, fenceKits } = this.library.manifest;
    const map = normalizeReplayMap(input, this.rules, fenceKits);
    const fence = expandFencePaths(map.fences, fenceKits);
    const placements = [...map.objects, ...fence.objects];
    const missing = [...new Set(placements.filter(({ asset }) => !Object.hasOwn(assets, asset)).map(({ asset }) => asset))];
    if (missing.length && !this.allowMissingAssets) throw new Error(`Map references missing replay assets: ${missing.join(", ")}`);

    const available = placements.filter(({ asset }) => Object.hasOwn(assets, asset));
    const frames = available.map((record) => this.library.frame(record.asset, record.rotation));
    this.clearMap();
    this.map = map;
    this.missingAssets = missing;
    const { cellSize } = map.terrain;
    this.chunkSize = Math.min(this.rules.chunkCells, Math.floor(1024 / (cellSize * this.rules.texelsPerUnit)));
    for (const [index, record] of available.entries()) {
      this.#addInstance(frames[index], {
        position: [record.x, record.y ?? 0, record.z], rotation: record.rotation, frameIndex: 0,
        movingCaster: record.dynamic === true, castsShadow: record.castsShadow !== false, record,
      });
    }
  }

  addInstance({ asset, position, rotation = 0, animation, frameIndex = 0, castsShadow = true }) {
    if (!Object.hasOwn(this.library.manifest.assets, asset)) return null;
    const frame = this.library.frame(asset, rotation, animation, frameIndex);
    return this.#addInstance(frame, { position, rotation, frameIndex, castsShadow, movingCaster: true });
  }

  #addInstance(frame, { position, rotation, frameIndex, castsShadow, movingCaster, record }) {
    const { asset, animation } = frame;
    const definition = this.library.manifest.assets[asset];
    const normal = this.library.texture(frame, "normal");
    const { frameSize, pivot } = definition;
    const surface = new UniformGroup({
      uNormalRect: { value: textureRect(normal), type: "vec4<f32>" },
      uFrame: { value: new Float32Array([frameSize.width, frameSize.height, pivot.x, pivot.y]), type: "vec4<f32>" },
      uOrigin: { value: new Float32Array(3), type: "vec3<f32>" },
    });
    const mesh = this.library.mesh(frame, { glProgram: this.spriteProgram, resources: {
      ...this.lighting.resources, cameraUniforms: this.cameraUniforms, surfaceUniforms: surface, uNormalTexture: normal.source,
    } });
    this.objects.addChild(mesh);
    const instance = { record, asset, position: [...position], rotation, animation, frameIndex, mesh, surface,
      height: definition.height, movingCaster, castsShadow };
    this.actors.push(instance);
    this.#instances.add(instance);
    this.#applyFrame(instance, frame);
    this.lighting.invalidate(movingCaster);
    return instance;
  }

  updateInstance(instance, state = {}) {
    if (!this.#instances.has(instance)) return false;
    const { position = instance.position, rotation = instance.rotation, animation = instance.animation,
      frameIndex = instance.frameIndex, castsShadow = instance.castsShadow } = state;
    const frame = this.library.frame(instance.asset, rotation, animation, frameIndex);
    if (instance.castsShadow !== castsShadow || (castsShadow && (instance.mesh.bakedFrame.rotation !== frame.rotation ||
        position.some((value, index) => value !== instance.position[index])))) {
      this.lighting.invalidate(instance.movingCaster);
    }
    Object.assign(instance, { position: [...position], rotation, animation, frameIndex, castsShadow });
    this.#applyFrame(instance, frame);
    return true;
  }

  #applyFrame(instance, frame = instance.mesh.bakedFrame) {
    const { mesh, position, surface } = instance;
    const channel = this.channel === "visibility" ? "color" : this.channel;
    this.library.setFrame(mesh, frame, channel);
    mesh.bakedUniforms.uniforms.uChannel = channelIndex[this.channel];
    this.library.place(mesh, position, this.depthOrigin);
    if (instance.normalFrame !== frame.id) {
      const normal = this.library.texture(frame, "normal");
      mesh.shader.resources.uNormalTexture = normal.source;
      surface.uniforms.uNormalRect.set(textureRect(normal));
      instance.normalFrame = frame.id;
    }
    surface.uniforms.uOrigin.set(position);
    surface.update();
    mesh.state.depthTest = this.depth;
    mesh.state.depthMask = this.depth;
  }

  removeInstance(instance) {
    if (!this.#instances.has(instance)) return false;
    this.#removeInstance(instance);
    this.actors.splice(this.actors.indexOf(instance), 1);
    this.lighting.invalidate(instance.movingCaster);
    return true;
  }

  #removeInstance(instance) {
    this.#instances.delete(instance);
    this.objects.removeChild(instance.mesh);
    destroyMesh(instance.mesh);
  }

  setLight(light) {
    this.lighting.setLight(light);
  }

  render(renderer, target) {
    this.lighting.prepare(renderer, this.actors);
    renderer.render({ container: this.world, target, clear: true });
  }

  setDisplay({ channel = this.channel, depth = this.depth, shadows = this.showShadows } = {}) {
    if (channel !== this.channel || depth !== this.depth) {
      this.channel = channel;
      this.depth = depth;
      for (const actor of this.actors) this.#applyFrame(actor);
      for (const chunk of this.chunks.values()) this.updateChunk(chunk);
    }
    this.showShadows = shadows;
    this.lighting.enabled = shadows && (channel === "color" || channel === "visibility");
  }

  setView(x, z, width, height, anchorY = 0.5) {
    const center = this.library.project([x, 0, z]);
    this.world.position.set(Math.round(width / 2) - center.x, Math.round(height * anchorY) - center.y);
    if (center.depth !== this.depthOrigin) {
      this.depthOrigin = center.depth;
      for (const actor of this.actors) this.library.place(actor.mesh, actor.position, this.depthOrigin);
      for (const chunk of this.chunks.values()) this.updateChunk(chunk);
    }
    const viewport = [[0, 0], [width, 0], [width, height], [0, height]].map(([x, y]) =>
      this.viewToGround.apply({ x: x - this.world.x, y: y - this.world.y }));
    this.lighting.setView(viewport);
    this.loadChunks(viewport);
  }

  loadChunks(corners) {
    const t = this.map.terrain, size = this.chunkSize, step = t.cellSize * size;
    const xs = corners.map(({ x }) => x), zs = corners.map(({ y }) => y);
    const extent = (values, origin, cells) => [
      Math.max(0, Math.floor((Math.min(...values) - origin) / step)),
      Math.min(Math.ceil(cells / size) - 1, Math.floor((Math.max(...values) - origin) / step)),
    ];
    const [left, right] = extent(xs, t.origin[0], t.width), [top, bottom] = extent(zs, t.origin[1], t.height);
    // Keep one ring of previously visited chunks to avoid churn at the viewport edge.
    for (const [key, chunk] of this.chunks) {
      if (chunk.x < left - 1 || chunk.x > right + 1 || chunk.z < top - 1 || chunk.z > bottom + 1) {
        this.destroyChunk(chunk);
        this.chunks.delete(key);
      }
    }
    for (let z = top; z <= bottom; z++) for (let x = left; x <= right; x++) {
      const key = `${x},${z}`;
      if (this.chunks.has(key)) continue;
      const rect = chunkRect(t, size, x, z);
      if (t.chunks && !this.hasGround(t, rect)) continue;
      this.chunks.set(key, this.createChunk(x, z, rect));
    }
  }

  hasGround(terrain, { column, row, columns, rows }) {
    for (let z = row; z < row + rows; z++) {
      for (let x = column; x < column + columns; x++) if (materialAt(terrain, x, z)) return true;
    }
    return false;
  }

  createChunk(x, z, { column, row, columns, rows }) {
    const t = this.map.terrain;
    const border = 1;
    const image = paintTerrainChunk(t, this.rules, this.terrainImage, { column, row, columns, rows }, border);
    const texture = Texture.from(image);
    texture.source.scaleMode = "nearest";
    const x0 = t.origin[0] + column * t.cellSize, z0 = t.origin[1] + row * t.cellSize;
    const x1 = x0 + columns * t.cellSize, z1 = z0 + rows * t.cellSize;
    const scale = this.rules.texelsPerUnit;
    // Overlap adjacent quads by a texel. Both sample the same world texels,
    // including their border, so rasterization cannot leave a seam.
    const pad = border / (2 * scale);
    const points = [[x0 - pad, z0 - pad], [x1 + pad, z0 - pad], [x1 + pad, z1 + pad], [x0 - pad, z1 + pad]].map(([x, z]) =>
      this.library.project([x, this.rules.surfaceHeight, z], false));
    const geometry = new MeshGeometry({
      positions: new Float32Array(points.flatMap(({ x, y }) => [x, y])),
      uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
      indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    });
    const uniforms = new UniformGroup({
      uViewToGround: { value: this.viewToGround, type: "mat3x3<f32>" },
      uChunkOrigin: { value: new Float32Array([x0 * scale - border, z0 * scale - border]), type: "vec2<f32>" },
      uTexelsPerUnit: { value: scale, type: "f32" },
      uPlaneDepth: { value: this.planeDepth, type: "vec3<f32>" },
      uDepthOrigin: { value: 0, type: "f32" },
      uNormalColor: { value: this.normalColor, type: "vec3<f32>" },
      uGroundHeight: { value: this.rules.surfaceHeight, type: "f32" },
      uChannel: { value: 0, type: "f32" },
      uViewDepthSpan: { value: this.library.manifest.config.viewDepthSpan ?? 128, type: "f32" },
    });
    const shader = new Shader({ glProgram: this.groundProgram, resources: { ...this.lighting.resources, uTerrain: texture.source, terrainUniforms: uniforms } });
    const state = State.for2d();
    state.blend = false;
    const mesh = new Mesh({ geometry, shader, state });
    const chunk = { x, z, mesh, texture, uniforms };
    this.updateChunk(chunk);
    this.ground.addChild(mesh);
    return chunk;
  }

  updateChunk({ mesh, uniforms }) {
    mesh.state.depthTest = this.depth;
    mesh.state.depthMask = this.depth;
    uniforms.uniforms.uChannel = channelIndex[this.channel];
    uniforms.uniforms.uDepthOrigin = this.depthOrigin;
    uniforms.update();
  }

  destroyChunk({ mesh, texture }) {
    this.ground.removeChild(mesh);
    destroyMesh(mesh);
    texture.destroy(true);
  }

  clearMap() {
    for (const instance of this.actors) this.#removeInstance(instance);
    this.actors.length = 0;
    this.lighting.invalidate(false);
    this.lighting.invalidate(true);
    for (const chunk of this.chunks.values()) this.destroyChunk(chunk);
    this.chunks.clear();
  }

  destroy() {
    if (this.world.destroyed) return;
    this.clearMap();
    this.world.destroy({ children: true });
    this.lighting.destroy();
    if (this.ownsLibrary) this.library.destroy();
  }
}
