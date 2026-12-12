// 笔触在一张纹理内占几格、纹理在物体上铺多宽，由作者分别决定。
import * as THREE from 'three';

export function colorTile(width, height, paint, { mipmaps = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const brush = canvas.getContext('2d');
  brush.imageSmoothingEnabled = false;
  paint(brush);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = mipmaps ? THREE.NearestMipmapNearestFilter : THREE.NearestFilter;
  texture.generateMipmaps = mipmaps;
  return texture;
}

// BoxGeometry 的各面有独立顶点。按每一面的真实宽高展开，改变梁长时木纹密度保持一致。
export function tiledBox(width, height, depth, period) {
  if (!(Number.isFinite(period) && period > 0)) throw new RangeError('UV repeat distance must be positive');
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const { uv, normal } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const across = Math.abs(normal.getX(i)) > 0.5 ? depth : width;
    const down = Math.abs(normal.getY(i)) > 0.5 ? depth : height;
    uv.setXY(i, (uv.getX(i) * across) / period, (uv.getY(i) * down) / period);
  }
  return geometry;
}

// 两个地块各有局部原点，投到同一个坐标系才会在接缝取到同一纹素。
// 此函数改写 UV；若多个实例共用几何且各自需要独立 UV，应先 clone。
export function planarUV(geometry, period, matrixWorld) {
  if (!(Number.isFinite(period) && period > 0)) throw new RangeError('UV repeat distance must be positive');
  const positions = geometry.getAttribute('position');
  const uv = new THREE.Float32BufferAttribute(new Float32Array(positions.count * 2), 2);
  const p = new THREE.Vector3();
  for (let i = 0; i < positions.count; i++) {
    p.fromBufferAttribute(positions, i);
    if (matrixWorld) p.applyMatrix4(matrixWorld);
    uv.setXY(i, p.x / period, p.z / period);
  }
  geometry.setAttribute('uv', uv);
  return geometry;
}
