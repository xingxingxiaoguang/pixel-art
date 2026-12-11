// 着色器：像素渲染的四个面——Toon 三阶、法线、ID、后期描边/空气透视。
// surface 和 fx 分别提供可选的材质处理与后期合成。
import * as THREE from 'three';
import { G, SCREEN_R, SCREEN_U } from '../config.js';
import { F_GROUND_CONTACT, F_GROUND_SURFACE, F_NOLINE } from './kit.js';

const GF = G.toFixed(8);

// 所有材质共用的 uniform（同一个对象引用，改一处全部生效）
export function surfaceUniforms({ lutTexture, LUT_N }, space) {
  const modes = { object: 0, world: 1, screen: 2 };
  if (!Object.hasOwn(modes, space)) throw new Error(`不支持的覆盖坐标系: ${space}`);
  return {
    uCoverageSpace: { value: modes[space] },
    tLut: { value: lutTexture }, uLutN: { value: LUT_N }, uLightDir: { value: new THREE.Vector3() },
    tShadow: { value: null }, uShadowMat: { value: new THREE.Matrix4() }, uShadowBias: { value: 0.0006 },
    uShadowPx: { value: new THREE.Vector2() }, uHasShadow: { value: false },
    tGround: { value: null }, uGround: { value: new THREE.Vector3() },
  };
}

const COVERAGE = /* glsl */`
uniform int uCoverageSpace; varying vec2 vCoveragePx;
float bayer4(vec2 p) {
  ivec2 i = ivec2(mod(p, 4.0));
  float m[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
  return (m[i.x + i.y * 4] + 0.5) / 16.0;
}
void applyCoverage(float coverage) {
  if (coverage < 0.999 && bayer4(uCoverageSpace == 2 ? gl_FragCoord.xy : vCoveragePx) >= coverage) discard;
}`;

const SURFACE_VS = /* glsl */`
attribute vec4 aInfo;
uniform int uCoverageSpace; varying vec2 vCoveragePx;
varying vec4 vInfo; varying vec3 vWorld; varying vec3 vN;
void main() {
  vInfo = aInfo;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  // 把采样位置投到等距的两条屏幕基轴上，镜头平移时不重新排列网点。
  vec3 anchor = uCoverageSpace == 0 ? position : wp.xyz;
  vCoveragePx = vec2(dot(anchor, vec3(${SCREEN_R.join(', ')})), dot(anchor, vec3(${SCREEN_U.join(', ')})));
  vWorld = wp.xyz; vN = normalize(transpose(inverse(mat3(modelMatrix))) * normal);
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
#ifdef NORMAL_TONE
  // 一次相同的材质求值让自定义分阶、投影和背光都能参与后期。颜色通道保留真实透明度。
  gl_FragColor = vec4(normalize(vN) * 0.5 + 0.5, tone);
#else
  gl_FragColor = vec4(col, 1.0);
#endif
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
  gl_FragColor = vec4(0.0, idx, 0.0, ${F_GROUND_SURFACE}.0) / 255.0;
#else
  vec3 info = floor(vInfo.xyz + 0.5);
  gl_FragColor = vec4(mod(info.x, 256.0), info.y, floor(info.x / 256.0), info.z) / 255.0;
#endif
}`;

export function makeToonMat(ground, surface, shared, normalTone = false) {
  return new THREE.ShaderMaterial({ defines: { ...(ground ? { GROUND_MAP: 1 } : {}), ...(normalTone ? { NORMAL_TONE: 1 } : {}) }, uniforms: { ...shared, ...surface.uniforms }, vertexShader: SURFACE_VS, fragmentShader: TOON_FS(surface) });
}
export function makeIdMat(ground, shared) {
  return new THREE.ShaderMaterial({
    defines: ground ? { GROUND_MAP: 1 } : {},
    uniforms: { uCoverageSpace: shared.uCoverageSpace, tGround: shared.tGround, uGround: shared.uGround },
    vertexShader: SURFACE_VS, fragmentShader: ID_FS,
  });
}
export function makeShadowMat(shared) {
  return new THREE.ShaderMaterial({ uniforms: { uCoverageSpace: shared.uCoverageSpace },
    vertexShader: SURFACE_VS, fragmentShader: NORMAL_FS, side: THREE.DoubleSide, colorWrite: false });
}

