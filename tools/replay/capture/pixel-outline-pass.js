import { Color, Matrix4, Vector2 } from "three";
import { RenderPixelatedPass } from "three/addons/postprocessing/RenderPixelatedPass.js";

const fragmentShader = /* glsl */ `
  #include <packing>

  uniform sampler2D tDiffuse;
  uniform sampler2D tDepth;
  uniform sampler2D tNormal;
  uniform vec4 resolution;
  uniform vec2 viewPixelSize;
  uniform vec3 outlineColor;
  uniform float cameraNear;
  uniform float cameraFar;
  uniform float orthographicCamera;
  uniform float normalEdgeStrength;
  uniform float depthEdgeStrength;
  uniform float groundContactHeight;
  uniform mat4 inverseViewProjection;
  varying vec2 vUv;

  float viewDepth(vec2 uv) {
    float depth = texture2D(tDepth, uv).r;
    if (orthographicCamera > 0.5) {
      return -orthographicDepthToViewZ(depth, cameraNear, cameraFar);
    }
    return -perspectiveDepthToViewZ(depth, cameraNear, cameraFar);
  }

  vec3 viewNormal(vec2 uv) {
    return normalize(texture2D(tNormal, uv).rgb * 2.0 - 1.0);
  }

  vec2 adjacentUv(vec2 offset) {
    return clamp(vUv + offset * resolution.zw, resolution.zw * 0.5, vec2(1.0) - resolution.zw * 0.5);
  }

  bool touchesBackground() {
    return texture2D(tDepth, adjacentUv(vec2(1.0, 0.0))).r >= 0.99999
      || texture2D(tDepth, adjacentUv(vec2(-1.0, 0.0))).r >= 0.99999
      || texture2D(tDepth, adjacentUv(vec2(0.0, 1.0))).r >= 0.99999
      || texture2D(tDepth, adjacentUv(vec2(0.0, -1.0))).r >= 0.99999;
  }

  vec2 edgeAt(vec2 offset, float depth, vec3 normal, vec2 pixelSize) {
    vec2 uv = adjacentUv(offset);
    float difference = viewDepth(uv) - depth;

    // Remove the center surface's depth slope so flat floors stay unmarked
    // as the camera rotates, zooms, or changes its pixel resolution.
    float surfaceSlope = dot(normal.xy, offset * pixelSize) / max(normal.z, 0.15);
    float discontinuity = difference - surfaceSlope;
    float threshold = max(max(pixelSize.x, pixelSize.y) * 1.6, 0.025);
    float silhouette = step(threshold, discontinuity) * step(0.0, difference);

    vec3 adjacentNormal = viewNormal(uv);
    float crease = smoothstep(0.18, 0.45, 1.0 - dot(normal, adjacentNormal));
    float connectedSurface = 1.0 - step(threshold * 1.5, abs(discontinuity));
    // Select one side of a crease to keep interior lines one pixel wide.
    float selectedSide = step(0.05, dot(normal - adjacentNormal, vec3(0.3, 0.6, 0.8)));
    return vec2(silhouette, crease * connectedSurface * selectedSide);
  }

  void main() {
    vec4 texel = texture2D(tDiffuse, vUv);
    if (depthEdgeStrength <= 0.0 && normalEdgeStrength <= 0.0) {
      gl_FragColor = texel;
      return;
    }

    // Clear background pixels cannot produce a geometry outline.
    float rawDepth = texture2D(tDepth, vUv).r;
    if (rawDepth >= 0.99999) {
      gl_FragColor = texel;
      return;
    }

    // An isolated asset has no ground mesh. Its origin defines the support plane.
    if (groundContactHeight > 0.0) {
      vec4 point = inverseViewProjection * vec4(vUv * 2.0 - 1.0, rawDepth * 2.0 - 1.0, 1.0);
      if (abs(point.y / point.w) < groundContactHeight && touchesBackground()) {
        gl_FragColor = texel;
        return;
      }
    }

    float depth = viewDepth(vUv);
    vec3 normal = viewNormal(vUv);
    vec2 pixelSize = viewPixelSize * mix(depth, 1.0, orthographicCamera);
    vec2 edges = vec2(0.0);
    edges = max(edges, edgeAt(vec2(1.0, 0.0), depth, normal, pixelSize));
    edges = max(edges, edgeAt(vec2(-1.0, 0.0), depth, normal, pixelSize));
    edges = max(edges, edgeAt(vec2(0.0, 1.0), depth, normal, pixelSize));
    edges = max(edges, edgeAt(vec2(0.0, -1.0), depth, normal, pixelSize));

    float strength = max(edges.x * depthEdgeStrength, edges.y * normalEdgeStrength);
    vec3 ink = min(outlineColor, texel.rgb * 0.35);
    gl_FragColor = vec4(mix(texel.rgb, ink, strength), texel.a);
  }
`;

