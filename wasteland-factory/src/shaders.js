// 着色器：Toon（三阶色 + 硬边阴影）、法线、ID、后期（描边 / 棱线高光 / 雾 / 风沙）
import * as THREE from 'three';
import { G, V, SUN, VIEW_W, VIEW_H, FOG, WATER_Y } from './config.js';
import { lutTexture, LUT_N, HAZE1, HAZE2, M } from './palette.js';

// 所有材质共用的 uniform（同一个对象引用，改一处全部生效）
export const shared = {
  tLut: { value: lutTexture },
  uLutN: { value: LUT_N },
  uSun: { value: new THREE.Vector3(...SUN) },
  tShadow: { value: null },
  uShadowMat: { value: new THREE.Matrix4() },
  uHazeCol: { value: new THREE.Color(HAZE1) },
  uShadowBias: { value: 0.0006 },
  uShadowPx: { value: new THREE.Vector2(0.25 / 1024, 0.25 / 1024) },
  tGround: { value: null },
  uGround: { value: new THREE.Vector3() },
  uTime: { value: 0 },
  uWaterY: { value: WATER_Y * V },     // 世界单位的水面高度：低于它的几何体被染成水色
  uWaterDeep: { value: M.waterDeep }, uWater: { value: M.water },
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
uniform float uTime;
uniform float uWaterY;
uniform float uWaterDeep; uniform float uWater;
#ifdef GROUND_MAP
uniform sampler2D tGround;
uniform vec3 uGround;
#endif
varying vec4 vInfo;
varying vec3 vWorld;
varying vec3 vN;
${BAYER}
// LUT 共 6 行：0 亮 1 中 2 暗 3 描边 4 冷调投影 5 水面倒影
vec3 ramp(float idx, float row) { return texture2D(tLut, vec2((idx + 0.5) / uLutN, (row + 0.5) / 6.0)).rgb; }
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
  // 地面图里的水面索引 = 挖空：露出下面的水体与倒影
  if (idx >= ${M.water.toFixed(1)} && idx <= ${M.waterDeep.toFixed(1)}) discard;
#endif
  vec3 col; float tone = 0.0;
  float id = floor(vInfo.x + 0.5);
  if (flags >= 7.5 && id > 1.5) {
    // 水面倒影：实心镜像，颜色 = LUT 第 6 行（物件自己的中阶压暗、略偏水色，认得出是什么）；
    // 离水线越远越融进水色（三档量化：0 / 0.35 / 0.65），24 px 以下不要。水纹由水面上的波光精灵负责，
    // 这里不按行留空 —— 留空会把整栋房子的倒影切成一条条横纹，认不出形状
    float d = uWaterY - vWorld.y;
    if (d > 28.0) discard;
    float fade = step(12.0, d) * 0.25 + step(20.0, d) * 0.25;
    col = mix(ramp(idx, 5.0), ramp(uWater, 1.0), fade); tone = 0.35;
  } else if (id < 1.5 && id > 0.5 && flags >= 7.5) {
    // 水底 / 波光（id=1）：阴影按水面高度查（否则桥影会沿光线滑到近岸），亮部中阶、影里暗阶
    float lit = shadowAt(vec3(vWorld.x, uWaterY, vWorld.z));
    col = lit < 0.5 ? ramp(idx, 2.0) : ramp(idx, 1.0); tone = 0.5;
  } else if (mod(flags, 8.0) >= 3.5) {
    col = ramp(idx, 0.0);
  } else {
    vec3 n = normalize(vN);
    float ndl = dot(n, uSun);
    // 背光面本身就不受光，不必再查阴影图（否则会在掠射的背光面上产生自阴影）
    float lit = ndl > 0.02 ? shadowAt(vWorld + n * (0.35 * ndl)) : 1.0;
    // 朝下的面接收地面反弹的光，不会直接掉到最暗阶
    float bounce = clamp(-n.y, 0.0, 1.0) * 0.30;
    if (lit < 0.5) { col = mix(ramp(idx, 4.0), ramp(idx, 2.0), 0.42); tone = 1.0; }  // 投影：冷调 + 本物体暗阶
    else if (ndl + bounce <= 0.02) { col = ramp(idx, 2.0); tone = 1.0; }   // 背光面
    else if (ndl > 0.66) { col = ramp(idx, 0.0); }                 // 受光面
    else { col = ramp(idx, 1.0); tone = 0.5; }
    // 立面比水平面略压暗（廉价 AO）
    col *= mix(1.0, 0.91, smoothstep(0.45, 0.04, abs(n.y)));
  }
  // 水下几何（驳岸、船底、木桩）：压暗并染上深水色，越深越重
  if (flags < 7.5 && vWorld.y < uWaterY) {
    float uw = clamp((uWaterY - vWorld.y) * 0.6, 0.0, 1.0);
    col = mix(col, ramp(uWaterDeep, 1.0), 0.45 + 0.35 * uw);
  }
#ifndef GROUND_MAP
  // 整块淡出：同一个物体的颜色一起向烟色靠，边界依然是硬的像素边；顺带抽掉饱和度
  col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 1.0 - uHaze * 0.55);
  col = mix(col, uHazeCol, uHaze);
