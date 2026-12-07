// 入口：渲染管线（阴影 → 颜色 → 法线 → ID → 后期）、相机与交互
import * as THREE from 'three';
import { G, VIEW_W, VIEW_H, PAN_LIMIT, CAM_TARGET, CAM_DIST, CAM_DIR as CAM_DIR_CFG, FRAMES, ATMOSPHERE, ART, MOON, SCREEN_R, SCREEN_U } from './config.js';
import { shared, sharedId, makeToonMat, makeNormalMat, makeIdMat, makeShadowMat, makePostMat } from './shaders.js';
import { buildWorld } from './world.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

THREE.ColorManagement.enabled = false;

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({
  canvas, antialias: false, alpha: false, depth: false, stencil: false,
  preserveDrawingBuffer: true, powerPreference: 'high-performance',
});
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setPixelRatio(1);
renderer.autoClear = true;

const world = buildWorld();
const scene = world.scene;

// ── 相机 ──
const camera = new THREE.OrthographicCamera(-VIEW_W / 2, VIEW_W / 2, VIEW_H / 2, -VIEW_H / 2, 1, 2000);
const CAM_DIR = new THREE.Vector3(...CAM_DIR_CFG);
const baseTarget = new THREE.Vector3(CAM_TARGET[0] * G, 0, CAM_TARGET[1] * G);
let frameName = FRAMES[0] ? 'hero' : null;
let panX = 0, panY = 0;      // 以基准分辨率像素计
let zoom = 0;                // 0: 480×270, 1: 240×135, 2: 160×90
let viewW = VIEW_W, viewH = VIEW_H;

function placeCamera() {
  const s = 1 << zoom;
  const hw = viewW / 2, hh = viewH / 2;
  camera.left = -hw; camera.right = hw; camera.top = hh; camera.bottom = -hh;
  panX = Math.max(-PAN_LIMIT, Math.min(PAN_LIMIT, panX));
  panY = Math.max(-PAN_LIMIT, Math.min(PAN_LIMIT, panY));
  const t = baseTarget.clone()
    .addScaledVector(new THREE.Vector3(...SCREEN_R), panX)
    .addScaledVector(new THREE.Vector3(...SCREEN_U), panY);
  camera.position.copy(t).addScaledVector(CAM_DIR, CAM_DIST);
  camera.lookAt(t);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
}

// ── 渲染目标 ──
const NEAREST = THREE.NearestFilter;
let colorRT = null, normalRT = null, idRT = null;
const floatOK = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
sharedId.uIdScale.value = floatOK ? 1 : 255;

function makeRTs() {
  if (colorRT) { colorRT.dispose(); normalRT.dispose(); idRT.dispose(); }
  colorRT = new THREE.WebGLRenderTarget(viewW, viewH, { minFilter: NEAREST, magFilter: NEAREST, depthTexture: new THREE.DepthTexture(viewW, viewH) });
  normalRT = new THREE.WebGLRenderTarget(viewW, viewH, { minFilter: NEAREST, magFilter: NEAREST });
  idRT = new THREE.WebGLRenderTarget(viewW, viewH, { minFilter: NEAREST, magFilter: NEAREST, type: floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType });
}

// ── 阴影 ──
const SHADOW_SIZE = 4096;
const shadowRT = new THREE.WebGLRenderTarget(SHADOW_SIZE, SHADOW_SIZE, { minFilter: NEAREST, magFilter: NEAREST, depthTexture: new THREE.DepthTexture(SHADOW_SIZE, SHADOW_SIZE) });
const shadowCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
shadowCam.layers.set(1);
const shadowMat = makeShadowMat();

function fitShadow() {
  const b = world.bounds; // 像素单位 [x0,y0,z0,x1,y1,z1]
  const moon = new THREE.Vector3(...MOON);
  const c = new THREE.Vector3((b[0] + b[3]) / 2 * G, (b[1] + b[4]) / 2 * (2 / Math.sqrt(3)), (b[2] + b[5]) / 2 * G);
  shadowCam.position.copy(c).addScaledVector(moon, 1500);
  shadowCam.lookAt(c);
  shadowCam.updateMatrixWorld(true);
  const inv = shadowCam.matrixWorldInverse;
  const mn = new THREE.Vector3(Infinity, Infinity, Infinity), mx = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  const v = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    v.set((i & 1 ? b[3] : b[0]) * G, (i & 2 ? b[4] : b[1]) * (2 / Math.sqrt(3)), (i & 4 ? b[5] : b[2]) * G).applyMatrix4(inv);
    mn.min(v); mx.max(v);
  }
  shadowCam.left = mn.x; shadowCam.right = mx.x; shadowCam.bottom = mn.y; shadowCam.top = mx.y;
  shadowCam.near = -mx.z - 10; shadowCam.far = -mn.z + 10;
  shadowCam.updateProjectionMatrix();
  shared.uShadowMat.value.multiplyMatrices(shadowCam.projectionMatrix, shadowCam.matrixWorldInverse);
  shared.uShadowPx.value.set(0.9 / (mx.x - mn.x), 0.9 / (mx.y - mn.y));
  shared.tShadow.value = shadowRT.depthTexture;
}

