// 渲染管线：4 趟离屏（阴影/颜色/法线/ID）+ 1 趟后期，相机、缩放、机位都在这里。
// 场景通过 world = buildWorld() 注入；换题材只换 scene/，换视觉语言改 theme/。
import * as THREE from 'three';
import { ART, G, V, PAN_LIMIT, CAM_TARGET, CAM_DIST, CAM_DIR, FRAMES, viewSizes, SCREEN_R, SCREEN_U } from '../config.js';
import { framing } from './framing.js';
import { getSceneUniforms } from './world.js';
import { makePostMat } from './shaders.js';

const pixelColor = value => new THREE.Color(value).convertLinearToSRGB();
const NEAREST = THREE.NearestFilter;

export function createPipeline(canvas, world) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: false, alpha: true, depth: false, stencil: false,
    preserveDrawingBuffer: true, powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  const { scene } = world;
  const shared = world.uniforms ?? getSceneUniforms(scene);

  // ── 相机：正交 45°/30°，平移沿屏幕 R/U，保证永远落在整像素 ──
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2000);
  const camDir = new THREE.Vector3(...CAM_DIR), baseTarget = new THREE.Vector3(CAM_TARGET[0] * G, 0, CAM_TARGET[1] * G);
  const screenR = new THREE.Vector3(...SCREEN_R), screenU = new THREE.Vector3(...SCREEN_U);
  let frameName = null, panX = 0, panY = 0, zoom = 0, viewW = 0, viewH = 0;
  function placeCamera() {
    camera.left = -Math.floor(viewW / 2); camera.right = camera.left + viewW;
    camera.top = Math.floor(viewH / 2); camera.bottom = camera.top - viewH;
    panX = Math.max(-PAN_LIMIT, Math.min(PAN_LIMIT, panX));
    panY = Math.max(-PAN_LIMIT, Math.min(PAN_LIMIT, panY));
    const t = baseTarget.clone().addScaledVector(screenR, Math.round(panX)).addScaledVector(screenU, Math.round(panY));
    camera.position.copy(t).addScaledVector(camDir, CAM_DIST);
    camera.lookAt(t);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
  }

  // RGBA8：R/B 存物体 ID 的低/高字节，G 存材质，A 存标志。
  let colorRT, normalRT, idRT;
  function makeRTs() {
    colorRT?.dispose(); normalRT?.dispose(); idRT?.dispose();
    colorRT = new THREE.WebGLRenderTarget(viewW, viewH, { minFilter: NEAREST, magFilter: NEAREST, depthTexture: new THREE.DepthTexture(viewW, viewH) });
    normalRT = new THREE.WebGLRenderTarget(viewW, viewH, { minFilter: NEAREST, magFilter: NEAREST });
    idRT = new THREE.WebGLRenderTarget(viewW, viewH, { minFilter: NEAREST, magFilter: NEAREST });
  }

  // ── 阴影：按世界包围盒 8 角点拟合正交视锥，贴图 4096 ──
  const SHADOW_SIZE = 4096;
  const shadowRT = new THREE.WebGLRenderTarget(SHADOW_SIZE, SHADOW_SIZE, { minFilter: NEAREST, magFilter: NEAREST, depthTexture: new THREE.DepthTexture(SHADOW_SIZE, SHADOW_SIZE) });
  const shadowCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  shadowCam.layers.set(1);
  function fitShadow() {
    const b = world.bounds, direction = shared.uLightDir.value;
    const c = new THREE.Vector3((b[0] + b[3]) / 2 * G, (b[1] + b[4]) / 2 * V, (b[2] + b[5]) / 2 * G);
    shadowCam.position.copy(c).addScaledVector(direction, 1500);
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
    // 两种材质使用同一光向和阴影范围；原生材质仍走 Three 的阴影采样。
    if (world.keyLight) {
      const sun = world.keyLight;
      sun.position.copy(shadowCam.position);
      sun.target.position.copy(c);
      sun.target.updateMatrixWorld(true);
      sun.shadow.camera.copy(shadowCam);
      sun.shadow.camera.layers.set(0);
    }
    shared.uShadowMat.value.multiplyMatrices(shadowCam.projectionMatrix, shadowCam.matrixWorldInverse);
    shared.uShadowPx.value.set(0.9 / (mx.x - mn.x), 0.9 / (mx.y - mn.y));
    shared.tShadow.value = shadowRT.depthTexture;
  }

  // 每个对象直接查 RGBA 描边色；未登记的对象沿用材质描边。
  const outline = world.outline ?? ART.outline;
  const postMat = makePostMat(shared, world.atmosphere, outline);
  const groups = Object.entries(world.groups ?? {});
  const count = groups.reduce((n, [id]) => Math.max(n, Number(id) + 1), 1);
  if (count > 65536) throw new RangeError('物体 ID 超过 16 位范围');
  const width = Math.min(count, renderer.capabilities.maxTextureSize), height = Math.ceil(count / width);
  const colors = new Uint8Array(width * height * 4);
  for (const [id, name] of groups) {
    const hex = outline?.groups?.[name] ?? outline?.default;
    if (!hex) continue;
    const { r, g, b } = pixelColor(hex);
    colors.set([Math.round(r * 255), Math.round(g * 255), Math.round(b * 255), 255], Number(id) * 4);
  }
  const lines = new THREE.DataTexture(colors, width, height);
  lines.needsUpdate = true;
  postMat.uniforms.tOutline.value = lines;
  postMat.uniforms.uGroupBlend.value = outline?.blend ?? 0.7;

  const postScene = new THREE.Scene(), postCam = new THREE.Camera();
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const postMesh = new THREE.Mesh(tri, postMat);
  postMesh.frustumCulled = false;
  postScene.add(postMesh);
  const meshes = [];
  scene.traverse(o => {
    if (o.userData.mats) meshes.push(o);
    if (o.isLight && o.castShadow) renderer.shadowMap.enabled = true;
  });
  // Three 会改写 customDepthMaterial.side。混合光照沿用原有背面投影，
  // 但把两套投影的材质分开，让首帧、缓存与重画使用相同的面。
  if (renderer.shadowMap.enabled) {
    for (const m of meshes) {
      if (!m.castShadow || !m.customDepthMaterial || m.customDepthMaterial !== m.userData.mats.shadow) continue;
      const shadow = m.customDepthMaterial;
      m.customDepthMaterial = shadow.clone();
      m.customDepthMaterial.uniforms = shadow.uniforms;
      shadow.side = THREE.BackSide;
    }
  }
  renderer.shadowMap.autoUpdate = false;

  const clearColor = new THREE.Color(0), clearNormal = new THREE.Color(0.5, 0.5, 1), clearHaze = pixelColor(world.skyColor ?? ART.background ?? 0);
  function pass(key, rt, clear, alpha) {
    for (const m of meshes) m.material = m.userData.mats[key];
    renderer.setRenderTarget(rt);
    renderer.setClearColor(clear, alpha);
    renderer.clear();
    renderer.render(scene, camera);
  }
  // 仅在作品明确声明投影静止时复用。取景、换通道和非投影动画不会影响光空间。
  let shadowDirty = true;
  function invalidateShadows() {
    if (shared.uHasShadow.value) fitShadow();
    shadowDirty = true;
  }
  canvas.addEventListener('webglcontextrestored', invalidateShadows);
  function render() {
    const refresh = ART.staticShadows !== true || shadowDirty;
    if (refresh && shared.uHasShadow.value) {
      // 每个投影体保留自身的镂空贴图或 Kit 抖动覆盖。
      for (const m of meshes) m.material = m.userData.mats.shadow ?? m.userData.mats.toon;
      renderer.setRenderTarget(shadowRT); renderer.clear(); renderer.render(scene, shadowCam);
    }
    renderer.shadowMap.needsUpdate = refresh && renderer.shadowMap.enabled;
    pass('toon', colorRT, clearHaze, postMat.uniforms.uOpaqueSky.value ? 1 : 0);
    shadowDirty = false;
    pass('normal', normalRT, clearNormal, 1);
    pass('id', idRT, clearColor, 0);
    for (const mesh of meshes) mesh.material = mesh.userData.mats.toon;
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

  // 已摆放的实体表面查询。pixel 读像素中心的相机射线，xz 从正上方读多层承载面。
  // 返回实际三角形交点，透明裁切、抖动、着色器位移仍应以取景 ID 为准。
  function raycast({pixel, xz}) {
    scene.updateMatrixWorld(true);
    const ray = new THREE.Raycaster();
    if (pixel) {
      const [x,y] = pixel;
      ray.setFromCamera({x:2*(x+.5)/viewW-1, y:1-2*(y+.5)/viewH}, camera);
    } else {
      const [x,z] = xz;
      const top = new THREE.Box3().setFromObject(scene).max.y;
      if (!Number.isFinite(top)) return [];
      ray.set(new THREE.Vector3(x*G, top+1, z*G), new THREE.Vector3(0,-1,0));
    }
    const targets = [];
    scene.traverseVisible(o => { if (o.isMesh && o.userData.mats) targets.push(o); });
    return ray.intersectObjects(targets, false).flatMap(({object,face,point}) => {
      if (!face) return [];
      const normal = face.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(object.matrixWorld));
      if (xz && normal.y <= 0) return [];
      return [{object, vertex:face.a, at:[point.x/G,point.y/V,point.z/G], normal:normal.toArray()}];
    });
  }

  // ── 画布整数倍放大 ──
  function layout() {
    const views = viewSizes([innerWidth, innerHeight]);
    zoom = Math.min(zoom, views.length - 1);
    const [w, h] = views[zoom];
    if (w !== viewW || h !== viewH) { viewW = w; viewH = h; makeRTs(); }
    placeCamera();
    const scale = Math.max(1, Math.floor(Math.min(innerWidth / viewW, innerHeight / viewH)));
    canvas.style.width = viewW * scale + 'px';
    canvas.style.height = viewH * scale + 'px';
    renderer.setSize(viewW, viewH, false);
  }
  function setZoom(z) {
    if (!Number.isInteger(z)) throw new RangeError('缩放档位须为整数');
    zoom = Math.max(0, z);
    layout();
    render();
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
  function setPass(name) {
    const modes = { final: 0, base: 1, normal: 2, id: 3 };
    if (!Object.hasOwn(modes, name)) throw new RangeError(`未知渲染层: ${name}`);
    if (postMat.uniforms.uPass.value === modes[name]) return;
    postMat.uniforms.uPass.value = modes[name];
    render();
  }
  const frameNames = () => FRAMES.map(f => f.name);
  const panBy = (dx, dy) => { panX += dx; panY += dy; placeCamera(); render(); };
  const reset = () => { panX = panY = 0; setZoom(0); };

  // 同一个绝对时间可重复取样，便于烘焙循环与学习对照。
  let frozenAt = null;
  function sampleTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('动画时间须为非负有限秒数');
    const fps = ART.animation?.stepFps;
    const step = fps ? Math.floor(seconds * fps) / fps : seconds;
    for (const update of world.updaters ?? []) update(step, seconds);
    postMat.uniforms.uTime.value = seconds;
  }
  function freeze(t = 0.75) {
    sampleTime(t);
    frozenAt = t;
    render();
  }
  const lightDir = world.lightDir ?? ART.lightDir;
  shared.uLightDir.value.fromArray(lightDir ?? [0, 0, 0]).normalize();
  shared.uHasShadow.value = Boolean(lightDir && world.bounds);
  postMat.uniforms.uOpaqueSky.value = (world.skyColor ?? ART.background) != null;
  layout();
  if (shared.uHasShadow.value) fitShadow();

  return {
    renderer, scene, camera, world, postMat, setZoom, setFrame, setPass, frameNames, panBy, render, layout, sampleTime, freeze,
    unfreeze() { frozenAt = null; },
    reset, invalidateShadows, raycast, kitScale: [G,V,G],
    get framing() {
      const target = FRAMES.find(f=>f.name===frameName)?.target ?? CAM_TARGET;
      return framing([viewW,viewH],target,[panX,panY]);
    },
    get frozen() { return frozenAt; },
    get zoom() { return zoom; },
    get frame() { return frameName; },
    get view() { return [viewW, viewH]; },
    getRTs: () => ({ colorRT, normalRT, idRT, shadowRT }),
  };
}
