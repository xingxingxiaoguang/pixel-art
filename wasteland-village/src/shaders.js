// 着色器：Toon（三阶色 + 像素阴影）、法线、ID、后期（描边 / 棱线高光 / 雾 / 风沙）
import * as THREE from 'three';
import { G, V, MOON, VIEW_W, VIEW_H, CANYON_GUST, CAMPFIRE, CRYSTAL, ATMOSPHERE } from './config.js';
import { M, lutTexture, LUT_N, HAZE1, HAZE2 } from './palette.js';

// 所有材质共用的 uniform（同一个对象引用，改一处全部生效）
export const shared = {
  tLut: { value: lutTexture },
  uLutN: { value: LUT_N },
  uMoon: { value: new THREE.Vector3(...MOON) },
  tShadow: { value: null },
  uShadowMat: { value: new THREE.Matrix4() },
  uHazeCol: { value: new THREE.Color(HAZE1) },
  uGrime: { value: 0.22 },
  uShadowBias: { value: 0.0006 },
  uShadowPx: { value: new THREE.Vector2() },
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
uniform vec3 uMoon;
uniform sampler2D tShadow;
uniform mat4 uShadowMat;
uniform float uShadowBias;
uniform vec2 uShadowPx;
uniform float uHaze;
uniform vec3 uHazeCol;
uniform float uGrime;
#ifdef GROUND_MAP
uniform sampler2D tGround;
uniform vec3 uGround;
#endif
varying vec4 vInfo;
varying vec3 vWorld;
varying vec3 vN;
${BAYER}
// 像素材质层：竖向流痕（锈水/灰浆）。低频、成条，不是逐像素噪点。
float ghash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(ghash(i), ghash(i + vec2(1.0, 0.0)), u.x),
             mix(ghash(i + vec2(0.0, 1.0)), ghash(i + vec2(1.0, 1.0)), u.x), u.y);
}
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
  return 1.0 - 0.25 * acc;   // 边缘按遮挡比例过渡，保留像素阶梯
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
    float ndl = dot(n, uMoon);
    // 背光面本身就不受光，不必再查阴影图（否则会在掠射的背光面上产生自阴影）
    float lit = ndl > 0.02 ? shadowAt(vWorld + n * (0.35 * ndl)) : 1.0;
    float bounce = clamp(-n.y, 0.0, 1.0) * 0.17;
    if (ndl + bounce <= 0.02) {
      col = ramp(idx, 2.0);
      tone = 1.0;
    } else {
      float litTone = ndl > 0.64 ? 0.0 : 0.5;
      vec3 shadow = mix(ramp(idx, 4.0), ramp(idx, 2.0), 0.68);
      col = mix(shadow, ramp(idx, litTone * 2.0), lit);
      tone = mix(1.0, litTone, lit);
    }
  }
  // 立面比水平面略压暗（廉价 AO）：墙体与大顶面分开，形体更立得住
  if (mod(flags, 8.0) < 4.0) {
    vec3 n2 = normalize(vN);
    col *= mix(1.0, 0.91, smoothstep(0.45, 0.04, abs(n2.y)));
  }
