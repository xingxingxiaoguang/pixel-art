import * as THREE from 'three';
import { modelAdapter } from './models.js';
import { G } from '../config.js';
import { GroundPainter } from './ground.js';
import { shared, makeToonMat, makeNormalMat, makeIdMat } from './shaders.js';

// 将材质索引地面和几何体接到三趟可见面渲染上。题材、灯位和动画由调用方提供。
export function createWorld(paintGround, surface) {
  const scene = new THREE.Scene();
  const addModel = modelAdapter(scene);
  const normal = makeNormalMat(), id = makeIdMat(false), baseToon = makeToonMat(false, surface);
  function addMesh(kit, cast = true, uniforms = {}) {
    const toon = baseToon.clone();
    toon.uniforms = { ...baseToon.uniforms, ...uniforms };
    const mesh = new THREE.Mesh(kit.toGeometry(), toon);
    mesh.userData.mats = { toon, normal, id };
    mesh.castShadow = cast;
    if (cast) mesh.layers.enable(1);
    scene.add(mesh);
    return mesh;
  }

  if (!paintGround) return { scene, addMesh, addModel };
  const gp = new GroundPainter();
  paintGround(gp);
  shared.tGround.value = gp.texture();
  shared.uGround.value.set(gp.x0, gp.z0, gp.n);
  const span = gp.n * G;
  const geometry = new THREE.PlaneGeometry(span, span).rotateX(-Math.PI / 2);
  geometry.translate(gp.x0 * G + span / 2, 0, gp.z0 * G + span / 2);
  const info = new Float32Array(geometry.getAttribute('position').count * 4);
  for (let i = 3; i < info.length; i += 4) info[i] = 1;
  geometry.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
  const ground = new THREE.Mesh(geometry, makeToonMat(true, surface));
  ground.userData.mats = { toon: ground.material, normal, id: makeIdMat(true) };
  scene.add(ground);
  return { scene, ground, gp, addMesh, addModel };
}
