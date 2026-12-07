// 渲染管线：4 趟离屏（阴影/颜色/法线/ID）+ 1 趟后期，相机、缩放、机位都在这里。
// 场景通过 world = buildWorld() 注入；换题材只换 scene/，换视觉语言改 theme/。
import * as THREE from 'three';
import { ART, G, V, VIEW_W, VIEW_H, PAN_LIMIT, CAM_TARGET, CAM_DIST, CAM_DIR, FRAMES, SCREEN_R, SCREEN_U } from '../config.js';
import { shared, sharedId, makeNormalMat, makeIdMat, makeShadowMat, makePostMat } from './shaders.js';

THREE.ColorManagement.enabled = false;   // 像素画按 sRGB 字节直出，不做线性化
const NEAREST = THREE.NearestFilter;

export function createPipeline(canvas, world) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: false, alpha: false, depth: false, stencil: false,
    preserveDrawingBuffer: true, powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  const scene = world.scene;

  // ── 相机：正交 45°/30°，平移沿屏幕 R/U，保证永远落在整像素 ──
  const camera = new THREE.OrthographicCamera(-VIEW_W / 2, VIEW_W / 2, VIEW_H / 2, -VIEW_H / 2, 1, 2000);
  const camDir = new THREE.Vector3(...CAM_DIR), baseTarget = new THREE.Vector3(CAM_TARGET[0] * G, 0, CAM_TARGET[1] * G);
  const screenR = new THREE.Vector3(...SCREEN_R), screenU = new THREE.Vector3(...SCREEN_U);
  let frameName = FRAMES[0]?.name ?? null, panX = 0, panY = 0, zoom = 0, viewW = VIEW_W, viewH = VIEW_H;
  function placeCamera() {
    camera.left = -viewW / 2; camera.right = viewW / 2; camera.top = viewH / 2; camera.bottom = -viewH / 2;
    panX = Math.max(-PAN_LIMIT, Math.min(PAN_LIMIT, panX));
    panY = Math.max(-PAN_LIMIT, Math.min(PAN_LIMIT, panY));
    const t = baseTarget.clone().addScaledVector(screenR, panX).addScaledVector(screenU, panY);
    camera.position.copy(t).addScaledVector(camDir, CAM_DIST);
    camera.lookAt(t);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
  }

  // ── 离屏目标：全 Nearest，ID 用 HalfFloat（不支持时退回 8bit 编码）──
  let colorRT, normalRT, idRT;
  const floatOK = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  sharedId.uIdScale.value = floatOK ? 1 : 255;
  function makeRTs() {
    colorRT?.dispose(); normalRT?.dispose(); idRT?.dispose();
    colorRT = new THREE.WebGLRenderTarget(viewW, viewH, { minFilter: NEAREST, magFilter: NEAREST, depthTexture: new THREE.DepthTexture(viewW, viewH) });
    normalRT = new THREE.WebGLRenderTarget(viewW, viewH, { minFilter: NEAREST, magFilter: NEAREST });
    idRT = new THREE.WebGLRenderTarget(viewW, viewH, { minFilter: NEAREST, magFilter: NEAREST, type: floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType });
  }

  // ── 阴影：按世界包围盒 8 角点拟合正交视锥，贴图 4096 ──
  const SHADOW_SIZE = 4096;
  const shadowRT = new THREE.WebGLRenderTarget(SHADOW_SIZE, SHADOW_SIZE, { minFilter: NEAREST, magFilter: NEAREST, depthTexture: new THREE.DepthTexture(SHADOW_SIZE, SHADOW_SIZE) });
  const shadowCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  shadowCam.layers.set(1);
  const shadowMat = makeShadowMat();
  function fitShadow() {
    const b = world.bounds, moon = new THREE.Vector3(...(world.lightDir ?? [0.35, 0.8, 0.5])).normalize();
    shared.uMoon.value.copy(moon);
    const c = new THREE.Vector3((b[0] + b[3]) / 2 * G, (b[1] + b[4]) / 2 * V, (b[2] + b[5]) / 2 * G);
    shadowCam.position.copy(c).addScaledVector(moon, 1500);
    shadowCam.lookAt(c);
    shadowCam.updateMatrixWorld(true);
    const inv = shadowCam.matrixWorldInverse;
    const mn = new THREE.Vector3(Infinity, Infinity, Infinity), mx = mn.clone().negate(), v = new THREE.Vector3();
    for (let i = 0; i < 8; i++) {
      v.set((i & 1 ? b[3] : b[0]) * G, (i & 2 ? b[4] : b[1]) * V, (i & 4 ? b[5] : b[2]) * G).applyMatrix4(inv);
      mn.min(v); mx.max(v);
    }
    shadowCam.left = mn.x; shadowCam.right = mx.x; shadowCam.bottom = mn.y; shadowCam.top = mx.y;
    shadowCam.near = -mx.z - 10; shadowCam.far = -mn.z + 10;
    shadowCam.updateProjectionMatrix();
    shared.uShadowMat.value.multiplyMatrices(shadowCam.projectionMatrix, shadowCam.matrixWorldInverse);
    shared.uShadowPx.value.set(0.9 / (mx.x - mn.x), 0.9 / (mx.y - mn.y));
    shared.tShadow.value = shadowRT.depthTexture;
  }

  // ── 后期 + 对象组描边色（id→组→色 两张 1D 查询纹理）──
  const postMat = makePostMat(world.atmosphere);
  const outline = ART.outline ?? {}, groupNames = Object.keys(outline.groups ?? {});
  const groupIndex = new Map(groupNames.map((n, i) => [n, i + 1]));
  const idGroup = new Uint8Array(1024);
  for (const [id, name] of Object.entries(world.groups ?? {})) { const gi = groupIndex.get(name); if (gi) idGroup[+id] = gi; }
  const groupTex = new THREE.DataTexture(idGroup, 1024, 1, THREE.RedFormat);
  const colorBytes = new Uint8Array(8 * 4), fallback = new THREE.Color(outline.default ?? '#241d18');
  for (let i = 0; i < 8; i++) {
    const c = i < groupNames.length ? new THREE.Color(outline.groups[groupNames[i]]) : fallback;
    colorBytes.set([Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), 255], i * 4);
  }
  const groupColorTex = new THREE.DataTexture(colorBytes, 8, 1, THREE.RGBAFormat);
  for (const t of [groupTex, groupColorTex]) { t.minFilter = t.magFilter = NEAREST; t.needsUpdate = true; }
  Object.assign(postMat.uniforms, { tGroup: { value: groupTex }, tGroupColor: { value: groupColorTex }, uGroupBlend: { value: outline.blend ?? 0.7 } });

  const postScene = new THREE.Scene(), postCam = new THREE.Camera();
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const postMesh = new THREE.Mesh(tri, postMat);
  postMesh.frustumCulled = false;
  postScene.add(postMesh);
  const meshes = [];
  scene.traverse(o => { if (o.isMesh && o.userData.mats) meshes.push(o); });

  const clearColor = new THREE.Color(), clearNormal = new THREE.Color(0.5, 0.5, 1), clearHaze = new THREE.Color(world.skyColor || '#485669');
  function pass(key, rt, clear, alpha) {
    for (const m of meshes) m.material = m.userData.mats[key];
    renderer.setRenderTarget(rt);
    renderer.setClearColor(clear, alpha);
    renderer.clear();
    renderer.render(scene, camera);
  }
  function render() {
    scene.overrideMaterial = shadowMat;
    renderer.setRenderTarget(shadowRT); renderer.clear(); renderer.render(scene, shadowCam);
    scene.overrideMaterial = null;
    pass('toon', colorRT, clearHaze, 0);
    pass('normal', normalRT, clearNormal, 1);
    pass('id', idRT, clearColor, 0);
    const u = postMat.uniforms;
    u.tColor.value = colorRT.texture; u.tDepth.value = colorRT.depthTexture;
    u.tNormal.value = normalRT.texture; u.tId.value = idRT.texture;
    u.uRes.value.set(viewW, viewH);
    u.uDepthRange.value = camera.far - camera.near;
    u.uView.value.copy(camera.matrixWorldInverse);
    u.uInvViewProj.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  }

  // ── 画布整数倍放大 ──
  function layout() {
    const scale = Math.max(1, Math.floor(Math.min(innerWidth / viewW, innerHeight / viewH)));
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
  function setFrame(name) {
    const f = FRAMES.find(x => x.name === name);
    if (!f) throw new Error(`未知机位: ${name}`);
    frameName = name;
    baseTarget.set(f.target[0] * G, 0, f.target[1] * G);
    panX = panY = 0;
    setZoom(f.zoom ?? 0);
    return f;
  }
  const frameNames = () => FRAMES.map(f => f.name);
  const panBy = (dx, dy) => { panX += dx; panY += dy; placeCamera(); };
  const reset = () => { panX = panY = 0; setZoom(0); };

  // 截图/金标：同一 t 必须得到同一画面
  let frozenAt = null;
  function freeze(t = 0.75) {
    frozenAt = t;
    for (const u of world.updaters) u(t, t);
    postMat.uniforms.uWindTime.value = t;
    render();
  }
  setZoom(0);   // 首帧前完成布局与阴影拟合
  fitShadow();

  return {
    renderer, scene, camera, world, postMat, setZoom, setFrame, frameNames, panBy, render, layout, freeze,
    unfreeze() { frozenAt = null; },
    reset,
    get frozen() { return frozenAt; },
    get zoom() { return zoom; },
    get frame() { return frameName; },
    get view() { return [viewW, viewH]; },
    getRTs: () => ({ colorRT, normalRT, idRT, shadowRT }),
  };
}