// ── 后期 ──
const postMat = makePostMat(world.streetLamps, world.windowLights, world.campfireLight);
// 对象组 → 描边色：kit 在建模时记录 id→组名，这里转成两张查询纹理
const outline = ART.outline ?? {};
const groupNames = Object.keys(outline.groups ?? {});
const groupIndex = new Map(groupNames.map((n, i) => [n, i + 1]));
const idGroup = new Uint8Array(1024);
for (const [id, name] of Object.entries(world.groups ?? {})) {
  const gi = groupIndex.get(name);
  if (gi) idGroup[Number(id)] = gi;
}
const groupTex = new THREE.DataTexture(idGroup, 1024, 1, THREE.RedFormat);
groupTex.minFilter = groupTex.magFilter = THREE.NearestFilter;
groupTex.needsUpdate = true;
const colorBytes = new Uint8Array(8 * 4);
const fallback = new THREE.Color(outline.default ?? '#241d18');
for (let i = 0; i < 8; i++) {
  const c = i < groupNames.length ? new THREE.Color(outline.groups[groupNames[i]]) : fallback;
  colorBytes.set([Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), 255], i * 4);
}
const groupColorTex = new THREE.DataTexture(colorBytes, 8, 1, THREE.RGBAFormat);
groupColorTex.minFilter = groupColorTex.magFilter = THREE.NearestFilter;
groupColorTex.needsUpdate = true;
postMat.uniforms.tGroup.value = groupTex;
postMat.uniforms.tGroupColor.value = groupColorTex;
postMat.uniforms.uGroupBlend.value = outline.blend ?? 0.7;

const postScene = new THREE.Scene();
const postCam = new THREE.Camera();
{
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const m = new THREE.Mesh(tri, postMat);
  m.frustumCulled = false;
  postScene.add(m);
}

const meshes = [];
scene.traverse(o => { if (o.isMesh && o.userData.mats) meshes.push(o); });

const clearColor = new THREE.Color();
const clearNormal = new THREE.Color(0.5, 0.5, 1.0);
const clearHaze = new THREE.Color(world.skyColor || '#485669');

function pass(key, rt, clear) {
  for (const m of meshes) m.material = m.userData.mats[key];
  renderer.setRenderTarget(rt);
  renderer.setClearColor(clear, key === 'toon' ? 0 : (key === 'normal' ? 1 : 0));
  renderer.clear();
  renderer.render(scene, camera);
}

function render() {
  // 1) 阴影深度
  scene.overrideMaterial = shadowMat;
  renderer.setRenderTarget(shadowRT);
  renderer.clear();
  renderer.render(scene, shadowCam);
  scene.overrideMaterial = null;
  // 2) 颜色
  pass('toon', colorRT, clearHaze);
  // 3) 法线
  pass('normal', normalRT, clearNormal);
  // 4) ID
  pass('id', idRT, clearColor);
  // 5) 后期
  const u = postMat.uniforms;
  u.tColor.value = colorRT.texture;
  u.tDepth.value = colorRT.depthTexture;
  u.tNormal.value = normalRT.texture;
  u.tId.value = idRT.texture;
  u.uRes.value.set(viewW, viewH);
  u.uDepthRange.value = camera.far - camera.near;
  u.uView.value.copy(camera.matrixWorldInverse);
  u.uInvViewProj.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
}

// ── 画布尺寸：整数倍最近邻放大 ──
function layout() {
  const scale = Math.max(1, Math.floor(Math.min(window.innerWidth / viewW, window.innerHeight / viewH)));
  canvas.width = viewW; canvas.height = viewH;
  canvas.style.width = viewW * scale + 'px';
  canvas.style.height = viewH * scale + 'px';
  renderer.setSize(viewW, viewH, false);
}
function setZoom(z) {
  zoom = Math.max(0, Math.min(2, z));
  viewW = VIEW_W >> zoom; viewH = VIEW_H >> zoom;
  makeRTs(); layout(); placeCamera();
}
window.addEventListener('resize', () => { layout(); });

