import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// 内嵌 glTF 文本或 GLB 字节可随页面离线交付。外部资源需要传入基地址，
// 调用方等待全部纹理加载完成后再向离屏管线注册模型。
export async function loadRigidModel(data, resourcePath = '') {
  const buffer = ArrayBuffer.isView(data)
    ? data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
    : data;
  const asset = await new GLTFLoader().parseAsync(buffer, resourcePath);
  return asset.scene;
}
