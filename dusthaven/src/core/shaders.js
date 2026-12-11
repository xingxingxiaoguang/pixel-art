// 着色器：像素渲染的四个面——Toon 三阶、法线、ID、后期描边/空气透视。
// surface 和 fx 分别提供可选的材质处理与后期合成。
import * as THREE from 'three';
import { ART, G } from '../config.js';
import { lutTexture, LUT_N } from '../theme/palette.js';

export const F_GROUND_CONTACT = 8;
const GF = G.toFixed(8);

// 所有材质共用的 uniform（同一个对象引用，改一处全部生效）
export const shared = {
  tLut: { value: lutTexture }, uLutN: { value: LUT_N }, uLightDir: { value: new THREE.Vector3() },
  tShadow: { value: null }, uShadowMat: { value: new THREE.Matrix4() }, uShadowBias: { value: 0.0006 },
  uShadowPx: { value: new THREE.Vector2() }, uHasShadow: { value: false },
  tGround: { value: null }, uGround: { value: new THREE.Vector3() },
};

const COVERAGE = /* glsl */`
float bayer4(vec2 p) {
  ivec2 i = ivec2(mod(p, 4.0));
  float m[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
  return (m[i.x + i.y * 4] + 0.5) / 16.0;
}
void applyCoverage(float coverage) {
  if (coverage < 0.999 && bayer4(gl_FragCoord.xy) >= coverage) discard;
}`;

const SURFACE_VS = /* glsl */`
attribute vec4 aInfo;
varying vec4 vInfo; varying vec3 vWorld; varying vec3 vN;
void main() {
  vInfo = aInfo;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const TOON_FS = surface => /* glsl */`