#endif
  gl_FragColor = vec4(col, tone);
}`;

const NORMAL_VS = /* glsl */`
varying vec3 vN;
#ifdef GROUND_MAP
varying vec3 vWorld;
#endif
void main() {
  vN = normalize(mat3(modelMatrix) * normal);
#ifdef GROUND_MAP
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
#endif
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}`;
const NORMAL_FS = /* glsl */`
varying vec3 vN;
#ifdef GROUND_MAP
uniform sampler2D tGround;
uniform vec3 uGround;
varying vec3 vWorld;
#endif
void main() {
#ifdef GROUND_MAP
  // 河道处地面不写法线，让水底板/倒影的法线与 id 对得上
  float idx = floor(texture2D(tGround, (vWorld.xz / ${G.toFixed(8)} - uGround.xy) / uGround.z).r * 255.0 + 0.5);
  if (idx >= ${M.water.toFixed(1)} && idx <= ${M.waterDeep.toFixed(1)}) discard;
#endif
  gl_FragColor = vec4(normalize(vN) * 0.5 + 0.5, 1.0);
}`;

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
  if (idx >= ${M.water.toFixed(1)} && idx <= ${M.waterDeep.toFixed(1)}) discard;
  gl_FragColor = vec4(0.0, idx / uIdScale, 0.0, 0.0);
#else
  // B 通道：1 = 水面倒影像素（后期：本像素不描边，但可作为邻居参与别人的轮廓判定）
  float fl = floor(vInfo.z + 0.5);
  float water = step(7.5, fl);
  gl_FragColor = vec4(floor(vInfo.x + 0.5) / uIdScale, floor(vInfo.y + 0.5) / uIdScale, water, (fl - water * 10.0) / uIdScale);
#endif
}`;

export const sharedId = { uIdScale: { value: 1 } };