export class PixelOutlinePass extends RenderPixelatedPass {
  constructor(pixelSize, scene, camera) {
    super(pixelSize, scene, camera);
    Object.assign(this.pixelatedMaterial.uniforms, {
      outlineColor: { value: new Color("#29392e") },
      viewPixelSize: { value: new Vector2() },
      cameraNear: { value: camera.near },
      cameraFar: { value: camera.far },
      orthographicCamera: { value: camera.isOrthographicCamera ? 1 : 0 },
      groundContactHeight: { value: 0 },
      inverseViewProjection: { value: new Matrix4() },
    });
    this.pixelatedMaterial.fragmentShader = fragmentShader;
    this.pixelatedMaterial.needsUpdate = true;
    this.setOutlines(true);
  }

  setOutlines(enabled, groundContactHeight = 0) {
    this.depthEdgeStrength = enabled ? 0.9 : 0;
    this.normalEdgeStrength = enabled ? 0.5 : 0;
    this.pixelatedMaterial.uniforms.groundContactHeight.value = enabled ? groundContactHeight : 0;
  }

  render(renderer, writeBuffer) {
    const uniforms = this.pixelatedMaterial.uniforms;
    const projection = this.camera.projectionMatrixInverse.elements;
    if (uniforms.groundContactHeight.value > 0) {
      uniforms.inverseViewProjection.value.multiplyMatrices(this.camera.matrixWorld, this.camera.projectionMatrixInverse);
    }
    uniforms.cameraNear.value = this.camera.near;
    uniforms.cameraFar.value = this.camera.far;
    uniforms.orthographicCamera.value = this.camera.isOrthographicCamera
      ? 1
      : 0;
    uniforms.viewPixelSize.value.set(
      (2 * projection[0]) / this._renderResolution.x,
      (2 * projection[5]) / this._renderResolution.y,
    );
    uniforms.normalEdgeStrength.value = this.normalEdgeStrength;
    uniforms.depthEdgeStrength.value = this.depthEdgeStrength;

    renderer.setRenderTarget(this._beautyRenderTarget);
    renderer.render(this.scene, this.camera);

    if (this.depthEdgeStrength > 0 || this.normalEdgeStrength > 0) {
      const hiddenObjects = [];
      this.scene.traverseVisible((object) => {
        const decorative = object.isPoints || object.isLine || object.isSprite;
        const transparent =
          object.isMesh &&
          !Array.isArray(object.material) &&
          (object.material.transparent || !object.material.depthWrite);
        if (decorative || transparent) hiddenObjects.push(object);
      });
      const previousOverride = this.scene.overrideMaterial;
      try {
        // Faded foreground buildings must not contribute opaque normal edges.
        hiddenObjects.forEach((object) => {
          object.visible = false;
        });
        this.scene.overrideMaterial = this._normalMaterial;
        renderer.setRenderTarget(this._normalRenderTarget);
        renderer.render(this.scene, this.camera);
      } finally {
        this.scene.overrideMaterial = previousOverride;
        hiddenObjects.forEach((object) => {
          object.visible = true;
        });
      }
    }

    uniforms.tDiffuse.value = this._beautyRenderTarget.texture;
    uniforms.tDepth.value = this._beautyRenderTarget.depthTexture;
    uniforms.tNormal.value = this._normalRenderTarget.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    if (this.clear) renderer.clear();
    this._fsQuad.render(renderer);
  }
}