#ifndef GROUND_MAP
  // 竖向污渍：只挂在竖直面上，沿高度缓变、沿水平挤成条
  if (uGrime > 0.001) {
    float vert = smoothstep(0.35, 0.92, 1.0 - abs(normalize(vN).y));
    float band = gnoise(vec2((vWorld.x + vWorld.z) * 1.35, vWorld.y * 0.33));
    float streak = smoothstep(0.48, 0.82, band) * vert;
    col *= 1.0 - uGrime * streak * 0.4;
  }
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
uniform sampler2D tGroup;
uniform sampler2D tGroupColor;
uniform float uGroupBlend;
uniform sampler2D tLut;
uniform float uLutN;
uniform float uDepthRange;
uniform float uIdScale;
uniform float uWindTime;
uniform vec2 uRes;
uniform vec2 uFog;
uniform mat4 uInvViewProj;
uniform mat4 uView;
uniform vec3 uMoon;
uniform vec3 uHaze1;
uniform vec3 uHaze2;
uniform vec3 uCampfire;
uniform vec4 uFireLight;
uniform vec3 uCrystal;
#if STREET_LAMP_COUNT > 0
uniform vec3 uStreetLamps[STREET_LAMP_COUNT];
#endif
#if WINDOW_LIGHT_COUNT > 0
uniform vec4 uWindowLights[WINDOW_LIGHT_COUNT];  // xyz = 窗心，w = 朝 +X (1) 或 +Z (0)
#endif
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
// 在两层不同高度采样同一股气流。视线先撞到屋顶或墙体时，只合成它前面的尘。
float driftLayer(vec2 p, float surfaceY, float depth, float height, float speed) {
  float clearance = height - surfaceY;
  // 正交镜头俯角 30°，抬高 1 个世界单位时，沿视线向前移动 2 个单位。
  float layerDepth = depth - clearance * 2.0;
  float visible = smoothstep(0.0, 5.0, clearance) * smoothstep(823.0, 920.0, layerDepth)
                * (1.0 - smoothstep(1040.0, 1140.0, layerDepth));
  vec2 flow = vec2(p.x - uWindTime * speed, p.y - height);
  float curl = vnoise(flow / vec2(82.0, 31.0)) * 11.0;
  float body = vnoise(vec2(flow.x / 56.0, (flow.y + curl) / 7.0));
  float wisps = vnoise(vec2(flow.x / 23.0, (flow.y + curl) / 3.5));
  return visible * smoothstep(0.41, 0.83, body * 0.75 + wisps * 0.25);
}

// 谷口的连续尘层向上和向两侧延伸，只按视线与地形的前后关系决定覆盖范围。
vec3 canyonDustWall(vec3 col, vec3 surface) {
  vec2 ground = surface.xz / ${G.toFixed(8)};
  float lane = 0.5 * (ground.x + ground.y);
  const float wallLane = ${CANYON_GUST.lane.toFixed(1)};
  if (lane > wallLane + 15.0) return col;

  float along = ground.x - ground.y;
  float x = along - uWindTime * 15.0;
  float drift = vnoise(vec2(x / 116.0 + 0.4, 3.7)) - 0.5;
  float front = wallLane + 5.0 * drift;
  float clearance = front - lane;
  if (clearance <= -4.0) return col;
  float h = surface.y / ${V.toFixed(8)} + clearance;

  // 连续的底沙维持整面厚度，风纹沿水平方向拉长并错速平移。
  float sheet = vnoise(vec2(x / 138.0 + 2.4, h / 26.0 + 5.2));
  float flowH = h + 7.0 * drift + 5.0 * (sheet - 0.5);
  float ribbons = vnoise(vec2(x / 58.0, flowH / 6.5));
  float wisps = vnoise(vec2((along - uWindTime * 21.0) / 31.0 + 7.3, flowH / 3.6 + 2.2));
  float grainFlow = smoothstep(0.18, 0.82, mix(ribbons, wisps, 0.32));
  float opticalDepth = 0.48 + 0.24 * sheet + 0.88 * grainFlow;
  float path = smoothstep(-4.0, 12.0, clearance) * smoothstep(-7.0, 12.0, h);
  float cover = 1.0 - exp(-opticalDepth * path);

  float lit = 0.28 + 0.34 * smoothstep(2.0, 74.0, h) + 0.23 * grainFlow;
  vec3 sand = mix(uHaze1 * vec3(0.82, 0.78, 0.72), mix(uHaze1, uHaze2, 0.36), lit);
  return mix(col, sand, cover);
}

vec3 ramp(float idx, float row) { return texture2D(tLut, vec2((idx + 0.5) / uLutN, (row + 0.5) / 5.0)).rgb; }
vec4 idAt(vec2 uv) {
  vec4 t = texture2D(tId, uv);
  return vec4(floor(t.r * uIdScale + 0.5), floor(t.g * uIdScale + 0.5), 0.0, floor(t.a * uIdScale + 0.5));
}

float firelightAt(vec3 surface, vec3 normal) {
  vec3 toFire = uFireLight.xyz - surface;
  float distanceToFire = length(toFire);
  float reach = 1.0 - smoothstep(3.0, 50.0, distanceToFire / ${G.toFixed(8)});
  if (reach <= 0.0) return 0.0;

  // 朝向火堆的面接收直射光，背光侧只接收少量反弹光。
  float facing = dot(normal, toFire / max(distanceToFire, 0.01));
  float direct = mix(0.16, 1.0, smoothstep(-0.45, 0.68, facing));
  return min(1.0, reach * direct * uFireLight.w);
}

