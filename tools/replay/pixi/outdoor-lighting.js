import { Container, Geometry, GlProgram, Mesh, Shader, State, UniformGroup } from "pixi.js";
import { createDepthSurface } from "./depth-surface.js";

const casterVertex = `#version 300 es
precision highp float;
in vec3 aPosition;
uniform vec2 uLightSlope, uCasterHeight;
uniform vec4 uLightBounds;
out float vHeight;
void main() {
  vec2 lightRay = aPosition.xz - aPosition.y * uLightSlope;
  vec2 uv = (lightRay - uLightBounds.xy) / uLightBounds.zw;
  vHeight = clamp((aPosition.y - uCasterHeight.x) / uCasterHeight.y, 0.0, 1.0);
  gl_Position = vec4(uv * 2.0 - 1.0, 1.0 - vHeight * 2.0, 1.0);
}`;
const casterFragment = `#version 300 es
precision highp float;
in float vHeight;
out vec4 finalColor;
void main() {
  float value = floor(vHeight * 65535.0 + 0.5);
  finalColor = vec4(floor(value / 256.0), mod(value, 256.0), 0.0, 255.0) / 255.0;
}`;

export const outdoorLight = `
uniform sampler2D uStaticShadow, uDynamicShadow;
uniform vec2 uLightSlope, uCasterHeight;
uniform vec4 uLightBounds;
uniform vec3 uLightDirection, uDirectLight, uAmbientLight;
uniform float uShadowsEnabled;
vec3 toLinear(vec3 color) {
  return mix(color / 12.92, pow((color + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), color));
}
vec3 toSrgb(vec3 color) {
  return mix(color * 12.92, 1.055 * pow(color, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), color));
}
float blockerHeight(vec4 sampleData) {
  if (sampleData.a < 0.5) return uCasterHeight.x - 1.0;
  vec2 rg = floor(sampleData.rg * 255.0 + 0.5);
  return uCasterHeight.x + dot(rg, vec2(256.0, 1.0)) * (uCasterHeight.y / 65535.0);
}
float lightVisibility(vec3 position, vec3 normal, float facing) {
  if (uShadowsEnabled < 0.5 || facing <= 0.0) return 1.0;
  vec3 offset = position + normal * 0.06;
  vec2 ray = offset.xz - offset.y * uLightSlope;
  vec2 uv = (ray - uLightBounds.xy) / uLightBounds.zw;
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThanEqual(uv, vec2(1.0)))) return 1.0;
  float top = max(blockerHeight(texture(uStaticShadow, uv)), blockerHeight(texture(uDynamicShadow, uv)));
  return step(top, offset.y + mix(0.16, 0.045, facing));
}
vec3 lightSurface(vec3 albedo, vec3 position, vec3 normal) {
  float facing = max(dot(normal, uLightDirection), 0.0);
  float visibility = lightVisibility(position, normal, facing);
  vec3 light = uAmbientLight * mix(0.72, 1.0, normal.y * 0.5 + 0.5) + uDirectLight * (facing * visibility);
  return toSrgb(toLinear(albedo) * light);
}
`;

export const outdoorLightPresets = {
  morning: { direction: [0.88, 0.48, 0.42], direct: [0.83, 0.69, 0.50], ambient: [0.49, 0.52, 0.51] },
  afternoon: { direction: [-0.72, 0.60, 0.62], direct: [0.82, 0.69, 0.51], ambient: [0.51, 0.54, 0.49] },
  moon: { direction: [0.18, 0.64, -0.72], direct: [0.20, 0.29, 0.45], ambient: [0.075, 0.110, 0.17] },
};

function prepareCaster({ vertices, indices }) {
  let bottom = Infinity, top = -Infinity;
  for (let i = 1; i < vertices.length; i += 3) {
    bottom = Math.min(bottom, vertices[i]);
    top = Math.max(top, vertices[i]);
  }
  return { vertices, indices, bottom, top };
}

