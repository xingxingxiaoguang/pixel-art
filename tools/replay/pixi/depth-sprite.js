import { GlProgram, ImageSource, Mesh, MeshGeometry, Shader, Spritesheet, State, UniformGroup } from "pixi.js";
import { fetchResources } from "./resources.js";

export const spriteVertex = `#version 300 es
  precision highp float;
  in vec2 aPosition;
  in vec2 aUV;
  uniform mat3 uProjectionMatrix;
  uniform mat3 uWorldTransformMatrix;
  uniform mat3 uTransformMatrix;
  out vec2 vUV;
  void main() {
    vec3 position = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0);
    gl_Position = vec4(position.xy, 0.0, 1.0);
    vUV = aUV;
  }`;
const fragment = `#version 300 es
  precision highp float;
  in vec2 vUV;
  uniform sampler2D uColorTexture;
  uniform sampler2D uDepthTexture;
  uniform vec4 uColorRect;
  uniform vec4 uDepthRect;
  uniform float uBaseDepth;
  uniform float uDepthOrigin;
  uniform float uDepthMin;
  uniform float uDepthRange;
  uniform float uChannel;
  out vec4 finalColor;
  void main() {
    vec4 color = texture(uColorTexture, uColorRect.xy + vUV * uColorRect.zw);
    vec4 depthTexel = texture(uDepthTexture, uDepthRect.xy + vUV * uDepthRect.zw);
    if (color.a < 0.5 || depthTexel.a < 0.5) discard;
    float q = floor(depthTexel.r * 255.0 + 0.5) * 256.0 + floor(depthTexel.g * 255.0 + 0.5);
    float localDepth = uDepthMin + q / 65535.0 * uDepthRange;
    gl_FragDepth = clamp(0.5 + (uBaseDepth + localDepth - uDepthOrigin) / 128.0, 0.0, 1.0);
    if (uChannel > 1.5) color.rgb = vec3(clamp(0.5 + localDepth / uDepthRange, 0.0, 1.0));
    finalColor = vec4(color.rgb, 1.0);
  }`;

// Both lighting paths reconstruct the same baked pixel center and view normal.
export const bakedSurface = `
uniform vec4 uFrame;
uniform vec3 uOrigin, uRight, uUp, uForward;
uniform float uPpu;
vec3 surfacePosition(float depth) {
  vec2 pixel = (floor(vUV * uFrame.xy) + 0.5 - uFrame.zw) / uPpu;
  return uOrigin + uRight * pixel.x - uUp * pixel.y + uForward * depth;
}
vec3 surfaceNormal(vec3 viewNormal) {
  return normalize(uRight * viewNormal.x + uUp * viewNormal.y - uForward * viewNormal.z);
}
`;

export const textureRect = (texture) => new Float32Array([
  texture.frame.x / texture.source.width, texture.frame.y / texture.source.height,
  texture.frame.width / texture.source.width, texture.frame.height / texture.source.height,
]);

async function loadSheet(url, resources) {
  const data = await resources.json(url);
  const image = await resources.image(new URL(data.meta.image, url));
  const source = new ImageSource({ resource: image, scaleMode: "nearest", alphaMode: "premultiply-alpha-on-upload" });
  const sheet = new Spritesheet({ texture: source, data });
  try {
    sheet.parseSync();
    return sheet;
  } catch (error) {
    sheet.destroy(true);
    throw error;
  }
}

export class BakedLibrary {
  static async load(manifestUrl, resources = fetchResources) {
    const url = new URL(manifestUrl, document.baseURI);
    const manifest = await resources.json(url);
    if (manifest.schemaVersion !== 3) throw new Error(`Unsupported replay bundle version: ${manifest.schemaVersion}`);
    const loaded = await Promise.allSettled(manifest.atlases.map((file) => loadSheet(new URL(file, url), resources)));
    const sheets = loaded.flatMap((entry) => entry.status === "fulfilled" ? [entry.value] : []);
    try {
      const failure = loaded.find((entry) => entry.status === "rejected");
      if (failure) throw failure.reason;
      return new BakedLibrary(manifest, sheets, url, resources);
    } catch (error) {
      for (const sheet of sheets) sheet.destroy(true);
      throw error;
    }
  }