vec2 streetLightingAt(vec3 surface, vec3 normal) {
  float direct = 0.0;
  float ambient = 0.0;
#if STREET_LAMP_COUNT > 0
  const float ambientRadius = 50.0 * ${G.toFixed(8)};
  const float ambientRadius2 = ambientRadius * ambientRadius;
  for (int i = 0; i < STREET_LAMP_COUNT; i++) {
    vec3 lamp = uStreetLamps[i];
    vec3 toLamp = lamp - surface;
    float across2 = dot(toLamp.xz, toLamp.xz);
    if (across2 >= ambientRadius2) continue;

    // 柔和的环境光在灯头以下扩散，几盏灯重叠时平滑合并。
    float height = 0.45 * lamp.y - surface.y;
    float ambientDist2 = across2 + 2.6 * height * height;
    float spill = 0.75 * (1.0 - smoothstep(64.0, ambientRadius2, ambientDist2));
    ambient += (1.0 - ambient) * spill;

    if (toLamp.y <= 0.0 || across2 >= 440.0) continue;

    vec3 direction = normalize(toLamp);
    float cone = smoothstep(0.44, 0.94, direction.y);
    float reach = 1.0 - smoothstep(4.0, 440.0, across2);
    float facing = max(0.0, dot(normal, direction));
    // 临近灯光重叠时取较强的一盏，保持每盏灯下的小光区。
    direct = max(direct, cone * reach * facing);
  }
#endif
  return vec2(direct, ambient);
}

float windowAmbientAt(vec3 surface) {
  float ambient = 0.0;
#if WINDOW_LIGHT_COUNT > 0
  for (int i = 0; i < WINDOW_LIGHT_COUNT; i++) {
    vec4 pane = uWindowLights[i];
    vec3 fromPane = surface - pane.xyz;
    // 光往墙外散，墙面和窗框也能接到暖光。
    float outside = smoothstep(-1.8, 0.0, mix(fromPane.z, fromPane.x, pane.w));
    if (outside <= 0.0) continue;

    float above = 1.0 - smoothstep(5.0, 18.0, fromPane.y);
    fromPane.y *= 1.35;
    float distanceFromPane = length(fromPane) / ${G.toFixed(8)};
    float falloff = 1.0 - smoothstep(5.0, 33.0, distanceFromPane);
    float edgeGlow = 1.0 - smoothstep(2.0, 14.0, distanceFromPane);
    float warmth = outside * above * (0.66 * falloff + 0.26 * edgeGlow);
    ambient += (1.0 - ambient) * warmth;
  }
#endif
  return ambient;
}

// 最大水平半径略大于石柱的位置，光在它们外侧淡尽。
const float CRYSTAL_LIGHT_RADIUS = 12.5;

vec3 crystalMistSpace(vec3 p) {
  return p / vec3(CRYSTAL_LIGHT_RADIUS, 7.5, CRYSTAL_LIGHT_RADIUS);
}

float crystalMistAt(vec3 offset) {
  // 只累计镜头与表面之间、穿过水晶周围薄雾的路程。
  vec3 toCamera = vec3(uView[0][2], uView[1][2], uView[2][2]);
  vec3 ray = crystalMistSpace(toCamera);
  float rayScale = length(ray);
  vec3 direction = ray / rayScale;
  vec3 start = crystalMistSpace(offset + vec3(0.0, 4.5, 0.0));
  float along = dot(start, direction);
  float crossSection = 1.0 - dot(start, start) + along * along;
  if (crossSection <= 0.0) return 0.0;

  float halfChord = sqrt(crossSection);
  float exit = halfChord - along;
  if (exit <= 0.0) return 0.0;
  float enter = max(0.0, -halfChord - along);

  vec3 samplePoint = offset + toCamera * ((enter + exit) * 0.5 / rayScale);
  vec2 flow = vec2(samplePoint.x - samplePoint.z - 4.0 * uWindTime,
                   samplePoint.y + 0.19 * (samplePoint.x + samplePoint.z));
  float sheets = vnoise(flow / vec2(68.0, 12.0));
  float wisps = vnoise((flow - vec2(2.3 * uWindTime, 0.0)) / vec2(134.0, 6.0));
  float density = 0.32 + 0.45 * smoothstep(0.22, 0.78, mix(sheets, wisps, 0.32));
  // 用柔和的截面权重让雾在边缘自然散开。
  return 0.5 * (exit - enter) * crossSection * density;
}

