// 废土村的材质画法：反弹光、冷投影、立面压暗、锈痕和分桶尘色。
import * as THREE from 'three';
import { ART } from '../config.js';

export const surface = {
  uniforms: { uHaze: { value: 0 }, uHazeCol: { value: new THREE.Color(ART.atmosphere.hazeColors[0]) } },
  uniformsGLSL: 'uniform float uHaze; uniform vec3 uHazeCol;',
  functions: `// 竖向流痕（锈水/灰浆）：低频、成条，不是逐像素噪点
float ghash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(ghash(i), ghash(i + vec2(1.0, 0.0)), u.x), mix(ghash(i + vec2(0.0, 1.0)), ghash(i + vec2(1.0, 1.0)), u.x), u.y);
}`,
  shade: `vec3 n = normalize(vN); float ndl = dot(n, uLightDir);
    // 背光面不再查阴影图，否则掠射的背光面会出现自阴影
    float lit = ndl > 0.02 ? shadowAt(vWorld + n * (0.35 * ndl)) : 1.0;
    float bounce = clamp(-n.y, 0.0, 1.0) * 0.17;
    if (ndl + bounce <= 0.02) { col = ramp(idx, 2.0); tone = 1.0; }
    else {
      float litTone = ndl > 0.64 ? 0.0 : 0.5;
      vec3 shadow = mix(ramp(idx, 4.0), ramp(idx, 2.0), 0.68);
      col = mix(shadow, ramp(idx, litTone * 2.0), lit);
      tone = mix(1.0, litTone, lit);
    }`,
  finish: `// 立面比水平面略压暗（廉价 AO），形体更立得住
  if (mod(flags, 8.0) < 4.0) col *= mix(1.0, 0.91, (1.0 - smoothstep(0.04, 0.45, abs(normalize(vN).y))));
#ifndef GROUND_MAP
  {
    float vert = smoothstep(0.35, 0.92, 1.0 - abs(normalize(vN).y));
    float band = gnoise(vec2((vWorld.x + vWorld.z) * 1.35, vWorld.y * 0.33));
    col *= 1.0 - 0.22 * smoothstep(0.48, 0.82, band) * vert * 0.4;
  }
  // 整块淡出：同一物体的颜色一起向尘色靠，边界仍是硬像素边
  col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 1.0 - uHaze * 0.55);
  col = mix(col, uHazeCol, uHaze);
#endif`,
};