function casterPass(resolution) {
  return { ...createDepthSurface(resolution, resolution, [0, 0, 0, 0]),
    stage: new Container(), dirty: true, redraw: true, updates: 0 };
}

function fillBatch(pass, items, program, uniforms) {
  const count = items.reduce((total, { proxy }) => total + proxy.vertices.length, 0);
  const indexCount = items.reduce((total, { proxy }) => total + proxy.indices.length, 0);
  if (!indexCount) {
    if (pass.mesh) pass.mesh.visible = false;
    return;
  }
  const indices = new Uint32Array(indexCount), positions = new Float32Array(count);
  let vertexStart = 0, indexStart = 0;
  for (const { proxy, actor } of items) {
    const { vertices } = proxy, [x, y, z] = actor.position;
    const angle = actor.mesh.bakedFrame.rotation * Math.PI / 180;
    const sin = Math.sin(angle), cos = Math.cos(angle);
    for (let i = 0; i < vertices.length; i += 3) {
      positions[vertexStart + i] = x + vertices[i] * cos + vertices[i + 2] * sin;
      positions[vertexStart + i + 1] = y + vertices[i + 1];
      positions[vertexStart + i + 2] = z - vertices[i] * sin + vertices[i + 2] * cos;
    }
    for (const index of proxy.indices) indices[indexStart++] = vertexStart / 3 + index;
    vertexStart += vertices.length;
  }
  if (pass.mesh) {
    pass.mesh.geometry.getBuffer("aPosition").data = positions;
    pass.mesh.geometry.getIndex().data = indices;
    pass.mesh.visible = true;
    return;
  }
  const geometry = new Geometry({ attributes: {
    aPosition: { buffer: positions, format: "float32x3", stride: 12 },
  }, indexBuffer: indices });
  const state = State.for2d();
  state.depthTest = true;
  state.depthMask = true;
  state.blend = false;
  const mesh = new Mesh({ geometry, shader: new Shader({ glProgram: program, resources: { sunUniforms: uniforms } }), state });
  pass.mesh = mesh;
  pass.stage.addChild(mesh);
}

export class OutdoorLighting {
  constructor(casters, forward, surfaceY) {
    this.casters = new Map(Object.entries(casters).filter(([, model]) => model.indices.length)
      .map(([asset, model]) => [asset, prepareCaster(model)]));
    this.surfaceY = surfaceY;
    this.viewSlope = [forward[0] / forward[1], forward[2] / forward[1]];
    this.program = GlProgram.from({ vertex: casterVertex, fragment: casterFragment, name: "outdoor-caster" });
    this.static = casterPass(768);
    this.dynamic = casterPass(768);
    this.uniforms = new UniformGroup({
      uLightBounds: { value: new Float32Array(4), type: "vec4<f32>" },
      uCasterHeight: { value: new Float32Array(2), type: "vec2<f32>" },
      uLightSlope: { value: new Float32Array(2), type: "vec2<f32>" },
      uLightDirection: { value: new Float32Array(3), type: "vec3<f32>" },
      uDirectLight: { value: new Float32Array(3), type: "vec3<f32>" },
      uAmbientLight: { value: new Float32Array(3), type: "vec3<f32>" },
      uShadowsEnabled: { value: 0, type: "f32" },
    });
    this.enabled = true;
    this.setLight(outdoorLightPresets.afternoon);
  }

  get resources() {
    return { uStaticShadow: this.static.texture.source, uDynamicShadow: this.dynamic.texture.source, sunUniforms: this.uniforms };
  }

