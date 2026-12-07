// 多产物导出：把场景烘成带顶点色的 GLB（引擎/NPR 管线可再加工）
import * as THREE from 'three';
import { ART } from './config.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

function bakeVertexColors(geo, postMat) {
  const info = geo.getAttribute('aInfo');
  if (!info) return false;
  const lut = postMat.uniforms.tLut.value, n = info.count, data = lut.image.data, col = new Float32Array(n * 3);
  const width = postMat.uniforms.uLutN.value, row = ART.exportRamp ?? 1;
  if (!Number.isInteger(row) || row < 0 || row >= lut.image.height) throw new RangeError('exportRamp 超出 LUT 色阶范围');
  for (let i = 0; i < n; i++) {
    const o = (row * width + Math.floor(info.getY(i)) % width) * 4;
    col.set([data[o] / 255, data[o + 1] / 255, data[o + 2] / 255], i * 3);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.deleteAttribute('aInfo');
  geo.deleteAttribute('uv');
  return true;
}

export async function exportGLB(scene, postMat) {
  const root = new THREE.Group();
  root.name = 'scene';
  const converted = new Map();
  function gltfMaterial(m) {
    if (!m.isMeshToonMaterial) return m;
    if (!converted.has(m)) converted.set(m, new THREE.MeshStandardMaterial({
      name: m.name, color: m.color, map: m.map, emissive: m.emissive, emissiveMap: m.emissiveMap,
      emissiveIntensity: m.emissiveIntensity, transparent: m.transparent, opacity: m.opacity,
      side: m.side, alphaMap: m.alphaMap, alphaTest: m.alphaTest, vertexColors: m.vertexColors, roughness: 1,
    }));
    return converted.get(m);
  }
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh || !o.userData.mats) return;
    let geo = o.geometry, material = o.userData.mats.toon;
    if (material.isShaderMaterial && geo.hasAttribute('aInfo')) {
      geo = geo.clone();
      material = ART.exportMaterial ? new THREE.MeshStandardMaterial(ART.exportMaterial) : new THREE.MeshBasicMaterial();
      material.vertexColors = bakeVertexColors(geo, postMat);
    } else material = Array.isArray(material) ? material.map(gltfMaterial) : gltfMaterial(material);
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = o.name || `mesh_${o.id}`;
    mesh.applyMatrix4(o.matrixWorld);
    root.add(mesh);
  });
  const buf = await new GLTFExporter().parseAsync(root, { binary: true });
  const bytes = new Uint8Array(buf), chunks = [];
  for (let i = 0; i < bytes.length; i += 0x8000) chunks.push(String.fromCharCode(...bytes.subarray(i, i + 0x8000)));
  return btoa(chunks.join(''));
}
