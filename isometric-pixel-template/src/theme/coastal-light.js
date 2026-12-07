import * as THREE from 'three';
import { ART, G, V } from '../config.js';
import { M } from './palette.js';

const pigment = (hex) => new THREE.Color(hex).convertLinearToSRGB();

// 背光面的反弹光、木柱纵向水痕和远树的整组褪色，来自旧模板的表面处理。
// 同一组几何共用一个雾量，剪影边缘不会被逐像素的随机噪声打散。
export function coastalSurface() {
  return {
    uniforms: { uMist: { value: 0 }, uMistColor: { value: pigment(ART.atmosphere.seaMist) } },
    uniformsGLSL: 'uniform float uMist; uniform vec3 uMistColor;',
    shade: `vec3 n = normalize(vN);
      float ndl = dot(n, uLightDir);
      float bounce = max(-n.y, 0.) * .17;
      float lit = ndl > .02 ? shadowAt(vWorld + n * (.35 * ndl)) : 1.;
      tone = ndl + bounce <= .02 ? 1. : (ndl > .64 ? 0. : .5);
      col = mix(ramp(idx, 4.), ramp(idx, tone * 2.), lit);
      tone = mix(1., tone, lit);`,
    finish: `
#ifndef GROUND_MAP
      if ((idx == ${M.timber.toFixed(1)} || idx == ${M.beam.toFixed(1)}) && abs(vN.y) < .4) {
        float runoff = sin(vWorld.x * .78 + vWorld.z * .49 + .22 * sin(vWorld.y * .16));
        col *= 1. - .075 * smoothstep(.55, .9, runoff);
      }
      col = mix(col, uMistColor, uMist);
#endif`,
  };
}

// 场景给出实际灯位；后期用离屏深度重建受光点，也能照到 UV 模型与地面。
export function lampSpill(at) {
  const [x, y, z] = at;
  return {
    uniforms: {
      uLampAt: { value: new THREE.Vector3(x * G, y * V, z * G) },
      uLampTint: { value: pigment(ART.atmosphere.lampTint) },
    },
    uniformsGLSL: 'uniform vec3 uLampAt, uLampTint;',
    functions: `vec3 lightWorkLamp(vec3 col, vec3 p, vec3 normal, float tone) {
      vec3 ray = uLampAt - p;
      float reach = (1. - smoothstep(1., 16., length(ray)));
      float facing = max(0., dot(normal, ray / max(.01, length(ray))));
      return mix(col, uLampTint, .42 * reach * (.22 + .78 * facing) * (.65 + .35 * tone));
    }`,
    call: 'd0 < 1.0 ? lightWorkLamp(col, wp, n0, surfaceTone) : col',
  };
}
