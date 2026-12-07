// 着色器：像素渲染的四个面——Toon 三阶、法线、ID、后期描边/空气透视。
// 题材光（篝火/水晶/路灯/窗光/尘墙）不在这里：theme/atmosphere.js 以 fx 对象注入。
import * as THREE from 'three';
import { G, VIEW_W, VIEW_H } from '../config.js';
import { lutTexture, LUT_N, HAZE1, HAZE2 } from '../theme/palette.js';

const GF = G.toFixed(8);

// 所有材质共用的 uniform（同一个对象引用，改一处全部生效）
export const shared = {
  // uMoon 是主光方向：core 给中性默认值，world.lightDir 在 fitShadow 时覆盖
  tLut: { value: lutTexture }, uLutN: { value: LUT_N }, uMoon: { value: new THREE.Vector3(0.35, 0.8, 0.5).normalize() },
  tShadow: { value: null }, uShadowMat: { value: new THREE.Matrix4() }, uShadowBias: { value: 0.0006 },
  uShadowPx: { value: new THREE.Vector2() }, uHazeCol: { value: new THREE.Color(HAZE1) }, uGrime: { value: 0.22 },
  tGround: { value: null }, uGround: { value: new THREE.Vector3() },
};
export const sharedId = { uIdScale: { value: 1 } };

const BAYER = /* glsl */`
float bayer4(vec2 p) {
  ivec2 i = ivec2(mod(p, 4.0));
  float m[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
  return (m[i.x + i.y * 4] + 0.5) / 16.0;
}`;

const TOON_VS = /* glsl */`
attribute vec4 aInfo;
varying vec4 vInfo; varying vec3 vWorld; varying vec3 vN;
void main() {
  vInfo = aInfo;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const TOON_FS = /* glsl */`