  constructor(manifest, sheets, url, resources) {
    this.manifest = manifest;
    this.sheets = sheets;
    this.textures = Object.assign(Object.create(null), ...sheets.map((sheet) => sheet.textures));
    this.url = url;
    this.resources = resources;
    this.program = GlProgram.from({ vertex: spriteVertex, fragment, name: "dusthaven-baked-depth" });
    this.frameIndex = new Map(manifest.frames.map((frame) => [frame.id, frame]));
    this.animations = new Map();
    this.defaultAnimations = new Map();
    for (const frame of manifest.frames) {
      if (!this.defaultAnimations.has(frame.asset)) this.defaultAnimations.set(frame.asset, frame.animation);
      const key = `${frame.asset}:${frame.animation}`;
      if (!this.animations.has(key)) this.animations.set(key, new Map());
      const facings = this.animations.get(key);
      if (!facings.has(frame.rotation)) facings.set(frame.rotation, []);
      facings.get(frame.rotation).push(frame);
    }
    for (const facings of this.animations.values()) {
      for (const frames of facings.values()) frames.sort((a, b) => a.index - b.index);
    }
  }

  destroy() {
    for (const sheet of this.sheets) sheet.destroy(true);
    this.sheets.length = 0;
    this.textures = Object.create(null);
  }

  frame(asset, rotation = 0, animation = this.manifest.assets[asset]?.defaultAnimation ?? this.defaultAnimations.get(asset), index = 0) {
    const facings = this.animations.get(`${asset}:${animation}`);
    if (!facings) throw new Error(`Missing baked asset/animation: ${asset}/${animation}`);
    const size = facings.size;
    const distance = (value) => Math.abs((((value - rotation + 180) % 360 + 360) % 360) - 180);
    let nearest = Infinity, frames;
    for (const [angle, candidates] of facings) {
      const difference = size === 1 ? 0 : distance(angle);
      if (difference < nearest) { nearest = difference; frames = candidates; }
    }
    return frames[((Math.floor(index) % frames.length) + frames.length) % frames.length];
  }

  texture(frame, channel) { return this.textures[frame.channels[channel]]; }

  project([x, y, z], snap = true) {
    const { right, up, forward } = this.manifest.projection;
    const dot = (axis) => axis[0] * x + axis[1] * y + axis[2] * z;
    const ppu = this.manifest.config.pixelsPerUnit;
    const point = { x: dot(right) * ppu, y: -dot(up) * ppu, depth: dot(forward) };
    if (snap) { point.x = Math.round(point.x); point.y = Math.round(point.y); }
    return point;
  }

  mesh(frame, { glProgram = this.program, resources = {} } = {}) {
    const asset = this.manifest.assets[frame.asset];
    const { width, height } = asset.frameSize;
    const { x, y } = asset.pivot;
    const geometry = new MeshGeometry({
      positions: new Float32Array([-x, -y, width - x, -y, width - x, height - y, -x, height - y]),
      uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
      indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    });
    const uniforms = new UniformGroup({
      uColorRect: { value: new Float32Array(4), type: "vec4<f32>" },
      uDepthRect: { value: new Float32Array(4), type: "vec4<f32>" },
      uBaseDepth: { value: 0, type: "f32" },
      uDepthOrigin: { value: 0, type: "f32" },
      uDepthMin: { value: this.manifest.config.depth.min, type: "f32" },
      uDepthRange: { value: this.manifest.config.depth.max - this.manifest.config.depth.min, type: "f32" },
      uChannel: { value: 0, type: "f32" },
    });
    const texture = this.texture(frame, "color");
    const shader = new Shader({ glProgram, resources: {
      uColorTexture: texture.source,
      uDepthTexture: this.texture(frame, "depth").source,
      frameUniforms: uniforms,
      ...resources,
    } });
    const state = State.for2d();
    state.depthTest = true;
    state.depthMask = true;
    state.blend = false;
    const mesh = new Mesh({ geometry, shader, state });
    mesh.bakedUniforms = uniforms;
    this.setFrame(mesh, frame);
    return mesh;
  }

  setFrame(mesh, frame, channel = "color") {
    const color = this.texture(frame, channel);
    const depth = this.texture(frame, "depth");
    mesh.shader.resources.uColorTexture = color.source;
    mesh.shader.resources.uDepthTexture = depth.source;
    mesh.bakedUniforms.uniforms.uColorRect.set(textureRect(color));
    mesh.bakedUniforms.uniforms.uDepthRect.set(textureRect(depth));
    mesh.bakedUniforms.uniforms.uChannel = channel === "depth" ? 2 : channel === "normal" ? 1 : 0;
    mesh.bakedUniforms.update();
    mesh.bakedFrame = frame;
  }

  place(mesh, position, depthOrigin = 0) {
    const projected = this.project(position);
    mesh.position.set(projected.x, projected.y);
    mesh.bakedUniforms.uniforms.uBaseDepth = projected.depth;
    mesh.bakedUniforms.uniforms.uDepthOrigin = depthOrigin;
    mesh.bakedUniforms.update();
  }
}
