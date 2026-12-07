// 场景编排：地面 + 建筑 + 摆件 + 动效 → 网格与逐帧更新器
import * as THREE from 'three';
import { G, V, FOG, VIEW_DIR, CAM_TARGET } from './config.js';
import { M, SKY } from './palette.js';
import { Kit } from './kit.js';
import { GroundPainter } from './ground.js';
import { shared, makeToonMat, makeNormalMat, makeIdMat } from './shaders.js';
import { paintGround } from './terrain.js';
import { buildBuildings } from './buildings.js';
import { buildProps } from './props.js';
import { smokeFrames, steamFrames, fireFrames, birdFrames } from './fx.js';

const VIEW = VIEW_DIR;
const CAM_D = 1000;

export function buildWorld() {
  const scene = new THREE.Scene();

  // ── 地面：一张 512×512 的材质索引图 ──
  const gp = new GroundPainter();
  paintGround(gp);
  shared.tGround.value = gp.texture();
  shared.uGround.value.set(gp.x0, gp.z0, gp.n);

  const mats = { toon: makeToonMat(false), normal: makeNormalMat(false), id: makeIdMat(false) };
  const gmats = { toon: makeToonMat(true), normal: makeNormalMat(true), id: makeIdMat(true) };

  const addMesh = (kit, cast, mm = mats, haze = 0) => {
    const m = new THREE.Mesh(kit.toGeometry(), null);
    if (cast) m.layers.enable(1);
    const toon = mm.toon.clone();
    toon.uniforms = Object.assign({}, mm.toon.uniforms, { uHaze: { value: haze } });
    m.userData.mats = { toon, normal: mm.normal, id: mm.id };
    m.material = toon;
    scene.add(m);
    return m;
  };

  const x0 = gp.x0 * G, x1 = (gp.x0 + gp.n) * G;
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute([x0, 0, x0, x1, 0, x1, x1, 0, x0, x0, 0, x0, x0, 0, x1, x1, 0, x1], 3));
  gg.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  gg.setAttribute('aInfo', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1], 4));
  const ground = new THREE.Mesh(gg, null);
  ground.userData.mats = gmats;
  ground.material = gmats.toon;
  scene.add(ground);

  // ── 实体（投影）与贴花 / 光晕（不投影）──
  const k = new Kit(), deco = new Kit();
  const B = buildBuildings(k, deco);
  const P = buildProps(k, deco);

  // 灯光光晕：面向相机的十字/方点，自发光
  const halo = (x, y, z, m = M.glow) => {
    deco.sprite(x, z, y, ['.x.', 'xxx', '.x.'], { x: m });
    deco.sprite(x, z, y + 1, ['..x..', '.xxx.', 'xxxxx', '.xxx.', '..x..'], { x: [m, 0.35] });
  };
  for (const [x, y, z] of B.glows) halo(x, y, z);
  for (const [x, y, z] of P.glows) halo(x, y, z, M.forge);

  // 空气透视：按物体平均深度分桶，每个桶一个雾量整块淡出
  const T = (CAM_TARGET[0] * G) * VIEW[0] + (CAM_TARGET[1] * G) * VIEW[2];
  const hazeOf = (x, y, z) => {
    const d = CAM_D + T - (x * VIEW[0] + y * VIEW[1] + z * VIEW[2]);
    const f = Math.min(1, Math.max(0, (d - FOG.near) / (FOG.far - FOG.near)));
    return Math.min(0.72, Math.round((0.02 + f * f * 0.7) / 0.08) * 0.08);
  };
  const buckets = k.splitByDepth((x, y, z) => Math.round(hazeOf(x, y, z) / 0.08), 12);
  for (const [b, kit] of [...buckets].sort((a, c) => a[0] - c[0])) addMesh(kit, true, mats, b * 0.08);
  if (deco.pos.length) addMesh(deco, false);

  // ── 动态元素 ──
  const updaters = [];
  const anim = (kits, fps = 8) => {
    const ms = kits.map(kk => addMesh(kk, false));
    ms.forEach(m => (m.visible = false));
    updaters.push(t => {
      const i = Math.floor(t * fps + 1e-4) % ms.length;
      for (let j = 0; j < ms.length; j++) ms[j].visible = j === i;
    });
  };

  // 烟囱的黑烟、冷却塔的白汽、油桶的火
  for (const s of B.smoke) anim(smokeFrames(s[0], s[1], s[2], 10, M.smoke, M.smokeDark, s[3] ?? 1.4));
  for (const s of B.steam) anim(steamFrames(s[0], s[1], s[2], 9, 1.25));
  if (P.fire) anim(fireFrames(P.fire[0], P.fire[1], 4.6));

  // 乌鸦：一群从左上往右上飞
  const birds = birdFrames(-40, 46, 60, 4, 5).map(kk => addMesh(kk, false));
  birds.forEach(m => (m.visible = false));
  updaters.push(t => {
    const u = (t * 1.0) % 460, s = u - 210;
    const wx = (-30 + s * 0.5) * G, wz = (70 - s * 0.5) * G;
    const i = Math.floor(t * 4) % 2;
    for (let j = 0; j < birds.length; j++) { birds[j].visible = j === i; birds[j].position.set(wx, 0, wz); }
  });

  return {
    scene, updaters, ground, skyColor: new THREE.Color(SKY),
    bounds: [-200, 0, -200, 220, 100, 220],
  };
}