uniform sampler2D tLut; uniform float uLutN; uniform vec3 uMoon;
uniform sampler2D tShadow; uniform mat4 uShadowMat; uniform float uShadowBias; uniform vec2 uShadowPx;
uniform float uHaze; uniform vec3 uHazeCol; uniform float uGrime;
#ifdef GROUND_MAP
uniform sampler2D tGround; uniform vec3 uGround;
#endif
varying vec4 vInfo; varying vec3 vWorld; varying vec3 vN;
${BAYER}
// 竖向流痕（锈水/灰浆）：低频、成条，不是逐像素噪点
float ghash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(ghash(i), ghash(i + vec2(1.0, 0.0)), u.x), mix(ghash(i + vec2(0.0, 1.0)), ghash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// LUT 五行的语义：0 亮 / 1 中 / 2 暗 / 3 描边 / 4 冷投影；光照只选行，不混新色
vec3 ramp(float idx, float row) { return texture2D(tLut, vec2((idx + 0.5) / uLutN, (row + 0.5) / 5.0)).rgb; }
float shadowAt(vec3 p) {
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
  float flags = floor(vInfo.z + 0.5), dither = vInfo.w;
  // 抖动阈值来自顶点：烟/尘/远景在 4×4 Bayer 上 discard，边缘是硬像素点而不是半透明
  if (dither < 0.999 && bayer4(gl_FragCoord.xy) >= dither) discard;
  float idx = floor(vInfo.y + 0.5);
#ifdef GROUND_MAP
  idx = floor(texture2D(tGround, (vWorld.xz / ${GF} - uGround.xy) / uGround.z).r * 255.0 + 0.5);
#endif
  vec3 col; float tone = 0.0;
  if (mod(flags, 8.0) >= 4.0) {
    col = ramp(idx, 0.0);
  } else {
    vec3 n = normalize(vN); float ndl = dot(n, uMoon);
    // 背光面不再查阴影图，否则掠射的背光面会出现自阴影
    float lit = ndl > 0.02 ? shadowAt(vWorld + n * (0.35 * ndl)) : 1.0;
    float bounce = clamp(-n.y, 0.0, 1.0) * 0.17;
    if (ndl + bounce <= 0.02) { col = ramp(idx, 2.0); tone = 1.0; }
    else {
      float litTone = ndl > 0.64 ? 0.0 : 0.5;
      vec3 shadow = mix(ramp(idx, 4.0), ramp(idx, 2.0), 0.68);
      col = mix(shadow, ramp(idx, litTone * 2.0), lit);
      tone = mix(1.0, litTone, lit);
    }
  }
  // 立面比水平面略压暗（廉价 AO），形体更立得住
  if (mod(flags, 8.0) < 4.0) col *= mix(1.0, 0.91, smoothstep(0.45, 0.04, abs(normalize(vN).y)));
#ifndef GROUND_MAP
  if (uGrime > 0.001) {
    float vert = smoothstep(0.35, 0.92, 1.0 - abs(normalize(vN).y));
    float band = gnoise(vec2((vWorld.x + vWorld.z) * 1.35, vWorld.y * 0.33));
    col *= 1.0 - uGrime * smoothstep(0.48, 0.82, band) * vert * 0.4;
  }
  // 整块淡出：同一物体的颜色一起向尘色靠，边界仍是硬像素边
  col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 1.0 - uHaze * 0.55);
  col = mix(col, uHazeCol, uHaze);
#endif
  gl_FragColor = vec4(col, tone);
}`;

const NORMAL_VS = /* glsl */`
varying vec3 vN;
void main() { vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`;
const NORMAL_FS = /* glsl */`
varying vec3 vN;
void main() { gl_FragColor = vec4(normalize(vN) * 0.5 + 0.5, 1.0); }`;

const ID_VS = /* glsl */`
attribute vec4 aInfo;
varying vec4 vInfo; varying vec3 vWorld;
void main() { vInfo = aInfo; vec4 wp = modelMatrix * vec4(position, 1.0); vWorld = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`;
const ID_FS = /* glsl */`
uniform float uIdScale;
#ifdef GROUND_MAP
uniform sampler2D tGround; uniform vec3 uGround;
#endif
varying vec4 vInfo; varying vec3 vWorld;
void main() {
#ifdef GROUND_MAP
  float idx = floor(texture2D(tGround, (vWorld.xz / ${GF} - uGround.xy) / uGround.z).r * 255.0 + 0.5);
  gl_FragColor = vec4(0.0, idx / uIdScale, 0.0, 0.0);
#else
  gl_FragColor = vec4(floor(vInfo.x + 0.5) / uIdScale, floor(vInfo.y + 0.5) / uIdScale, 0.0, floor(vInfo.z + 0.5) / uIdScale);
#endif
}`;

export function makeToonMat(ground) {
  return new THREE.ShaderMaterial({ defines: ground ? { GROUND_MAP: 1 } : {}, uniforms: Object.assign({}, shared, { uHaze: { value: 0 } }), vertexShader: TOON_VS, fragmentShader: TOON_FS });
}
export function makeNormalMat() {
  return new THREE.ShaderMaterial({ vertexShader: NORMAL_VS, fragmentShader: NORMAL_FS });
}
export function makeIdMat(ground) {
  return new THREE.ShaderMaterial({
    defines: ground ? { GROUND_MAP: 1 } : {},
    uniforms: { ...sharedId, tGround: shared.tGround, uGround: shared.uGround },
    vertexShader: ID_VS, fragmentShader: ID_FS,
  });
}
export function makeShadowMat() { return new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); }

// ── 后期：屏幕空间描边 + 空气透视 + 雾；题材光由 theme/atmosphere.js 注入 ──
// 像素画的后处理不是滤镜：描边只补 1px、远雾按深度整块混、风尘按屏幕空间噪声切硬边。
const NO_FX = {
  defines: {}, uniforms: { uFog: { value: new THREE.Vector2(1000, 1200) } },
  uniformsGLSL: '', functions: '', call: 'col',
};
const POST_FS = fx => /* glsl */`
uniform sampler2D tColor, tDepth, tNormal, tId, tGroup, tGroupColor, tLut, tShadow;
uniform float uGroupBlend, uLutN, uDepthRange, uIdScale, uWindTime;
uniform vec2 uRes, uFog;
uniform mat4 uInvViewProj, uView, uShadowMat;
uniform vec3 uMoon, uHaze1, uHaze2;
${fx.uniformsGLSL}
varying vec2 vUv;
${BAYER}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// LUT 五行的语义：0 亮 / 1 中 / 2 暗 / 3 描边 / 4 冷投影
vec3 ramp(float idx, float row) { return texture2D(tLut, vec2((idx + 0.5) / uLutN, (row + 0.5) / 5.0)).rgb; }
vec4 idAt(vec2 uv) {
  vec4 t = texture2D(tId, uv);
  return vec4(floor(t.r * uIdScale + 0.5), floor(t.g * uIdScale + 0.5), 0.0, floor(t.a * uIdScale + 0.5));
}
${fx.functions}

void main() {
  vec2 uv = vUv;
  vec4 c0 = texture2D(tColor, uv);
  float d0 = texture2D(tDepth, uv).r;
  vec3 n0 = normalize(texture2D(tNormal, uv).xyz * 2.0 - 1.0);
  vec4 i0 = idAt(uv);
  vec3 nv = mat3(uView) * n0;
  float z0 = d0 * uDepthRange, silDev = 0.0, crease = 0.0, idEdge = 0.0, idEdgeId = 0.0, idMat = i0.y;
  vec4 silId = i0;
  // 四邻域：剪影=平面预测失败，折角=法线突变，接缝=ID 变化；都只写 1px
  for (int k = 0; k < 4; k++) {
    vec2 off = k == 0 ? vec2(1.0, 0.0) : k == 1 ? vec2(-1.0, 0.0) : k == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
    vec2 uvn = uv + off / uRes;
    float zn = texture2D(tDepth, uvn).r * uDepthRange;
    vec3 nn = normalize(texture2D(tNormal, uvn).xyz * 2.0 - 1.0);
    vec4 inx = idAt(uvn);
    if (inx.w >= 1.5) continue;
    // 平面预测在掠射面上会爆掉（1/nz），先夹住，再用绝对深度差兜底
    float nz = abs(nv.z) < 0.2 ? (nv.z < 0.0 ? -0.2 : 0.2) : nv.z;
    float pred = clamp((nv.x * off.x + nv.y * off.y) / nz, -6.0, 6.0);
    float dev = zn - (z0 + pred), dz = zn - z0;
    if (dev < -0.7 && dz > 1.6 && dev < silDev) { silDev = dev; silId = inx; }
    if (i0.w < 1.5 && dot(n0, nn) < 0.9 && dev > 0.0 && dot(nn, uMoon) > dot(n0, uMoon) + 0.12) crease = 1.0;
    if (inx.x != i0.x && i0.w < 1.5 && (zn < z0 - 0.02 || (abs(zn - z0) <= 0.02 && inx.x < i0.x))) {
      idEdge = 1.0; idMat = inx.y; idEdgeId = inx.x;
    }
  }
  bool silhouette = silDev < 0.0;
  vec3 col = c0.rgb;
  float gid = floor(texture2D(tGroup, vec2((silId.x + 0.5) / 1024.0, 0.5)).r * 255.0 + 0.5);
  vec3 groupLine = gid > 0.5 ? texture2D(tGroupColor, vec2((gid + 0.5) / 8.0, 0.5)).rgb : ramp(silId.y, 3.0);
  if (silhouette) col = mix(ramp(silId.y, 3.0), groupLine, uGroupBlend);
  else if (crease > 0.5) col = mix(c0.rgb, ramp(i0.y, c0.a > 0.75 ? 1.0 : 0.0), 0.74);
  else if (idEdge > 0.5) {
    vec3 line = mix(ramp(idMat, 2.0), ramp(idMat, 3.0), 0.28);
    float gE = floor(texture2D(tGroup, vec2((idEdgeId + 0.5) / 1024.0, 0.5)).r * 255.0 + 0.5);
    vec3 gc = gE > 0.5 ? texture2D(tGroupColor, vec2((gE + 0.5) / 8.0, 0.5)).rgb : line;
    col = mix(line, gc, uGroupBlend * 0.6);
  }
  vec4 wp4 = uInvViewProj * vec4(uv * 2.0 - 1.0, d0 * 2.0 - 1.0, 1.0);
  vec3 wp = wp4.xyz / wp4.w;
  vec2 windPos = (mat3(uView) * wp).xy;
  vec2 moonInView = normalize((mat3(uView) * uMoon).xy);
  float moonSide = smoothstep(-0.66, 0.66, dot(uv * 2.0 - 1.0, moonInView));
  vec3 haze = mix(uHaze1, uHaze2, 0.28 + 0.47 * moonSide);
  float farDepth = z0 + 0.5 * max(wp.y, 0.0), far = smoothstep(uFog.x, uFog.y, farDepth);
  float skyDust = vnoise((windPos - vec2(uWindTime * 3.0, 0.0)) / vec2(150.0, 54.0));
  float farHaze = far * (0.19 + 0.28 * skyDust);
  col = mix(col, haze, farHaze * (silhouette ? 0.85 : 1.0));
  gl_FragColor = vec4(${fx.call}, 1.0);
}`;

// fx 契约（theme/atmosphere.js 提供）：defines / uniforms / uniformsGLSL / functions / call。
// call 是 main 末尾的调用表达式，可读 col、c0、wp、n0、i0、z0、windPos、farHaze、haze。
export function makePostMat(fx = NO_FX) {
  return new THREE.ShaderMaterial({
    defines: fx.defines,
    uniforms: {
      ...shared, ...sharedId, ...fx.uniforms,
      tColor: { value: null }, tDepth: { value: null }, tNormal: { value: null }, tId: { value: null },
      tGroup: { value: null }, tGroupColor: { value: null }, uGroupBlend: { value: 0.7 },
      uRes: { value: new THREE.Vector2(VIEW_W, VIEW_H) }, uInvViewProj: { value: new THREE.Matrix4() },
      uView: { value: new THREE.Matrix4() }, uDepthRange: { value: 1 },
      uHaze1: { value: new THREE.Color(HAZE1) }, uHaze2: { value: new THREE.Color(HAZE2) },
      uWindTime: { value: 0 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: POST_FS(fx),
    depthTest: false, depthWrite: false,
  });
}
