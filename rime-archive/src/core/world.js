import * as THREE from 'three';
import { modelAdapter } from './models.js';
import { G, V } from '../config.js';
import { GroundPainter } from './ground.js';
import { createPalette } from './palette.js';
import { surfaceUniforms, makeToonMat, makeIdMat, makeShadowMat } from './shaders.js';

// 应用入口为旧的 createWorld(paintGround, surface) 提供工程色板。
// 新作品显式传入 palette。每个 world 独占自己的灯向、地面和阴影 uniform。
const uniformsByScene = new WeakMap();
// 老作品有时重新组装 {scene, updaters, ...}。通过场景本身仍能取得同一套 uniform。
export const getSceneUniforms = scene => uniformsByScene.get(scene);
let projectPalette;
export function setProjectPalette(palette) {
  projectPalette = palette;
}
export function createWorld(options = {}, legacySurface) {
  if (typeof options === 'function' || options === null || legacySurface !== undefined) {
    options = { paintGround: typeof options === 'function' ? options : null, surface: legacySurface };
  }
  const {
    paintGround,
    groundArea = {},
    surface = {},
    palette = projectPalette ?? createPalette({}),
    coverageSpace = 'object',
  } = options;
  const shared = surfaceUniforms(palette, coverageSpace);
  const scene = new THREE.Scene();
  uniformsByScene.set(scene, shared);
  const addModel = modelAdapter(scene, shared.uLightDir);
  const normalTone = makeToonMat(false, surface, shared, true),
    id = makeIdMat(false, shared),
    baseToon = makeToonMat(false, surface, shared);
  const shadow = makeShadowMat(shared);
  function addMesh(kit, cast = true, uniforms = {}) {
    const toon = baseToon.clone();
    toon.uniforms = { ...baseToon.uniforms, ...uniforms };
    const normal = normalTone.clone();
    normal.uniforms = toon.uniforms;
    const mesh = new THREE.Mesh(kit.toGeometry(), toon);
    mesh.userData.mats = { toon, normal, id, shadow };
    if (globalThis.__pixelTrace) mesh.userData.trace = globalThis.__pixelTrace();
    mesh.customDepthMaterial = shadow;
    mesh.castShadow = cast;
    if (cast) mesh.layers.enable(1);
    scene.add(mesh);
    return mesh;
  }

  if (!paintGround) return { scene, palette, addMesh, addModel, uniforms: shared };
  const gp = new GroundPainter();
  paintGround(gp);
  shared.tGround.value = gp.texture();
  shared.uGround.value.set(gp.x0, gp.z0, gp.n);
  // 索引图可以覆盖整张地面，也可以裁出一块架高的铺面。采样仍使用世界 x/z。
  const { width = gp.n, depth = gp.n, y = 0 } = groundArea;
  if (![width, depth].every(n => Number.isFinite(n) && n > 0 && n <= gp.n) || !Number.isFinite(y))
    throw new RangeError('地面铺面的尺寸须在索引图内，高度须为有限值');
  const geometry = new THREE.PlaneGeometry(width * G, depth * G).rotateX(-Math.PI / 2);
  geometry.translate((gp.x0 + width / 2) * G, y * V, (gp.z0 + depth / 2) * G);
  const info = new Float32Array(geometry.getAttribute('position').count * 4);
  for (let i = 3; i < info.length; i += 4) info[i] = 1;
  geometry.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
  const ground = new THREE.Mesh(geometry, makeToonMat(true, surface, shared));
  ground.userData.mats = { toon: ground.material, normal: makeToonMat(true, surface, shared, true), id: makeIdMat(true, shared), shadow };
  ground.name = '索引地面';
  if (globalThis.__pixelTrace) ground.userData.trace = globalThis.__pixelTrace();
  scene.add(ground);
  return { scene, palette, ground, gp, addMesh, addModel, uniforms: shared };
}