export function makeToonMat(ground, doubleSide) {
  return new THREE.ShaderMaterial({
    defines: ground ? { GROUND_MAP: 1 } : {},
    uniforms: Object.assign({}, shared, { uHaze: { value: 0 } }),
    vertexShader: TOON_VS, fragmentShader: TOON_FS,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
}
export function makeNormalMat(ground, doubleSide) {
  return new THREE.ShaderMaterial({
    defines: ground ? { GROUND_MAP: 1 } : {},
    uniforms: ground ? { tGround: shared.tGround, uGround: shared.uGround } : {},
    vertexShader: NORMAL_VS, fragmentShader: NORMAL_FS, side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
}
export function makeIdMat(ground, doubleSide) {
  return new THREE.ShaderMaterial({
    defines: ground ? { GROUND_MAP: 1 } : {},
    uniforms: { ...sharedId, tGround: shared.tGround, uGround: shared.uGround },
    vertexShader: ID_VS, fragmentShader: ID_FS,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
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
vec3 ramp(float idx, float row) { return texture2D(tLut, vec2((idx + 0.5) / uLutN, (row + 0.5) / 6.0)).rgb; }
vec4 idAt(vec2 uv) {
  vec4 t = texture2D(tId, uv);
  return vec4(floor(t.r * uIdScale + 0.5), floor(t.g * uIdScale + 0.5), step(0.5, t.b), floor(t.a * uIdScale + 0.5));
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
  // 水面倒影像素自己不描边（倒影要软），但可以当作“更远的平面”参与邻居的轮廓判定
  if (i0.z < 0.5) for (int k = 0; k < 4; k++) {
    vec2 off = k == 0 ? vec2(1.0, 0.0) : k == 1 ? vec2(-1.0, 0.0) : k == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
    vec2 uvn = uv + off / uRes;
    float zn = texture2D(tDepth, uvn).r * uDepthRange;
    vec4 inx = idAt(uvn);
    if (inx.w >= 1.5) continue;
    if (inx.z > 0.5) {
      // 倒影像素：只按深度差判定（水面总在物体后面）
      float dzw = zn - z0;
      if (dzw > 1.6 && -dzw < silDev) { silDev = -dzw; silId = inx; }
      continue;
    }
    vec3 nn = normalize(texture2D(tNormal, uvn).xyz * 2.0 - 1.0);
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

  // ── 空气透视（烟霭）──
  // 水底色板在水面下方 60 px：算雾时按水面深度算，而不是河床深度
  vec4 wp4 = uInvViewProj * vec4(uv * 2.0 - 1.0, d0 * 2.0 - 1.0, 1.0);
  float hgt = max(0.0, (wp4.xyz / wp4.w).y) / ${V.toFixed(8)};
  if (i0.x > 0.5 && i0.x < 1.5) z0 -= 2.0 * (${WATER_Y.toFixed(1)} - (wp4.xyz / wp4.w).y / ${V.toFixed(8)}) * ${V.toFixed(8)};
  // 深度档位 + 低频噪声扰动：边界不是直线，而是一条条起伏的雾带
  float f = clamp((z0 - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0);
  float w1 = vnoise(vec2(px.x * 0.010 + uWind * 0.002, px.y * 0.026));
  float w2 = vnoise(vec2(px.x * 0.045, px.y * 0.060 + uWind * 0.004));
  float fw = f + (w1 - 0.5) * 0.20 + (w2 - 0.5) * 0.06;
  float q = floor(clamp(fw, 0.0, 1.0) * 6.0 + 0.5) / 6.0;
  // 逆光方向（太阳在屏幕左上）空气更亮更淡
  float sunSide = smoothstep(0.28, 1.05, dot(vec2(1.0 - uv.x, uv.y), vec2(0.82, 0.58)));
  vec3 hz = mix(uHaze1, uHaze2, sunSide);
  // 贴地烟霭：低处更厚，远处的东西先“没到脚”；水面上（含倒影）雾更重
  float low = clamp(1.0 - hgt / 28.0, 0.0, 1.0) * smoothstep(0.25, 0.75, f) * 0.30;
  // 逐像素雾只给地面（id 0/1）和水面倒影；实体在 toon 里按物体整块淡出
  float isObj = step(1.5, i0.x) * (1.0 - i0.z);
  float amt = clamp(q * q * 0.62 + low, 0.0, 0.74) * (1.0 - isObj);
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(luma), col, 1.0 - amt * 0.62);        // 远处降低饱和度
  col = mix(col, hz, amt);                              // 混入烟色（对比度随之被压掉）
  col = mix(col, uHaze2, 0.05 * sunSide * amt);
  // 注意：vUv.y=0 在画面底边，所以“上沿”用 1-uv.y
  float vy = 1.0 - uv.y;
  col *= 1.0 - 0.09 * smoothstep(0.62, 1.0, vy);      // 近景略压暗，收住画面下缘
  // 画面上沿：远处的屋顶“化”进烟里
  float topAir = smoothstep(0.24, 0.0, vy);
  col = mix(col, mix(uHaze1, uHaze2, 0.55 + 0.35 * sunSide), topAir * 0.42);
  float botDust = smoothstep(0.72, 1.0, vy);            // 近地微尘
  col = mix(col, uHaze1, botDust * 0.08);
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
      uFog: { value: new THREE.Vector2(FOG.near, FOG.far) },
      // 烟霭色：近处灰绿、远处更亮更淡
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