// ── 机位：把 art.json 里的某一帧套到相机上 ──
function setFrame(name) {
  const f = FRAMES.find(x => x.name === name);
  if (!f) throw new Error(`未知机位: ${name}`);
  frameName = name;
  baseTarget.set(f.target[0] * G, 0, f.target[1] * G);
  panX = 0; panY = 0;
  setZoom(f.zoom ?? 0);
  return f;
}
function frameNames() { return FRAMES.map(f => f.name); }

// ── 交互 ──
let drag = null;
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
canvas.addEventListener('pointermove', e => {
  if (!drag) return;
  const scale = canvas.clientWidth / viewW;
  panX -= Math.round((e.clientX - drag.x) / scale);
  panY += Math.round((e.clientY - drag.y) / scale);
  drag.x = e.clientX; drag.y = e.clientY;
  placeCamera();
});
const endDrag = () => { drag = null; canvas.style.cursor = 'grab'; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });

const hud = document.getElementById('hud');
function exportPng() {
  const a = document.createElement('a');
  a.download = `wasteland-village-${viewW}x${viewH}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
}
window.addEventListener('keydown', e => {
  const step = 12;
  switch (e.key) {
    case 'ArrowLeft': case 'a': case 'A': panX -= step; break;
    case 'ArrowRight': case 'd': case 'D': panX += step; break;
    case 'ArrowUp': case 'w': case 'W': panY += step; break;
    case 'ArrowDown': case 's': case 'S': panY -= step; break;
    case 'z': case 'Z': setZoom((zoom + 1) % 3); return;
    case 'r': case 'R': case '0': panX = 0; panY = 0; setZoom(0); return;
    case 'p': case 'P': exportPng(); return;
    case 'h': case 'H': hud.classList.toggle('off'); return;
    default: return;
  }
  placeCamera();
});

// ── 启动 ──
setZoom(0);
fitShadow();

const FPS = 15;
let last = 0;
let frames = 0;
let frozenAt = null;   // 截图/金标用：冻结动画时间，保证同一帧每次渲染一致
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 1000 / FPS) return;
  last = now;
  if (frozenAt === null) {
    const t = Math.floor(now / 125) / 8;   // 步进时间：每秒 8 步，像素动画的节奏
    for (const u of world.updaters) u(t, now / 1000);
    postMat.uniforms.uWindTime.value = now / 1000;
  }
  render();
  frames++;
  window.__frames = frames;
}
requestAnimationFrame(frame);
// ── 多产物导出：把场景烘成带顶点色的 GLB（引擎/NPR 管线可再加工）──
function bakeVertexColors(geo) {
  const info = geo.getAttribute('aInfo');
  if (!info) return false;
  const lut = postMat.uniforms.tLut.value;
  const lutN = postMat.uniforms.uLutN.value;
  const data = lut.image.data;
  const n = info.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const idx = Math.floor(info.getY(i)) % lutN;
    const o = idx * 4;              // LUT 第 0 行 = 亮阶
    col[i * 3] = data[o] / 255;
    col[i * 3 + 1] = data[o + 1] / 255;
    col[i * 3 + 2] = data[o + 2] / 255;
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.deleteAttribute('aInfo');
  geo.deleteAttribute('uv');
  return true;
}

async function exportGLB() {
  const root = new THREE.Group();
  root.name = 'wasteland-village';
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh || !o.userData.mats) return;
    const geo = o.geometry.clone();
    const colored = bakeVertexColors(geo);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: colored, roughness: 0.92, metalness: 0 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = o.name || `mesh_${o.id}`;
    mesh.applyMatrix4(o.matrixWorld);
    root.add(mesh);
  });
  const exporter = new GLTFExporter();
  const buf = await exporter.parseAsync(root, { binary: true });
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

window.__wasteland = {
  renderer, scene, camera, world, postMat, setZoom, setFrame, frameNames,
  get frame() { return frameName; },
  get view() { return [viewW, viewH]; },
  getRTs: () => ({ colorRT, normalRT, idRT, shadowRT }),
  render,
  // 冻结 / 解冻动画：同样的 t 得到同样的画面，截图与金标才有可比性
  exportGLB,
  freeze(t = 0.75) {
    frozenAt = t;
    for (const u of world.updaters) u(t, t);
    postMat.uniforms.uWindTime.value = t;
    render();
  },
  unfreeze() { frozenAt = null; },
};
