// 固定 2:1 视角的直立像素图层。与 Kit 共用深度、裁切与相机平移。
// point 是安装点的 Kit 坐标，anchor 是图像左上边缘到安装点的原生像素偏移。
import * as THREE from 'three';
import { G, V } from '../config.js';
import { groundPoint } from './framing.js';

export async function pixelPlane(url, point, {anchor = [0, 0], size, alphaTest = 0.5, name = ''} = {}) {
  const texture = await new THREE.TextureLoader().loadAsync(url);
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.NoColorSpace;
  const [w,h] = size ?? [texture.image.width, texture.image.height];
  const [x,y,z] = point, [ax,ay] = anchor;
  const vertices = [[0,0],[w,0],[w,h],[0,h]].flatMap(([u,v]) => {
    const [dx,dy,dz] = groundPoint(u-ax,0,ay-v);
    return [(x+dx)*G,(y+dy)*V,(z+dz)*G];
  });
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geom.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));
  geom.setIndex([0,2,1,0,3,2]);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom,new THREE.MeshBasicMaterial({
    map:texture, side:THREE.DoubleSide, toneMapped:false, alphaTest
  }));
  mesh.name=name;
  return mesh;
}
