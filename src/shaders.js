// 着色器：Toon（三阶色 + 硬边阴影）、法线、ID、后期（描边 / 棱线高光 / 雾 / 风沙）
import * as THREE from 'three';
import { G, V, SUN, VIEW_W, VIEW_H } from './config.js';
import { lutTexture, LUT_N, HAZE1, HAZE2, M } from './palette.js';

// 所有材质共用的 uniform（同一个对象引用，改一处全部生效）
export const shared = {
  tLut: { value: lutTexture },
  uLutN: { value: LUT_N },
  uSun: { value: new THREE.Vector3(...SUN) },
  tShadow: { value: null },
  uShadowMat: { value: new THREE.Matrix4() },
  uHazeCol: { value: new THREE.Color('#e8c08a') },
  uShadowBias: { value: 0.0006 },
  uShadowPx: { value: new THREE.Vector2(0.25 / 1024, 0.25 / 1024) },
  tGround: { value: null },
  uGround: { value: new THREE.Vector3() },
};

const BAYER = /* glsl */`
float bayer4(vec2 p) {
  ivec2 i = ivec2(mod(p, 4.0));
  float m[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
  return (m[i.x + i.y * 4] + 0.5) / 16.0;
}`;

const TOON_VS = /* glsl */`
attribute vec4 aInfo;
varying vec4 vInfo;
varying vec3 vWorld;
varying vec3 vN;
void main() {
  vInfo = aInfo;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const TOON_FS = /* glsl */`
uniform sampler2D tLut;
uniform float uLutN;
uniform vec3 uSun;
uniform sampler2D tShadow;
uniform mat4 uShadowMat;
uniform float uShadowBias;
uniform vec2 uShadowPx;
uniform float uHaze;
uniform vec3 uHazeCol;
#ifdef GROUND_MAP
uniform sampler2D tGround;
uniform vec3 uGround;
#endif
varying vec4 vInfo;
varying vec3 vWorld;
varying vec3 vN;
${BAYER}
vec3 ramp(float idx, float row) { return texture2D(tLut, vec2((idx + 0.5) / uLutN, (row + 0.5) / 5.0)).rgb; }
float shadowAt(vec3 p) {
  vec4 sc = uShadowMat * vec4(p, 1.0);
  vec3 s = sc.xyz * 0.5 + 0.5;
  if (s.x <= 0.0 || s.x >= 1.0 || s.y <= 0.0 || s.y >= 1.0 || s.z >= 1.0) return 1.0;
  float acc = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2((i == 0 || i == 2) ? -1.0 : 1.0, (i < 2) ? -1.0 : 1.0) * uShadowPx;
    acc += step(texture2D(tShadow, s.xy + o).r, s.z - uShadowBias);
  }
  return 1.0 - step(1.5, acc);   // acc 统计的是“被遮挡”的采样数：多数被遮挡才算在阴影里
}
void main() {
  float flags = floor(vInfo.z + 0.5);
  float dither = vInfo.w;
  if (dither < 0.999 && bayer4(gl_FragCoord.xy) >= dither) discard;
  float idx = floor(vInfo.y + 0.5);
#ifdef GROUND_MAP
  idx = floor(texture2D(tGround, (vWorld.xz / ${G.toFixed(8)} - uGround.xy) / uGround.z).r * 255.0 + 0.5);
#endif
  vec3 col; float tone = 0.0;
  if (mod(flags, 8.0) >= 4.0) {
    col = ramp(idx, 0.0);
  } else {
    vec3 n = normalize(vN);
    float ndl = dot(n, uSun);
    // 背光面本身就不受光，不必再查阴影图（否则会在掠射的背光面上产生自阴影）
    float lit = ndl > 0.02 ? shadowAt(vWorld + n * (0.35 * ndl)) : 1.0;
    // 朝下的面接收地面反弹的暖光，不会直接掉到最暗阶
    float bounce = clamp(-n.y, 0.0, 1.0) * 0.30;
    if (lit < 0.5) { col = mix(ramp(idx, 4.0), ramp(idx, 2.0), 0.42); tone = 1.0; }  // 投射阴影：冷调 + 本物体暗阶，避免整片发紫
    else if (ndl + bounce <= 0.02) { col = ramp(idx, 2.0); tone = 1.0; }   // 背光面：暖暗
    else if (ndl > 0.66) { col = ramp(idx, 0.0); }                 // 受光面
    else { col = ramp(idx, 1.0); tone = 0.5; }
  }
  // 立面比水平面略压暗（廉价 AO）：墙体与大顶面分开，形体更立得住
  if (mod(flags, 8.0) < 4.0) {
    vec3 n2 = normalize(vN);
    col *= mix(1.0, 0.91, smoothstep(0.45, 0.04, abs(n2.y)));
  }
#ifndef GROUND_MAP
  // 整块淡出：同一个物体（同一台 Kit 网格）的颜色一起向尘色靠，边界依然是硬的像素边
  // 整块淡出 + 顺带抽掉一点饱和度：远处的村子发灰、发浅，才退得下去
  col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 1.0 - uHaze * 0.55);
  col = mix(col, uHazeCol, uHaze);
