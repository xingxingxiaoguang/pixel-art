// 接入带 UV 的刚性模型。材质实例与几何可以在多个摆放实例之间共享。
import * as THREE from 'three';

export function modelAdapter(scene) {
  const colors = new Map();
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  function colorPass(source) {
    if (!colors.has(source)) {
      const copy = source.clone();
      const key = source.customProgramCacheKey();
      copy.customProgramCacheKey = () => key + '/pixel-srgb';
      copy.onBeforeCompile = (shader, renderer) => {
        source.onBeforeCompile.call(copy, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', 'gl_FragColor = sRGBTransferOETF(gl_FragColor);');
      };
      colors.set(source, copy);
    }
    return colors.get(source);
  }
  return function addModel(root, { id = 0, ramp = 0, flags = 0 } = {}) {
    if (![id, ramp, flags].every((v, i) => Number.isInteger(v) && v >= 0 && v <= (i ? 255 : 65535))) throw new RangeError('模型的 ID、材质或标志超出编码范围');
    const aux = new Map();
    function auxiliary(source, normal) {
      if (source.transparent && !source.depthWrite) return hidden;
      const key = source.uuid + normal;
      if (!aux.has(key)) {
        // 沿用原材质的 alpha test、面朝向和顶点变形，让三个通道取到相同的可见面。
        const mat = source.clone();
        mat.blending = THREE.NoBlending;
        mat.customProgramCacheKey = () => source.customProgramCacheKey() + (normal ? '/pixel-normal' : '/pixel-id');
        mat.onBeforeCompile = (shader, renderer) => {
          source.onBeforeCompile.call(mat, shader, renderer);
          shader.uniforms.pixelId = { value: new THREE.Vector4(id & 255, ramp, id >> 8, flags).divideScalar(255) };
          shader.vertexShader = 'varying vec3 pixelNormal;\n' + shader.vertexShader.replace('#include <project_vertex>',
            '#include <project_vertex>\npixelNormal = inverseTransformDirection(normalize(normalMatrix * normal), viewMatrix);');
          const output = normal ? 'vec4(normalize(pixelNormal) * (gl_FrontFacing ? 0.5 : -0.5) + 0.5, 1.0)' : 'pixelId';
          shader.fragmentShader = 'varying vec3 pixelNormal; uniform vec4 pixelId;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor = ' + output + '; return;');
        };
        aux.set(key, mat);
      }
      return aux.get(key);
    }
    root.traverse(o => {
      if (!o.isMesh && !o.isPoints) return;
      if (o.isMesh && o.castShadow) o.layers.enable(1);
      const original = o.material;
      const map = fn => Array.isArray(original) ? original.map(fn) : fn(original);
      o.userData.mats = { toon: map(colorPass), normal: map(m => o.isPoints ? hidden : auxiliary(m, true)), id: map(m => o.isPoints ? hidden : auxiliary(m, false)) };
      o.material = o.userData.mats.toon;
    });
    scene.add(root);
    return root;
  };
}
