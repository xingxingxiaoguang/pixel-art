// 多产物导出：把场景烘成带顶点色的 GLB（引擎/NPR 管线可再加工）
import * as THREE from 'three';
import { ART, G } from './config.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// glTF 的顶点色是线性值；基础颜色贴图是 sRGB 字节。两条路径选取同一行 LUT。
function exportRamp(postMat) {
  const { image } = postMat.uniforms.tLut.value;
  const row = ART.exportRamp ?? 1;
  if (!Number.isInteger(row) || row < 0 || row >= image.height)
    throw new RangeError('exportRamp 超出 LUT 色阶范围');
  const bytes = image.data.subarray(row * image.width * 4, (row + 1) * image.width * 4);
  const linear = new Float32Array(image.width * 3),
    color = new THREE.Color();
  for (let i = 0; i < image.width; i++) {
    color
      .setRGB(bytes[4 * i] / 255, bytes[4 * i + 1] / 255, bytes[4 * i + 2] / 255, THREE.SRGBColorSpace)
      .toArray(linear, i * 3);
  }
  return { bytes, linear };
}

function bakeVertexColors(geo, ramp) {
  const info = geo.getAttribute('aInfo'),
    colors = new Float32Array(info.count * 3);
  for (let i = 0; i < info.count; i++) {
    const offset = 3 * Math.round(info.getY(i));
    colors.set(ramp.linear.subarray(offset, offset + 3), i * 3);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.deleteAttribute('uv');
}

function bakeGround(geo, source, matrixWorld, ramp) {
  const { data, width, height } = source.uniforms.tGround.value.image;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d'),
    image = ctx.createImageData(width, height);
  for (let i = 0; i < data.length; i += 4) {
    const offset = data[i] * 4;
    image.data.set(ramp.bytes.subarray(offset, offset + 4), i);
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.name = 'indexed-ground';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  // PNG 的首行对应 z0。UV 与颜色 pass 一样用世界 x/z，省去交换或翻转图块。
  const grid = source.uniforms.uGround.value,
    p = new THREE.Vector3();
  const pos = geo.getAttribute('position'),
    uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(matrixWorld);
    uv.setXY(i, (p.x / G - grid.x) / grid.z, (p.z / G - grid.y) / grid.z);
  }
  return texture;
}

export async function exportGLB(scene, postMat) {
  const root = new THREE.Group();
  root.name = 'scene';
  const converted = new Map();
  const ramp = exportRamp(postMat);
  function gltfMaterial(m) {
    if (!m.isMeshToonMaterial) return m;
    if (!converted.has(m))
      converted.set(
        m,
        new THREE.MeshStandardMaterial({
          name: m.name,
          color: m.color,
          map: m.map,
          emissive: m.emissive,
          emissiveMap: m.emissiveMap,
          emissiveIntensity: m.emissiveIntensity,
          transparent: m.transparent,
          opacity: m.opacity,
          side: m.side,
          alphaMap: m.alphaMap,
          alphaTest: m.alphaTest,
          vertexColors: m.vertexColors,
          roughness: 1,
        })
      );
    return converted.get(m);
  }
  scene.updateMatrixWorld(true);
  scene.traverseVisible((o) => {
    if (!o.isMesh || !o.userData.mats) return;
    let geo = o.geometry,
      material = o.userData.mats.toon;
    if (material.isShaderMaterial && geo.hasAttribute('aInfo')) {
      geo = geo.clone();
      const source = material;
      material = ART.exportMaterial
        ? new THREE.MeshStandardMaterial(ART.exportMaterial)
        : new THREE.MeshBasicMaterial();
      if (source.defines?.GROUND_MAP) material.map = bakeGround(geo, source, o.matrixWorld, ramp);
      else {
        bakeVertexColors(geo, ramp);
        material.vertexColors = true;
      }
      geo.deleteAttribute('aInfo');
    } else material = Array.isArray(material) ? material.map(gltfMaterial) : gltfMaterial(material);
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = o.name || `mesh_${o.id}`;
    mesh.applyMatrix4(o.matrixWorld);
    root.add(mesh);
  });
  const buf = await new GLTFExporter().parseAsync(root, { binary: true });
  const bytes = new Uint8Array(buf),
    chunks = [];
  for (let i = 0; i < bytes.length; i += 0x8000)
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 0x8000)));
  return btoa(chunks.join(''));
}