#endif
  gl_FragColor = vec4(col, tone);
}`;

const NORMAL_VS = /* glsl */`
varying vec3 vN;
void main() {
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}`;
const NORMAL_FS = /* glsl */`
varying vec3 vN;
void main() { gl_FragColor = vec4(normalize(vN) * 0.5 + 0.5, 1.0); }`;

const ID_VS = /* glsl */`
attribute vec4 aInfo;
varying vec4 vInfo;
varying vec3 vWorld;
void main() {
  vInfo = aInfo;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const ID_FS = /* glsl */`
uniform float uIdScale;
#ifdef GROUND_MAP
uniform sampler2D tGround;
uniform vec3 uGround;
#endif
varying vec4 vInfo;
varying vec3 vWorld;
void main() {
#ifdef GROUND_MAP
  float idx = floor(texture2D(tGround, (vWorld.xz / ${G.toFixed(8)} - uGround.xy) / uGround.z).r * 255.0 + 0.5);
  gl_FragColor = vec4(0.0, idx / uIdScale, 0.0, 0.0);
#else
  gl_FragColor = vec4(floor(vInfo.x + 0.5) / uIdScale, floor(vInfo.y + 0.5) / uIdScale, 0.0, floor(vInfo.z + 0.5) / uIdScale);
#endif
}`;

export const sharedId = { uIdScale: { value: 1 } };

export function makeToonMat(ground) {
  return new THREE.ShaderMaterial({
    defines: ground ? { GROUND_MAP: 1 } : {},
    uniforms: Object.assign({}, shared, { uHaze: { value: 0 } }),
    vertexShader: TOON_VS, fragmentShader: TOON_FS,
  });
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
export function makeShadowMat() {
  return new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
}

const POST_FS = /* glsl */`
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tNormal;
uniform sampler2D tId;
uniform sampler2D tLut;
uniform float uLutN;
uniform float uDepthRange;
uniform float uIdScale;
uniform float uWind;
uniform vec2 uRes;
uniform vec2 uFog;
uniform mat4 uInvViewProj;
uniform mat4 uView;
uniform vec3 uSun;
uniform vec3 uHaze1;
uniform vec3 uHaze2;
uniform float uDebug;
uniform mat4 uShadowMat;
uniform sampler2D tShadow;
varying vec2 vUv;
${BAYER}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 ramp(float idx, float row) { return texture2D(tLut, vec2((idx + 0.5) / uLutN, (row + 0.5) / 5.0)).rgb; }
vec4 idAt(vec2 uv) {
  vec4 t = texture2D(tId, uv);
  return vec4(floor(t.r * uIdScale + 0.5), floor(t.g * uIdScale + 0.5), 0.0, floor(t.a * uIdScale + 0.5));
}
void main() {
  vec2 uv = vUv;
  vec2 px = gl_FragCoord.xy;
  vec4 c0 = texture2D(tColor, uv);
  float d0 = texture2D(tDepth, uv).r;
  vec3 n0 = normalize(texture2D(tNormal, uv).xyz * 2.0 - 1.0);
  vec4 i0 = idAt(uv);
  vec3 nv = mat3(uView) * n0;
  float z0 = d0 * uDepthRange;
  float silDev = 0.0;
  vec4 silId = i0;
  float crease = 0.0;
  float idEdge = 0.0;
  float idMat = i0.y;
  for (int k = 0; k < 4; k++) {
    vec2 off = k == 0 ? vec2(1.0, 0.0) : k == 1 ? vec2(-1.0, 0.0) : k == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
    vec2 uvn = uv + off / uRes;
    float zn = texture2D(tDepth, uvn).r * uDepthRange;
    vec3 nn = normalize(texture2D(tNormal, uvn).xyz * 2.0 - 1.0);
    vec4 inx = idAt(uvn);
    if (inx.w >= 1.5) continue;
    float nz = abs(nv.z) < 0.2 ? (nv.z < 0.0 ? -0.2 : 0.2) : nv.z;
    // 平面预测在掠射面上会爆掉（1/nz），先夹住；再用「绝对深度差」兜底，
    // 否则一整片斜屋顶都会被判成轮廓、涂成描边色
    float pred = clamp((nv.x * off.x + nv.y * off.y) / nz, -6.0, 6.0);
    float dev = zn - (z0 + pred);
    float dz = zn - z0;
    if (dev < -0.7 && dz > 1.6 && dev < silDev) { silDev = dev; silId = inx; }
    if (i0.w < 1.5 && dot(n0, nn) < 0.9 && dev > 0.0 && dot(nn, uSun) > dot(n0, uSun) + 0.12) crease = 1.0;
    if (inx.x != i0.x && i0.w < 1.5) {
      if (zn < z0 - 0.02 || (abs(zn - z0) <= 0.02 && inx.x < i0.x)) { idEdge = 1.0; idMat = inx.y; }
    }
  }
  vec3 col = c0.rgb;
  if (silDev < 0.0) col = ramp(silId.y, 3.0);
  else if (crease > 0.5) col = c0.a > 0.75 ? ramp(i0.y, 1.0) : ramp(i0.y, 0.0);
  else if (idEdge > 0.5) col = ramp(idMat, 2.0);

  // ── 空气透视 ──
  // 深度档位 + 低频噪声扰动：边界不是直线，而是一条条起伏的尘带
  float f = clamp((z0 - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0);
  float w1 = vnoise(vec2(px.x * 0.010 + uWind * 0.002, px.y * 0.026));
  float w2 = vnoise(vec2(px.x * 0.045, px.y * 0.060 + uWind * 0.004));
  float fw = f + (w1 - 0.5) * 0.20 + (w2 - 0.5) * 0.06;
  float q = floor(clamp(fw, 0.0, 1.0) * 6.0 + 0.5) / 6.0;
  // 逆光方向（太阳在屏幕左上）空气更亮更浅
  float sunSide = smoothstep(0.28, 1.05, dot(vec2(1.0 - uv.x, uv.y), vec2(0.82, 0.58)));
  vec3 hz = mix(uHaze1, uHaze2, sunSide);
  // 贴地尘：低处更厚，远处的东西先“没到脚”
  vec4 wp4 = uInvViewProj * vec4(uv * 2.0 - 1.0, d0 * 2.0 - 1.0, 1.0);
  float hgt = max(0.0, (wp4.xyz / wp4.w).y) / ${V.toFixed(8)};
  float low = clamp(1.0 - hgt / 24.0, 0.0, 1.0) * smoothstep(0.25, 0.72, f) * 0.45;
  float amt = clamp(q * q * 0.72 + low, 0.0, 0.78);
  amt *= 1.0 - step(0.5, i0.x);                         // 只给地面（id 0）逐像素雾，物体在 toon 里整块淡出
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(luma), col, 1.0 - amt * 0.62);        // 远处降低饱和度
  col = mix(col, hz, amt);                              // 混入尘色（对比度随之被压掉）
  // 逆光方向极淡的漫射浮尘
  col = mix(col, uHaze2, 0.05 * sunSide * amt);
  col *= 1.0 - 0.11 * smoothstep(0.60, 1.0, uv.y);   // 近景压暗，收住画面下缘
  // 画面上沿：光线穿过浮尘的散射，越靠上越白，崖壁顶端“化”进空气里
  float topAir = smoothstep(0.30, 0.0, uv.y);
  col = mix(col, mix(uHaze1, uHaze2, 0.55 + 0.35 * sunSide), topAir * 0.55);
  // 画面下沿：贴地的暖尘，压住前景让它退到“空气后面”
  float botDust = smoothstep(0.70, 1.0, uv.y);
  col = mix(col, uHaze1, botDust * 0.10);
  if (uDebug > 0.5) {
    vec3 wp = wp4.xyz / wp4.w;
    vec3 sz = (uShadowMat * vec4(wp, 1.0)).xyz * 0.5 + 0.5;
    float stored = texture2D(tShadow, sz.xy).r;
    vec3 dbg = vec3(0.0);
    if (uDebug < 1.5) dbg = vec3(fract(d0 * 8.0), d0, 0.0);
    else if (uDebug < 2.5) dbg = n0 * 0.5 + 0.5;
    else if (uDebug < 3.5) dbg = vec3(i0.x / 64.0, i0.y / 64.0, i0.w / 4.0);
    else if (uDebug < 4.5) dbg = sz * step(0.0, sz.x) * step(sz.x, 1.0) * step(0.0, sz.y) * step(sz.y, 1.0);
    else if (uDebug < 5.5) dbg = vec3(stored);
    else dbg = vec3(stored - sz.z + 0.5, clamp((sz.z - stored) * 20.0 + 0.5, 0.0, 1.0), 0.0);
    gl_FragColor = vec4(dbg, 1.0); return;
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export function makePostMat() {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...shared, ...sharedId,
      tColor: { value: null }, tDepth: { value: null }, tNormal: { value: null }, tId: { value: null },
      uRes: { value: new THREE.Vector2(VIEW_W, VIEW_H) },
      uInvViewProj: { value: new THREE.Matrix4() },
      uView: { value: new THREE.Matrix4() },
      uDepthRange: { value: 1 },
      uFog: { value: new THREE.Vector2(930, 1290) },
      // 风沙条纹只落在沙地类材质上（索引取自 palette.js 的 M）
      uHaze1: { value: new THREE.Color(HAZE1) },
      uHaze2: { value: new THREE.Color(HAZE2) },
      uWind: { value: 0 },
      uDebug: { value: 0 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: POST_FS,
    depthTest: false, depthWrite: false,
  });
}