vec3 applyCrystalLight(vec3 col, vec3 surface, vec3 normal, vec4 id, float visibility) {
  const float brightness = 1.10;
  vec3 offset = (surface - uCrystal) / ${G.toFixed(8)};
  // 晶体缓缓亮起，短暂停留，再渐暗。石台和薄雾跟随同一个周期。
  float phase = fract(uWindTime / 4.4 + 0.14);
  float breath = smoothstep(0.0, 0.40, phase) * (1.0 - smoothstep(0.48, 1.0, phase));
  float level = brightness * mix(0.85, 1.12, breath);
  float mist = crystalMistAt(offset) * brightness * mix(0.82, 1.11, breath);
  col = mix(col, vec3(0.255, 0.49, 0.61), mist);

  float groundDistance = length(offset.xz);
  if (groundDistance >= CRYSTAL_LIGHT_RADIUS) return col;

  if (id.y == ${M.crystal.toFixed(1)} && mod(id.w, 8.0) >= 4.0) {
    float facet = 0.77 + 0.23 * max(0.0, dot(normal, uMoon));
    vec3 emission = vec3(0.57, 0.89, 1.0) * (facet * level);
    return mix(col, emission, 0.84 * visibility);
  }

  float falloff = 1.0 - smoothstep(6.0, CRYSTAL_LIGHT_RADIUS, groundDistance);
  float heightFalloff = 1.0 - smoothstep(6.0, 13.0, abs(offset.y));
  float facing = max(0.0, dot(normal, -offset / max(length(offset), 0.01)));
  float light = falloff * heightFalloff * mix(0.42, 1.0, facing) * level * visibility;
  return col + vec3(0.09, 0.22, 0.28) * light;
}