  setLight({ direction, direct, ambient }) {
    const triplet = (v) => v?.length === 3 && [...v].every(Number.isFinite);
    if (!triplet(direction) || direction[1] <= 0 || ![direct, ambient].every((value) =>
      triplet(value) && [...value].every((x) => x >= 0))) {
      throw new Error("Outdoor light needs an above-horizon direction and nonnegative linear RGB direct and ambient colors.");
    }
    const u = this.uniforms.uniforms;
    const length = Math.hypot(...direction);
    u.uLightDirection.set(direction.map((value) => value / length));
    u.uDirectLight.set(direct);
    u.uAmbientLight.set(ambient);
    // Bound long dawn and dusk shadows to a 13° equivalent elevation.
    const rise = Math.max(direction[1], Math.hypot(direction[0], direction[2]) * Math.tan(13 * Math.PI / 180));
    const slope = [Math.fround(direction[0] / rise), Math.fround(direction[2] / rise)];
    if (slope.some((value, i) => value !== u.uLightSlope[i])) {
      u.uLightSlope.set(slope);
      this.regionDirty = this.static.redraw = this.dynamic.redraw = true;
    }
    this.uniforms.update();
  }

  setView(corners) {
    this.corners = corners;
    this.regionDirty = true;
  }

  invalidate(dynamic) {
    const pass = dynamic ? this.dynamic : this.static;
    pass.dirty = pass.redraw = this.regionDirty = true;
  }

  updateRegion(actors) {
    let low = this.surfaceY, high = this.surfaceY;
    for (const actor of actors) {
      const proxy = this.casters.get(actor.asset);
      const y = actor.position[1];
      low = Math.min(low, y + (proxy?.bottom ?? 0));
      high = Math.max(high, y + Math.max(proxy?.top ?? 0, actor.height ?? 0));
    }
    const u = this.uniforms.uniforms;
    const [sx, sz] = u.uLightSlope;
    const xs = this.corners.map(({ x }) => x), zs = this.corners.map(({ y }) => y);
    // An elevated receiver at the edge of the view has an offset from the
    // ground-plane corner on the same camera ray. Include its light ray too.
    const extent = (values, cameraSlope, lightSlope) => {
      const offsets = [low, high].map((y) => (y - this.surfaceY) * cameraSlope - y * lightSlope);
      const step = 4;
      return [
        Math.floor((Math.min(...values) + Math.min(...offsets) - 1) / step) * step,
        Math.ceil((Math.max(...values) + Math.max(...offsets) + 1) / step) * step,
      ];
    };
    const [left, right] = extent(xs, this.viewSlope[0], sx);
    const [top, bottom] = extent(zs, this.viewSlope[1], sz);
    const bounds = [left, top, right - left, bottom - top];
    const heightMin = Math.floor(low) - 1, heightSpan = Math.ceil(high) + 1 - heightMin;
    if (bounds.some((value, i) => value !== u.uLightBounds[i]) ||
        heightMin !== u.uCasterHeight[0] || heightSpan !== u.uCasterHeight[1]) {
      u.uLightBounds.set(bounds);
      u.uCasterHeight.set([heightMin, heightSpan]);
      this.static.redraw = this.dynamic.redraw = true;
    }
    this.regionDirty = false;
  }

  prepare(renderer, actors) {
    const u = this.uniforms.uniforms;
    u.uShadowsEnabled = Number(this.enabled && Boolean(this.corners));
    if (u.uShadowsEnabled) {
      if (this.regionDirty) this.updateRegion(actors);
      for (const [pass, moving] of [[this.static, false], [this.dynamic, true]]) {
        if (pass.dirty) {
          const items = actors.filter((actor) => actor.movingCaster === moving && actor.castsShadow && this.casters.has(actor.asset))
            .map((actor) => ({ actor, proxy: this.casters.get(actor.asset) }));
          fillBatch(pass, items, this.program, this.uniforms);
          pass.dirty = false;
        }
        if (pass.redraw) {
          this.uniforms.update();
          renderer.render({ container: pass.stage, target: pass.target, clear: true });
          pass.updates++;
          pass.redraw = false;
        }
      }
    }
    this.uniforms.update();
  }

  destroy() {
    for (const pass of [this.static, this.dynamic]) {
      if (pass.mesh) {
        const { geometry, shader } = pass.mesh;
        pass.mesh.destroy();
        geometry.destroy(true);
        shader.destroy(false);
      }
      pass.stage.destroy();
      pass.destroy();
    }
  }
}