uniform sampler2D tLut; uniform float uLutN; uniform vec3 uLightDir;
uniform sampler2D tShadow; uniform mat4 uShadowMat; uniform float uShadowBias; uniform vec2 uShadowPx;
${surface.uniformsGLSL ?? ''}
uniform bool uHasShadow;
#ifdef GROUND_MAP
uniform sampler2D tGround; uniform vec3 uGround;
#endif
varying vec4 vInfo; varying vec3 vWorld; varying vec3 vN;
${COVERAGE}
${surface.functions ?? ''}
// LUT 五行的语义：0 亮 / 1 中 / 2 暗 / 3 描边 / 4 投影；阴影覆盖率和大气可在色阶间混合
vec3 ramp(float idx, float row) { return texture2D(tLut, vec2((idx + 0.5) / uLutN, (row + 0.5) / 5.0)).rgb; }
float shadowAt(vec3 p) {
  if (!uHasShadow) return 1.0;
  vec4 sc = uShadowMat * vec4(p, 1.0); vec3 s = sc.xyz * 0.5 + 0.5;
  if (s.x <= 0.0 || s.x >= 1.0 || s.y <= 0.0 || s.y >= 1.0 || s.z >= 1.0) return 1.0;
  float acc = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2((i == 0 || i == 2) ? -1.0 : 1.0, (i < 2) ? -1.0 : 1.0) * uShadowPx;
    acc += step(texture2D(tShadow, s.xy + o).r, s.z - uShadowBias);
  }
  return 1.0 - 0.25 * acc;   // 边缘按遮挡比例过渡，保留像素阶梯
}
void main() {
  applyCoverage(vInfo.w);
  float flags = floor(vInfo.z + 0.5);
  float idx = floor(vInfo.y + 0.5);
#ifdef GROUND_MAP
  idx = floor(texture2D(tGround, (vWorld.xz / ${GF} - uGround.xy) / uGround.z).r * 255.0 + 0.5);
#endif
  vec3 col; float tone = 0.0;
  if (mod(flags, 8.0) >= 4.0) {
    col = ramp(idx, 0.0);
  } else if (dot(uLightDir, uLightDir) == 0.0) {
    col = ramp(idx, 1.0); tone = 0.5;
  } else {
    ${surface.shade ?? `float ndl = dot(normalize(vN), uLightDir);
    tone = ndl <= 0.0 ? 1.0 : (ndl > 0.5 ? 0.0 : 0.5);
    col = mix(ramp(idx, 4.0), ramp(idx, tone * 2.0), shadowAt(vWorld));`}
  }
${surface.finish ?? ''}
  gl_FragColor = vec4(col, tone);
}`;

const NORMAL_FS = /* glsl */`
varying vec3 vN; varying vec4 vInfo;
${COVERAGE}
void main() { applyCoverage(vInfo.w); gl_FragColor = vec4(normalize(vN) * 0.5 + 0.5, 1.0); }`;

const ID_FS = /* glsl */`
${COVERAGE}
#ifdef GROUND_MAP
uniform sampler2D tGround; uniform vec3 uGround;
#endif
varying vec4 vInfo; varying vec3 vWorld;
void main() {
  applyCoverage(vInfo.w);
#ifdef GROUND_MAP
  float idx = floor(texture2D(tGround, (vWorld.xz / ${GF} - uGround.xy) / uGround.z).r * 255.0 + 0.5);
  gl_FragColor = vec4(0.0, idx, 0.0, 0.0) / 255.0;
#else
  vec3 info = floor(vInfo.xyz + 0.5);
  gl_FragColor = vec4(mod(info.x, 256.0), info.y, floor(info.x / 256.0), info.z) / 255.0;
#endif
}`;

export function makeToonMat(ground, surface = {}) {
  return new THREE.ShaderMaterial({ defines: ground ? { GROUND_MAP: 1 } : {}, uniforms: { ...shared, ...surface.uniforms }, vertexShader: SURFACE_VS, fragmentShader: TOON_FS(surface) });
}
export function makeNormalMat() {
  return new THREE.ShaderMaterial({ vertexShader: SURFACE_VS, fragmentShader: NORMAL_FS });
}
export function makeIdMat(ground) {
  return new THREE.ShaderMaterial({
    defines: ground ? { GROUND_MAP: 1 } : {},
    uniforms: { tGround: shared.tGround, uGround: shared.uGround },
    vertexShader: SURFACE_VS, fragmentShader: ID_FS,
  });
}
export function makeShadowMat() { return new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); }

// ── 后期：可选描边与主题合成 ──
const NO_FX = { defines: {}, uniforms: {}, uniformsGLSL: '', functions: '', call: 'col' };
const POST_FS = fx => /* glsl */`
uniform sampler2D tColor, tDepth, tNormal, tId, tOutline, tLut, tShadow;
uniform float uGroupBlend, uOutlineStrength, uLutN, uDepthRange, uTime, uGroundContactHeight;
uniform vec2 uRes; uniform bool uBaseView, uOpaqueSky;
uniform mat4 uInvViewProj, uView, uShadowMat;
uniform vec3 uLightDir;
${fx.uniformsGLSL}
varying vec2 vUv;
// LUT 五行的语义：0 亮 / 1 中 / 2 暗 / 3 描边 / 4 投影
vec3 ramp(float idx, float row) { return texture2D(tLut, vec2((idx + 0.5) / uLutN, (row + 0.5) / 5.0)).rgb; }
vec4 idAt(vec2 uv) {
  vec4 bytes = floor(texture2D(tId, uv) * 255.0 + 0.5);
  return vec4(bytes.r + 256.0 * bytes.b, bytes.g, mod(floor(bytes.a / ${F_GROUND_CONTACT}.0), 2.0), mod(bytes.a, ${F_GROUND_CONTACT}.0));
}
vec3 outlineColor(float objectId, vec3 fallback) {
  ivec2 size = textureSize(tOutline, 0);
  int id = int(objectId);
  if (id >= size.x * size.y) return fallback;
  vec4 entry = texelFetch(tOutline, ivec2(id % size.x, id / size.x), 0);
  return mix(fallback, entry.rgb, entry.a);
}
${fx.functions}
void main() {
  vec2 uv = vUv;
  vec4 c0 = texture2D(tColor, uv);
  float d0 = texture2D(tDepth, uv).r;
  if (d0 >= 1.0 && !uOpaqueSky) { gl_FragColor = vec4(0.0); return; }
  if (uBaseView) { gl_FragColor = vec4(c0.rgb, 1.0); return; }
  vec4 wp4 = uInvViewProj * vec4(uv * 2.0 - 1.0, d0 * 2.0 - 1.0, 1.0);
  vec3 wp = wp4.xyz / wp4.w;
  vec3 n0 = normalize(texture2D(tNormal, uv).xyz * 2.0 - 1.0);
  vec4 i0 = idAt(uv);
  vec3 nv = mat3(uView) * n0;
  float z0 = d0 * uDepthRange, silDev = 0.0, crease = 0.0, idEdge = 0.0, idEdgeId = 0.0, idMat = i0.y;
  vec4 silId = i0;
  bool silhouette = false; vec3 col = c0.rgb;
#ifdef OUTLINE
  // 四邻域：剪影=平面预测失败，折角=法线突变，接缝=ID 变化；都只写 1px
  bool atContact = false, ground = i0.x == 0.0 && n0.y > 0.98 && abs(wp.y) < 0.5;
  for (int k = 0; k < 4; k++) {
    vec2 off = k == 0 ? vec2(1.0, 0.0) : k == 1 ? vec2(-1.0, 0.0) : k == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
    vec2 uvn = uv + off / uRes;
    float zn = texture2D(tDepth, uvn).r * uDepthRange;
    vec3 nn = normalize(texture2D(tNormal, uvn).xyz * 2.0 - 1.0);
    vec4 inx = idAt(uvn);
    if (inx.w >= 1.5) continue;
    float dz = zn - z0;
    if ((ground && inx.z > 0.5) || (i0.z > 0.5 && inx.x == 0.0 && nn.y > 0.98)) {
      float neighborY = wp.y + (uInvViewProj * vec4(off * 2.0 / uRes, dz * 2.0 / uDepthRange, 0.0)).y;
      atContact = ground ? abs(neighborY) < uGroundContactHeight : abs(neighborY) < 0.5 && abs(wp.y) < uGroundContactHeight;
      if (atContact) break;
    }
    // 平面预测在掠射面上会爆掉（1/nz），先夹住，再用绝对深度差兜底
    float nz = abs(nv.z) < 0.2 ? (nv.z < 0.0 ? -0.2 : 0.2) : nv.z;
    float pred = clamp((nv.x * off.x + nv.y * off.y) / nz, -6.0, 6.0);
    float dev = zn - (z0 + pred);
    if (dev < -0.7 && dz > 1.6 && dev < silDev) { silDev = dev; silId = inx; }
    if (i0.w < 1.5 && dot(n0, nn) < 0.9 && dev > 0.0 && dot(nn, uLightDir) > dot(n0, uLightDir) + 0.12) crease = 1.0;
    if (inx.x != i0.x && i0.w < 1.5 && (zn < z0 - 0.02 || (abs(zn - z0) <= 0.02 && inx.x < i0.x))) {
      idEdge = 1.0; idMat = inx.y; idEdgeId = inx.x;
    }
  }
  silhouette = !atContact && silDev < 0.0;
  if (silhouette) {
    vec3 line = ramp(silId.y, 3.0);
    col = mix(line, outlineColor(silId.x, line), uGroupBlend);
  }
  else if (!atContact && crease > 0.5) col = mix(c0.rgb, ramp(i0.y, c0.a > 0.75 ? 1.0 : 0.0), 0.74);
  else if (!atContact && idEdge > 0.5) {
    vec3 line = mix(ramp(idMat, 2.0), ramp(idMat, 3.0), 0.28);
    col = mix(line, outlineColor(idEdgeId, line), uGroupBlend * 0.6);
  }
  col = mix(c0.rgb, col, uOutlineStrength);
#endif
  gl_FragColor = vec4(${fx.call}, 1.0);
}`;
// fx 契约（theme/atmosphere.js 提供）：defines / uniforms / uniformsGLSL / functions / call。
// call 是 main 末尾的调用表达式，可读 col、c0、wp、n0、i0、z0、uv、silhouette。
export function makePostMat(fx = NO_FX) {
  return new THREE.ShaderMaterial({
    defines: { ...fx.defines, ...(ART.outline && ART.outline.enabled !== false ? { OUTLINE: 1 } : {}) },
    uniforms: {
      ...shared, ...fx.uniforms,
      tColor: { value: null }, tDepth: { value: null }, tNormal: { value: null }, tId: { value: null },
      tOutline: { value: null }, uBaseView: { value: false }, uOpaqueSky: { value: false }, uGroupBlend: { value: 0.7 },
      uOutlineStrength: { value: ART.outline?.strength ?? 1 },
      uGroundContactHeight: { value: (ART.outline?.groundContact?.height ?? 0) * (ART.scene?.pixelsPerMeter ?? 1) },
      uRes: { value: new THREE.Vector2() }, uInvViewProj: { value: new THREE.Matrix4() },
      uView: { value: new THREE.Matrix4() }, uDepthRange: { value: 1 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: POST_FS(fx),
    depthTest: false, depthWrite: false,
  });
}