void main() {
  vec2 uv = vUv;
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
  float idEdgeId = 0.0;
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
    if (i0.w < 1.5 && dot(n0, nn) < 0.9 && dev > 0.0 && dot(nn, uMoon) > dot(n0, uMoon) + 0.12) crease = 1.0;
    if (inx.x != i0.x && i0.w < 1.5) {
      if (zn < z0 - 0.02 || (abs(zn - z0) <= 0.02 && inx.x < i0.x)) { idEdge = 1.0; idMat = inx.y; idEdgeId = inx.x; }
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
  // 世界坐标投到相机的横轴 / 纵轴，镜头平移和缩放时风场仍然连续。
  vec2 windPos = (mat3(uView) * wp).xy;
  vec2 moonInView = normalize((mat3(uView) * uMoon).xy);
  float moonSide = smoothstep(-0.66, 0.66, dot(uv * 2.0 - 1.0, moonInView));
  vec3 haze = mix(uHaze1, uHaze2, 0.28 + 0.47 * moonSide);

  // 谷口整片沙墙从岩壁前经过，远处岩体仍保留空气透视。
  float farDepth = z0 + 0.5 * max(wp.y, 0.0);
  float far = smoothstep(uFog.x, uFog.y, farDepth);
  float skyDust = vnoise((windPos - vec2(uWindTime * 3.0, 0.0)) / vec2(150.0, 54.0));
  float farHaze = far * (0.19 + 0.28 * skyDust);
  col = mix(col, haze, farHaze * (silhouette ? 0.85 : 1.0));
  col = canyonDustWall(col, wp);

  // 中景：贴地的尘带较厚，高处的薄流略快，叠出疏密和剪切。
  float low = driftLayer(windPos, wp.y, z0, 8.0, 24.0);
  float high = driftLayer(windPos, wp.y, z0, 21.0, 33.0);
  col = mix(col, haze, 0.39 * low);
  col = mix(col, uHaze2, 0.23 * high);

  if (uDebug > 0.5) {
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
  // 冷月光与背光面拉开亮度，薄雾和扬尘也随环境落进蓝灰色阶。
  float luminance = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 moonTone = mix(vec3(0.39, 0.47, 0.59), vec3(0.44, 0.545, 0.68), 1.0 - c0.a);
  vec3 ambient = mix(vec3(luminance), col, 0.52) * moonTone;
  if (i0.y == ${M.fire.toFixed(1)} || i0.y == ${M.fireCore.toFixed(1)}) {
    gl_FragColor = vec4(col, 1.0);
    return;
  }
  if (i0.y == ${M.streetLamp.toFixed(1)}) {
    gl_FragColor = vec4(mix(ambient, c0.rgb, 0.67), 1.0);
    return;
  }
  if (i0.y == ${M.windowLit.toFixed(1)}) {
    gl_FragColor = vec4(mix(ambient, col, 0.67), 1.0);
    return;
  }

  vec2 street = streetLightingAt(wp, n0);
  vec3 localFill = mix(vec3(luminance), col, 0.60) * vec3(0.52, 0.56, 0.63);
  vec3 streetAmbient = localFill * vec3(1.13, 1.06, 0.91) + vec3(0.015, 0.010, 0.0);
  vec3 windowAmbient = localFill * vec3(1.22, 1.08, 0.82) + vec3(0.04, 0.015, 0.0);

  // 火堆的环境光更暖。重叠时越靠近火堆，越偏向火光的颜色。
  vec3 fireOffset = wp - uCampfire;
  fireOffset.y *= 1.35;
  float fireAmbient = 1.0 - smoothstep(14.0, 124.0, length(fireOffset) / ${G.toFixed(8)});
  vec3 campAmbient = localFill * vec3(1.26, 1.07, 0.77) + vec3(0.018, 0.008, 0.0);
  ambient = mix(ambient, streetAmbient, street.y);
  ambient = mix(ambient, windowAmbient, windowAmbientAt(wp));
  float campGlow = mix(1.0, uFireLight.w / 0.94, 0.18);
  ambient = mix(ambient, campAmbient * campGlow, fireAmbient);

  float transmission = (1.0 - 0.39 * low) * (1.0 - 0.23 * high);
  float streetlight = street.x * transmission;
  ambient += streetlight * vec3(0.238, 0.176, 0.076) * (0.35 + 0.65 * luminance);
  float firelight = firelightAt(wp, n0) * transmission;
  // 火光仍能照亮落在月影里的沙地和道具。
  vec3 fireSurface = col * mix(1.0, 1.26, smoothstep(0.5, 1.0, c0.a));
  vec3 firelit = fireSurface * vec3(1.03, 0.78, 0.50) + vec3(0.21, 0.087, 0.018) * (0.33 + 0.67 * luminance);
  vec3 litScene = mix(ambient, firelit, firelight);
  gl_FragColor = vec4(applyCrystalLight(litScene, wp, n0, i0, transmission * (1.0 - 0.45 * farHaze)), 1.0);
}`;

export function makePostMat(streetLamps = [], windowLights = [], fireLight) {
  const campfire = new THREE.Vector3(CAMPFIRE[0] * G, 7 * V, CAMPFIRE[1] * G);
  return new THREE.ShaderMaterial({
    defines: { STREET_LAMP_COUNT: streetLamps.length, WINDOW_LIGHT_COUNT: windowLights.length },
    uniforms: {
      ...shared, ...sharedId,
      tColor: { value: null }, tDepth: { value: null }, tNormal: { value: null }, tId: { value: null },
      tGroup: { value: null }, tGroupColor: { value: null }, uGroupBlend: { value: 0.7 },
      uRes: { value: new THREE.Vector2(VIEW_W, VIEW_H) },
      uInvViewProj: { value: new THREE.Matrix4() },
      uView: { value: new THREE.Matrix4() },
      uDepthRange: { value: 1 },
      uFog: { value: new THREE.Vector2(ATMOSPHERE.fog[0], ATMOSPHERE.fog[1]) },
      uHaze1: { value: new THREE.Color(HAZE1) },
      uHaze2: { value: new THREE.Color(HAZE2) },
      uCampfire: { value: campfire },
      uFireLight: { value: fireLight ?? new THREE.Vector4(campfire.x, campfire.y, campfire.z, 0.94) },
      uCrystal: { value: new THREE.Vector3(CRYSTAL[0] * G, CRYSTAL[1] * V, CRYSTAL[2] * G) },
      uStreetLamps: { value: streetLamps.map(([x, y, z]) => new THREE.Vector3(x * G, y * V, z * G)) },
      uWindowLights: { value: windowLights.map(([x, y, z, axis]) => new THREE.Vector4(x * G, y * V, z * G, axis === 'x' ? 1 : 0)) },
      uWindTime: { value: 0 },
      uDebug: { value: 0 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: POST_FS,
    depthTest: false, depthWrite: false,
  });
}