// ── 后期：可选描边与主题合成 ──
const NO_FX = { defines: {}, uniforms: {}, uniformsGLSL: '', functions: '', call: 'col' };
const POST_FS = fx => /* glsl */`
uniform sampler2D tColor, tDepth, tNormal, tId, tOutline, tLut, tShadow;
uniform float uGroupBlend, uLutN, uDepthRange, uTime, uGroundContactHeight;
uniform vec2 uRes; uniform int uPass; uniform bool uOpaqueSky;
uniform mat4 uInvViewProj, uView, uShadowMat;
uniform vec3 uLightDir;
${fx.uniformsGLSL}
varying vec2 vUv;
// LUT 五行的语义：0 亮 / 1 中 / 2 暗 / 3 描边 / 4 投影
vec3 ramp(float idx, float row) { return texture2D(tLut, vec2((idx + 0.5) / uLutN, (row + 0.5) / 5.0)).rgb; }
vec4 idAt(vec2 uv) {
  vec4 bytes = floor(texture2D(tId, uv) * 255.0 + 0.5);
  return vec4(bytes.r + 256.0 * bytes.b, bytes.g, 0.0, bytes.a);
}
vec3 worldAt(vec2 uv, float depth) {
  vec4 point = uInvViewProj * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  return point.xyz / point.w;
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
  // 颜色缓冲保存预乘 RGB。透明底上的烟有颜色但没有深度，必须保留。
  if (uPass == 1) { gl_FragColor = c0; return; }
  if (uPass > 1) {
    if (d0 >= 1.0) { gl_FragColor = vec4(0.0); return; }
    vec4 key = idAt(uv);
    vec3 idColor = fract((key.x + 1.0) * vec3(0.618, 0.347, 0.213));
    vec3 swatch = uPass == 2 ? texture2D(tNormal, uv).rgb : idColor;
    gl_FragColor = vec4(swatch, 1.0); return;
  }
  if (d0 >= 1.0 && !uOpaqueSky) { gl_FragColor = c0; return; }
  float alpha = c0.a;
  c0.rgb /= max(alpha, 1.0 / 255.0);
  vec4 normalTone = texture2D(tNormal, uv);
  float surfaceTone = d0 >= 1.0 ? 0.0 : normalTone.a;
  vec3 n0 = normalize(normalTone.xyz * 2.0 - 1.0);
  vec4 i0 = idAt(uv);
  vec3 wp = worldAt(uv, d0);
  vec3 nv = mat3(uView) * n0;
  float z0 = d0 * uDepthRange, crease = 0.0, idEdge = 0.0, idEdgeId = 0.0, idMat = i0.y;
  bool silhouette = false; vec3 col = c0.rgb;
#ifdef OUTLINE
  int flags = int(i0.w);
  bool support = (flags & ${F_GROUND_SURFACE}) != 0;
  bool foot = (flags & ${F_GROUND_CONTACT}) != 0;
  bool atContact = false;
  // 四邻域：剪影=平面预测失败，折角=法线突变，接缝=ID 变化；都只写 1px
  for (int k = 0; k < 4; k++) {
    vec2 off = k == 0 ? vec2(1.0, 0.0) : k == 1 ? vec2(-1.0, 0.0) : k == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
    vec2 uvn = uv + off / uRes;
    float dn = texture2D(tDepth, uvn).r, zn = dn * uDepthRange;
    vec3 nn = normalize(texture2D(tNormal, uvn).xyz * 2.0 - 1.0);
    vec4 inx = idAt(uvn);
    // F_NOLINE 与 F_EMIT 是独立位。保留细线自己的颜色，也避免它给相邻面加线。
    int neighborFlags = int(inx.w);
    if (d0 >= 1.0 || ((flags | neighborFlags) & ${F_NOLINE}) != 0) continue;
    if (uGroundContactHeight > 0.0 && dn < 1.0 &&
        ((support && (neighborFlags & ${F_GROUND_CONTACT}) != 0) || (foot && (neighborFlags & ${F_GROUND_SURFACE}) != 0))) {
      // 用承载面的法线量接缝距离，架高的铺面和坡道也能使用同一个阈值。
      vec3 separation = worldAt(uvn, dn) - wp;
      atContact = abs(dot(separation, support ? n0 : nn)) < uGroundContactHeight;
      if (atContact) break;
    }
    // 平面预测在掠射面上会爆掉（1/nz），先夹住，再用绝对深度差兜底
    float nz = abs(nv.z) < 0.2 ? (nv.z < 0.0 ? -0.2 : 0.2) : nv.z;
    float pred = clamp((nv.x * off.x + nv.y * off.y) / nz, -6.0, 6.0);
    float dev = zn - (z0 + pred), dz = zn - z0;
    if (dz > 1.6 && dev > 1.6) silhouette = true;
    if (dot(n0, nn) < 0.9 && dev > 0.0 && dot(nn, uLightDir) > dot(n0, uLightDir) + 0.12) crease = 1.0;
    if (abs(dev) <= 1.6 && inx.x < i0.x) {
      idEdge = 1.0; idMat = inx.y; idEdgeId = inx.x;
    }
  }
  silhouette = silhouette && !atContact;
  if (silhouette) {
    vec3 line = ramp(i0.y, 3.0);
    col = mix(line, outlineColor(i0.x, line), uGroupBlend);
  }
  else if (!atContact && crease > 0.5) col = mix(c0.rgb, ramp(i0.y, surfaceTone > 0.75 ? 1.0 : 0.0), 0.74);
  else if (!atContact && idEdge > 0.5) {
    vec3 line = mix(ramp(idMat, 2.0), ramp(idMat, 3.0), 0.28);
    col = mix(line, outlineColor(idEdgeId, line), uGroupBlend * 0.6);
  }
#endif
  // 旧 fx.call 将 c0.a 当作明暗阶。真实覆盖度另外保存在 alpha 中。
  c0.a = surfaceTone;
  gl_FragColor = vec4((${fx.call}) * alpha, alpha);
}`;

// fx 契约（theme/atmosphere.js 提供）：defines / uniforms / uniformsGLSL / functions / call。
// call 是 main 末尾的调用表达式，可读 col、c0、wp、n0、i0、z0、uv、silhouette。
export function makePostMat(shared, fx = NO_FX, outline) {
  return new THREE.ShaderMaterial({
    defines: { ...fx.defines, ...(outline && outline.enabled !== false ? { OUTLINE: 1 } : {}) },
    uniforms: {
      ...shared, ...fx.uniforms,
      tColor: { value: null }, tDepth: { value: null }, tNormal: { value: null }, tId: { value: null },
      tOutline: { value: null }, uPass: { value: 0 }, uOpaqueSky: { value: false }, uGroupBlend: { value: 0.7 },
      uGroundContactHeight: { value: outline?.groundContact?.height ?? 0 },
      uRes: { value: new THREE.Vector2() }, uInvViewProj: { value: new THREE.Matrix4() },
      uView: { value: new THREE.Matrix4() }, uDepthRange: { value: 1 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: POST_FS(fx),
    depthTest: false, depthWrite: false,
  });
}
