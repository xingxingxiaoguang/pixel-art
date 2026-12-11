import * as THREE from "three";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { PixelOutlinePass } from "./pixel-outline-pass.js";

function throwIfUnsupportedObject(object, id) {
  if (object.isPoints || object.isLine || object.isSprite || object.isLight) {
    throw new Error(`${id}: separate particles, lines, sprites and lights from the capture model`);
  }
}

// The canvas is never attached to the document. GPU render targets are read only
// during baking; the Pixi runtime does not import this module or Three.js.
export class AssetCapture {
  constructor(config, source) {
    this.config = config;
    this.source = source;
    const size = config.captureSize;
    const half = size / config.pixelsPerUnit / 2;
    this.scene = new THREE.Scene();
    const far = Math.max(160, config.cameraDistance + config.depth.max + 1);
    this.camera = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, far);
    this.direction = new THREE.Vector3(...config.cameraDirection).normalize();
    this.camera.position.copy(this.direction).multiplyScalar(config.cameraDistance);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateMatrixWorld(true);
    this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(size, size, false);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.pixelPass = new PixelOutlinePass(1, this.scene, this.camera);
    this.pixelPass.setSize(size, size);
    this.pixelPass.setOutlines(config.outlines);
    this.outputPass = new OutputPass();
    const options = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.outlineTarget = new THREE.WebGLRenderTarget(size, size, { ...options, type: THREE.HalfFloatType });
    this.readTarget = new THREE.WebGLRenderTarget(size, size, options);
    this.normalMaterial = new THREE.MeshNormalMaterial();
    this.depthMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uOriginDepth: { value: config.cameraDistance },
        uDepthMin: { value: config.depth.min },
        uDepthRange: { value: config.depth.max - config.depth.min },
      },
      vertexShader: `
        varying float vDepth;
        void main() {
          vec4 view = modelViewMatrix * vec4(position, 1.0);
          vDepth = -view.z;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: `
        uniform float uOriginDepth;
        uniform float uDepthMin;
        uniform float uDepthRange;
        varying float vDepth;
        void main() {
          float value = (vDepth - uOriginDepth - uDepthMin) / uDepthRange;
          float packed = floor(clamp(value, 0.0, 1.0) * 65535.0 + 0.5);
          gl_FragColor = vec4(floor(packed / 256.0), mod(packed, 256.0), 0.0, 255.0) / 255.0;
        }`,
      toneMapped: false,
    });
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.canvas.height = size;
    this.context = this.canvas.getContext("2d");
    this.pixels = new Uint8Array(size * size * 4);
    this.flipped = new Uint8ClampedArray(this.pixels.length);
    this.objects = new Map();
  }

  png() {
    const size = this.config.captureSize;
    this.renderer.readRenderTargetPixels(this.readTarget, 0, 0, size, size, this.pixels);
    const stride = size * 4;
    for (let row = 0; row < size; row++) {
      this.flipped.set(this.pixels.subarray(row * stride, (row + 1) * stride), (size - 1 - row) * stride);
    }
    this.context.putImageData(new ImageData(this.flipped, size, size), 0, 0);
    return this.canvas.toDataURL("image/png").split(",")[1];
  }

  render(spec, emission = false, contactHeight = 0) {
    const key = spec.asset;
    if (!this.objects.has(key)) {
      const object = this.source.createAsset(key);
      if (!object?.isObject3D || object.parent) throw new Error(`${key}: expected an unattached Three.js object`);
      object.traverseVisible((child) => {
        if (!child.isMesh) throwIfUnsupportedObject(child, key);
        else for (const material of [child.material].flat()) {
          if (!material?.color || material.isShaderMaterial || material.transparent || material.opacity !== 1 ||
              material.alphaTest || material.alphaHash || material.alphaMap || !material.depthWrite ||
              material.side !== THREE.FrontSide || material.displacementMap) {
            throw new Error(`${key}: use an opaque, front-sided material with explicit albedo. Supply a capture model for custom surfaces.`);
          }
        }
      });
      this.objects.set(key, object);
      this.scene.add(object);
    }
    for (const [id, object] of this.objects) object.visible = id === key;
    const object = this.objects.get(key);
    object.rotation.y = THREE.MathUtils.degToRad(spec.rotation);
    this.source.poseAsset?.(object, spec);
    this.scene.updateMatrixWorld(true);
    const albedo = this.renderUnlit(object, false, contactHeight);
    this.scene.overrideMaterial = this.normalMaterial;
    this.renderer.setRenderTarget(this.readTarget);
    this.renderer.render(this.scene, this.camera);
    const normal = this.png();
    this.scene.overrideMaterial = this.depthMaterial;
    this.renderer.render(this.scene, this.camera);
    const depth = this.png();
    this.scene.overrideMaterial = null;
    if (emission) return { color: albedo, normal, depth, emission: this.renderUnlit(object, true) };
    return { albedo, normal, depth };
  }

  caster(id) {
    const custom = this.source.caster?.(id);
    if (custom === null) return { vertices: [], indices: [] };
    const object = custom?.object ?? this.objects.get(id).clone();
    object.rotation.set(0, 0, 0);
    object.updateMatrixWorld(true);

    // Export a position-only shadow mesh. Quantization, vertex welding and
    // pruning tiny triangles retain major surfaces and openings without model materials.
    const vertices = [], indices = [], points = new Map();
    const triangle = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const ab = new THREE.Vector3(), ac = new THREE.Vector3();
    const quantize = 32, minimumAreaSquared = custom?.minimumAreaSquared ?? 0.000016;
    // The cached root can be hidden when capturing a different asset.
    object.visible = true;
    object.traverseVisible((mesh) => {
      if (!mesh.isMesh || !mesh.castShadow) return;
      const { index, attributes: { position } } = mesh.geometry;
      const count = index?.count ?? position.count;
      for (let i = 0; i < count; i += 3) {
        for (let j = 0; j < 3; j++) {
          const v = triangle[j].fromBufferAttribute(position, index ? index.getX(i + j) : i + j).applyMatrix4(mesh.matrixWorld);
          v.multiplyScalar(quantize).round().divideScalar(quantize);
        }
        ab.subVectors(triangle[1], triangle[0]);
        ac.subVectors(triangle[2], triangle[0]);
        if (ab.cross(ac).lengthSq() < minimumAreaSquared) continue;
        for (const v of triangle) {
          const key = `${v.x},${v.y},${v.z}`;
          if (!points.has(key)) {
            points.set(key, vertices.length / 3);
            vertices.push(v.x, v.y, v.z);
          }
          indices.push(points.get(key));
        }
      }

    });
    custom?.dispose?.();
    return { vertices, indices };
  }

  renderUnlit(object, emission = false, contactHeight = 0) {
    const originals = [], converted = new Map();
    const materialFor = (original) => {
      if (!converted.has(original)) converted.set(original, new THREE.MeshBasicMaterial({
        color: emission ? (original.emissive?.clone().multiplyScalar(original.emissiveIntensity ?? 1) ?? new THREE.Color(0)) : (original.color ?? new THREE.Color(0xffffff)),
        map: emission ? original.emissiveMap : original.map,
        side: original.side, alphaMap: original.alphaMap, alphaTest: original.alphaTest,
        transparent: original.transparent, opacity: original.opacity, depthWrite: original.depthWrite,
        vertexColors: !emission && (original.vertexColors ?? false),
        toneMapped: false,
      }));
      return converted.get(original);
    };
    object.traverseVisible((child) => {
      if (!child.isMesh) return;
      originals.push([child, child.material]);
      child.material = Array.isArray(child.material) ? child.material.map(materialFor) : materialFor(child.material);
    });
    try {
      this.pixelPass.setOutlines(!emission && this.config.outlines, contactHeight);
      this.pixelPass.render(this.renderer, this.outlineTarget);
      this.outputPass.render(this.renderer, this.readTarget, this.outlineTarget);
      return this.png();
    } finally {
      for (const [child, material] of originals) child.material = material;
      for (const material of converted.values()) material.dispose();
    }
  }

  describe() {
    const basis = this.camera.matrixWorld.elements;
    return {
      right: [basis[0], basis[1], basis[2]],
      up: [basis[4], basis[5], basis[6]],
      forward: [-basis[8], -basis[9], -basis[10]],
    };
  }

  dispose() {
    this.pixelPass.dispose();
    this.outputPass.dispose();
    this.outlineTarget.dispose();
    this.readTarget.dispose();
    this.normalMaterial.dispose();
    this.depthMaterial.dispose();
    this.renderer.dispose();
  }
}
