// 题材光照层：把「废土村」的光源和大气写成一段可插拔的后期 GLSL。
// 本主题从对象和深度信息合成远雾、风尘和题材光。
// 换视觉语言时改这个文件，不必碰 core/shaders.js。
import * as THREE from 'three';
import { G, V, ART } from '../config.js';
import { M } from './palette.js';

// 这一版的视觉语言参数：雾/天空、主光方向、光源坐标、谷口风。
export const ATMOSPHERE = ART.atmosphere;
export const { campfire: CAMPFIRE, crystal: CRYSTAL, gust: CANYON_GUST } = ART.scene;

const GF = G.toFixed(8), VF = V.toFixed(8), LANE = CANYON_GUST.lane.toFixed(1);
const FIRE = M.fire.toFixed(1), FIRE_CORE = M.fireCore.toFixed(1);
const STREET_LAMP = M.streetLamp.toFixed(1), WINDOW_LIT = M.windowLit.toFixed(1), CRYSTAL_ID = M.crystal.toFixed(1);

export function makeAtmosphere({ streetLamps = [], windowLights = [], fireLight } = {}) {
  const campfire = new THREE.Vector3(CAMPFIRE[0] * G, 7 * V, CAMPFIRE[1] * G);
  const uniforms = {
    uHaze1: { value: new THREE.Color(ATMOSPHERE.hazeColors[0]) }, uHaze2: { value: new THREE.Color(ATMOSPHERE.hazeColors[1]) },
    uFog: { value: new THREE.Vector2(ATMOSPHERE.fog[0], ATMOSPHERE.fog[1]) },
    uCampfire: { value: campfire },
    uFireLight: { value: fireLight ?? new THREE.Vector4(campfire.x, campfire.y, campfire.z, 0.94) },
    uCrystal: { value: new THREE.Vector3(CRYSTAL[0] * G, CRYSTAL[1] * V, CRYSTAL[2] * G) },
    uStreetLamps: { value: streetLamps.map(([x, y, z]) => new THREE.Vector3(x * G, y * V, z * G)) },
    uWindowLights: { value: windowLights.map(([x, y, z, axis]) => new THREE.Vector4(x * G, y * V, z * G, axis === 'x' ? 1 : 0)) },
  };

  const uniformsGLSL = /* glsl */`
uniform vec2 uFog; uniform vec3 uHaze1, uHaze2, uCampfire, uCrystal;
uniform vec4 uFireLight;
#if STREET_LAMP_COUNT > 0
uniform vec3 uStreetLamps[STREET_LAMP_COUNT];
#endif
#if WINDOW_LIGHT_COUNT > 0
uniform vec4 uWindowLights[WINDOW_LIGHT_COUNT];  // xyz = 窗心，w = 朝 +X(1) / +Z(0)
#endif`;

  // 谷口连续尘墙：向上、向两侧延伸，只按视线与地形的前后关系决定覆盖
  const functions = /* glsl */`
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 canyonDustWall(vec3 col, vec3 surface) {
  vec2 ground = surface.xz / ${GF};
  float lane = 0.5 * (ground.x + ground.y);
  if (lane > ${LANE} + 15.0) return col;
  float along = ground.x - ground.y, x = along - uTime * 15.0;
  float drift = vnoise(vec2(x / 116.0 + 0.4, 3.7)) - 0.5;
  float front = ${LANE} + 5.0 * drift, clearance = front - lane;
  if (clearance <= -4.0) return col;
  float h = surface.y / ${VF} + clearance;
  float sheet = vnoise(vec2(x / 138.0 + 2.4, h / 26.0 + 5.2));
  float flowH = h + 7.0 * drift + 5.0 * (sheet - 0.5);
  float ribbons = vnoise(vec2(x / 58.0, flowH / 6.5));
  float wisps = vnoise(vec2((along - uTime * 21.0) / 31.0 + 7.3, flowH / 3.6 + 2.2));
  float grainFlow = smoothstep(0.18, 0.82, mix(ribbons, wisps, 0.32));
  float opticalDepth = 0.48 + 0.24 * sheet + 0.88 * grainFlow;
  float path = smoothstep(-4.0, 12.0, clearance) * smoothstep(-7.0, 12.0, h);
  float cover = 1.0 - exp(-opticalDepth * path);
  float lit = 0.28 + 0.34 * smoothstep(2.0, 74.0, h) + 0.23 * grainFlow;
  vec3 sand = mix(uHaze1 * vec3(0.82, 0.78, 0.72), mix(uHaze1, uHaze2, 0.36), lit);
  return mix(col, sand, cover);
}
float firelightAt(vec3 surface, vec3 normal) {
  vec3 toFire = uFireLight.xyz - surface;
  float distanceToFire = length(toFire);
  float reach = 1.0 - smoothstep(3.0, 50.0, distanceToFire / ${GF});
  if (reach <= 0.0) return 0.0;
  float facing = dot(normal, toFire / max(distanceToFire, 0.01));
  return min(1.0, reach * mix(0.16, 1.0, smoothstep(-0.45, 0.68, facing)) * uFireLight.w);
}
vec2 streetLightingAt(vec3 surface, vec3 normal) {
  float direct = 0.0, ambient = 0.0;
#if STREET_LAMP_COUNT > 0
  const float ambientRadius = 50.0 * ${GF};
  const float ambientRadius2 = ambientRadius * ambientRadius;
  for (int i = 0; i < STREET_LAMP_COUNT; i++) {
    vec3 lamp = uStreetLamps[i], toLamp = lamp - surface;
    float across2 = dot(toLamp.xz, toLamp.xz);
    if (across2 >= ambientRadius2) continue;
    float height = 0.45 * lamp.y - surface.y;
    float spill = 0.75 * (1.0 - smoothstep(64.0, ambientRadius2, across2 + 2.6 * height * height));
    ambient += (1.0 - ambient) * spill;
    if (toLamp.y <= 0.0 || across2 >= 440.0) continue;
    vec3 direction = normalize(toLamp);
    float cone = smoothstep(0.44, 0.94, direction.y), reach = 1.0 - smoothstep(4.0, 440.0, across2);
    direct = max(direct, cone * reach * max(0.0, dot(normal, direction)));
  }
#endif
  return vec2(direct, ambient);
}
float windowAmbientAt(vec3 surface) {
  float ambient = 0.0;
#if WINDOW_LIGHT_COUNT > 0
  for (int i = 0; i < WINDOW_LIGHT_COUNT; i++) {
    vec4 pane = uWindowLights[i]; vec3 fromPane = surface - pane.xyz;
    float outside = smoothstep(-1.8, 0.0, mix(fromPane.z, fromPane.x, pane.w));
    if (outside <= 0.0) continue;
    float above = 1.0 - smoothstep(5.0, 18.0, fromPane.y);
    fromPane.y *= 1.35;
    float distanceFromPane = length(fromPane) / ${GF};
    float falloff = 1.0 - smoothstep(5.0, 33.0, distanceFromPane);
    float edgeGlow = 1.0 - smoothstep(2.0, 14.0, distanceFromPane);
    ambient += (1.0 - ambient) * outside * above * (0.66 * falloff + 0.26 * edgeGlow);
  }
#endif
  return ambient;
}
const float CRYSTAL_LIGHT_RADIUS = 12.5;
vec3 crystalMistSpace(vec3 p) { return p / vec3(CRYSTAL_LIGHT_RADIUS, 7.5, CRYSTAL_LIGHT_RADIUS); }
float crystalMistAt(vec3 offset) {
  vec3 toCamera = vec3(uView[0][2], uView[1][2], uView[2][2]);
  vec3 ray = crystalMistSpace(toCamera); float rayScale = length(ray);
  vec3 direction = ray / rayScale;
  vec3 start = crystalMistSpace(offset + vec3(0.0, 4.5, 0.0));
  float along = dot(start, direction), crossSection = 1.0 - dot(start, start) + along * along;
  if (crossSection <= 0.0) return 0.0;
  float halfChord = sqrt(crossSection), exit = halfChord - along;
  if (exit <= 0.0) return 0.0;
  float enter = max(0.0, -halfChord - along);
  vec3 samplePoint = offset + toCamera * ((enter + exit) * 0.5 / rayScale);
  vec2 flow = vec2(samplePoint.x - samplePoint.z - 4.0 * uTime, samplePoint.y + 0.19 * (samplePoint.x + samplePoint.z));
  float sheets = vnoise(flow / vec2(68.0, 12.0));
  float wisps = vnoise((flow - vec2(2.3 * uTime, 0.0)) / vec2(134.0, 6.0));
  float density = 0.32 + 0.45 * smoothstep(0.22, 0.78, mix(sheets, wisps, 0.32));
  return 0.5 * (exit - enter) * crossSection * density;
}
vec3 applyCrystalLight(vec3 col, vec3 surface, vec3 normal, vec4 id, float visibility) {
  const float brightness = 1.10;
  vec3 offset = (surface - uCrystal) / ${GF};
  float phase = fract(uTime / 4.4 + 0.14);
  float breath = smoothstep(0.0, 0.40, phase) * (1.0 - smoothstep(0.48, 1.0, phase));
  float level = brightness * mix(0.85, 1.12, breath);
  float mist = crystalMistAt(offset) * brightness * mix(0.82, 1.11, breath);
  col = mix(col, vec3(0.255, 0.49, 0.61), mist);
  float groundDistance = length(offset.xz);
  if (groundDistance >= CRYSTAL_LIGHT_RADIUS) return col;
  if (id.y == ${CRYSTAL_ID} && mod(id.w, 8.0) >= 4.0) {
    float facet = 0.77 + 0.23 * max(0.0, dot(normal, uLightDir));
    return mix(col, vec3(0.57, 0.89, 1.0) * (facet * level), 0.84 * visibility);
  }
  float falloff = 1.0 - smoothstep(6.0, CRYSTAL_LIGHT_RADIUS, groundDistance);
  float heightFalloff = 1.0 - smoothstep(6.0, 13.0, abs(offset.y));
  float facing = max(0.0, dot(normal, -offset / max(length(offset), 0.01)));
  return col + vec3(0.09, 0.22, 0.28) * falloff * heightFalloff * mix(0.42, 1.0, facing) * level * visibility;
}
// 在两层高度采样同一股气流；视线先撞到屋顶/墙体时，只合成它前面的尘
float driftLayer(vec2 p, float surfaceY, float depth, float height, float speed) {
  float clearance = height - surfaceY;
  float layerDepth = depth - clearance * 2.0;   // 正交俯角 30°：抬高 1，沿视线前移 2
  float visible = smoothstep(0.0, 5.0, clearance) * smoothstep(823.0, 920.0, layerDepth)
                * (1.0 - smoothstep(1040.0, 1140.0, layerDepth));
  vec2 flow = vec2(p.x - uTime * speed, p.y - height);
  float curl = vnoise(flow / vec2(82.0, 31.0)) * 11.0;
  float body = vnoise(vec2(flow.x / 56.0, (flow.y + curl) / 7.0));
  float wisps = vnoise(vec2(flow.x / 23.0, (flow.y + curl) / 3.5));
  return visible * smoothstep(0.41, 0.83, body * 0.75 + wisps * 0.25);
}
// core 已完成描边/远雾；这里接题材光、谷口尘墙与两层贴地尘带，顺序与重构前一致。
vec3 applySceneFx(vec3 col, vec3 raw, float tone, vec3 wp, vec3 n0, vec4 id,
                  float z0, vec2 uv, bool silhouette) {
  vec2 windPos = (mat3(uView) * wp).xy;
  vec2 moonInView = normalize((mat3(uView) * uLightDir).xy);
  float moonSide = smoothstep(-0.66, 0.66, dot(uv * 2.0 - 1.0, moonInView));
  vec3 haze = mix(uHaze1, uHaze2, 0.28 + 0.47 * moonSide);
  float farDepth = z0 + 0.5 * max(wp.y, 0.0), far = smoothstep(uFog.x, uFog.y, farDepth);
  float skyDust = vnoise((windPos - vec2(uTime * 3.0, 0.0)) / vec2(150.0, 54.0));
  float farHaze = far * (0.19 + 0.28 * skyDust);
  col = mix(col, haze, farHaze * (silhouette ? 0.85 : 1.0));
  col = canyonDustWall(col, wp);
  // 中景贴地尘带较厚，高处薄流略快，叠出疏密与剪切
  float low = driftLayer(windPos, wp.y, z0, 8.0, 24.0), high = driftLayer(windPos, wp.y, z0, 21.0, 33.0);
  col = mix(col, haze, 0.39 * low);
  col = mix(col, uHaze2, 0.23 * high);
  float luminance = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 moonTone = mix(vec3(0.39, 0.47, 0.59), vec3(0.44, 0.545, 0.68), 1.0 - tone);
  vec3 ambient = mix(vec3(luminance), col, 0.52) * moonTone;
  if (id.y == ${FIRE} || id.y == ${FIRE_CORE}) return col;
  if (id.y == ${STREET_LAMP}) return mix(ambient, raw, 0.67);
  if (id.y == ${WINDOW_LIT}) return mix(ambient, col, 0.67);
  vec2 street = streetLightingAt(wp, n0);
  vec3 localFill = mix(vec3(luminance), col, 0.60) * vec3(0.52, 0.56, 0.63);
  vec3 streetAmbient = localFill * vec3(1.13, 1.06, 0.91) + vec3(0.015, 0.010, 0.0);
  vec3 windowAmbient = localFill * vec3(1.22, 1.08, 0.82) + vec3(0.04, 0.015, 0.0);
  vec3 fireOffset = wp - uCampfire; fireOffset.y *= 1.35;
  float fireAmbient = 1.0 - smoothstep(14.0, 124.0, length(fireOffset) / ${GF});
  vec3 campAmbient = localFill * vec3(1.26, 1.07, 0.77) + vec3(0.018, 0.008, 0.0);
  ambient = mix(ambient, streetAmbient, street.y);
  ambient = mix(ambient, windowAmbient, windowAmbientAt(wp));
  float campGlow = mix(1.0, uFireLight.w / 0.94, 0.18);
  ambient = mix(ambient, campAmbient * campGlow, fireAmbient);
  float transmission = (1.0 - 0.39 * low) * (1.0 - 0.23 * high);
  float streetlight = street.x * transmission;
  ambient += streetlight * vec3(0.238, 0.176, 0.076) * (0.35 + 0.65 * luminance);
  float firelight = firelightAt(wp, n0) * transmission;
  vec3 fireSurface = col * mix(1.0, 1.26, smoothstep(0.5, 1.0, tone));
  vec3 firelit = fireSurface * vec3(1.03, 0.78, 0.50) + vec3(0.21, 0.087, 0.018) * (0.33 + 0.67 * luminance);
  vec3 litScene = mix(ambient, firelit, firelight);
  return applyCrystalLight(litScene, wp, n0, id, transmission * (1.0 - 0.45 * farHaze));
}`;

  return {
    defines: { STREET_LAMP_COUNT: uniforms.uStreetLamps.value.length, WINDOW_LIGHT_COUNT: uniforms.uWindowLights.value.length },
    uniforms,
    uniformsGLSL,
    functions,
    call: 'applySceneFx(col, c0.rgb, c0.a, wp, n0, i0, z0, uv, silhouette)',
  };
}
