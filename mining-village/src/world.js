// 场景编排：地面 + 地形 + 建筑 + 摆件 + 动效 → 网格与逐帧更新器
import * as THREE from 'three';
import { G, V, FOG, VIEW_DIR, CAM_TARGET } from './config.js';
import { M, SKY } from './palette.js';
import { Kit } from './kit.js';
import { GroundPainter } from './ground.js';
import { shared, makeToonMat, makeNormalMat, makeIdMat } from './shaders.js';
import { paintGround, buildTerrain } from './terrain.js';
import { buildBuildings } from './buildings.js';
import { buildProps } from './props.js';
import { smokeFrames, flagFrames, birdFrames, CART_PATHS, makeCart } from './fx.js';
import { L } from './layout.js';

const VIEW = VIEW_DIR;
const CAM_D = 1000;

export function buildWorld() {
  const scene = new THREE.Scene();

  // ── 地面：一张 576×576 的材质索引图（每个地面像素恰好是屏幕上的 2 个像素）──
  const gp = new GroundPainter();
  paintGround(gp);
  shared.tGround.value = gp.texture();
  shared.uGround.value.set(gp.x0, gp.z0, gp.n);

  const mats = { toon: makeToonMat(false), normal: makeNormalMat(false), id: makeIdMat(false) };
  const gmats = { toon: makeToonMat(true), normal: makeNormalMat(true), id: makeIdMat(true) };

  // 每个网格一份 toon 材质（只把 uHaze 独立出来，其余 uniform 仍与共享对象同一个引用，
  // 否则阴影矩阵等更新不会生效）；normal / id 共用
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
  buildTerrain(k);
  const A = buildBuildings(k);
  buildProps(k, deco);
  // 锻铁房门口的炉火光
  for (const [gx, gz] of A.glows) deco.f(4 | 2).d(0.35).glow(gx, gz + 1, 5, 0, M.forge, M.glow, 0.3, 12, 0.1);

  // 空气透视：按「物体平均深度」算一个雾量，把实体拆成若干网格，每个网格整体淡出
  const T = (CAM_TARGET[0] * G) * VIEW[0] + (CAM_TARGET[1] * G) * VIEW[2];   // 视线目标点的 P·VIEW
  const hazeOf = (x, y, z) => {
    const d = CAM_D + T - (x * VIEW[0] + y * VIEW[1] + z * VIEW[2]);   // 线性视深（与后处理里的 z0 同量纲）
    const f = Math.min(1, Math.max(0, (d - FOG.near) / (FOG.far - FOG.near)));
    return Math.min(0.72, Math.round((0.02 + f * f * 0.7) / 0.08) * 0.08);
  };
  const buckets = k.splitByDepth((x, y, z) => Math.round(hazeOf(x, y, z) / 0.08), 12);
  for (const [b, kit] of [...buckets].sort((a, c) => a[0] - c[0])) addMesh(kit, true, mats, b * 0.08);
  if (deco.pos.length) addMesh(deco, false);

  // ── 动态元素 ──
  const updaters = [];
  // 多帧动画（显隐切换）
  const anim = (kits, fps = 8) => {
    const ms = kits.map(kk => addMesh(kk, false));
    ms.forEach(m => (m.visible = false));
    updaters.push(t => {
      const i = Math.floor(t * fps + 1e-4) % ms.length;
      for (let j = 0; j < ms.length; j++) ms[j].visible = j === i;
    });
  };
  // 烟：按来源大小分档
  const big = A.smoke[0];   // 选矿楼烟囱
  anim(smokeFrames(big[0], big[1], big[2], 7, M.smoke, M.smokeDark, 2.0));
  for (const s of A.smoke.slice(1)) anim(smokeFrames(s[0], s[1], s[2], 4, M.smoke, M.smokeDark, 1.0));
  // 井架上的旗
  anim(flagFrames(A.flag[0], A.flag[1], A.flag[2], 9, 4, M.red, M.rustB));
  // 飞鸟：一群从左上往右上飞（屏幕方向 = 世界 +x −z）
  const birds = birdFrames(-20, 38, 50, 5, 5).map(kk => addMesh(kk, false));
  birds.forEach(m => (m.visible = false));
  updaters.push(t => {
    const u = (t * 1.0) % 420, s = u - 190;     // 屏幕像素
    const wx = (-10 + s * 0.5) * G, wz = (40 - s * 0.5) * G;
    const i = Math.floor(t * 4) % 2;
    for (let j = 0; j < birds.length; j++) { birds[j].visible = j === i; birds[j].position.set(wx, 0, wz); }
  });
  // 运行的矿车（网格在 buildWorld 内建好，main.js 启动时统一收集 userData.mats）
  const carts = CART_PATHS.map((p, i) => makeCart(kk => addMesh(kk, true), p, 60 + i, i * 0.33, 20));
  updaters.push(t => { for (const c of carts) c.step(t); });

  return { scene, updaters, bounds: [-170, 0, -170, 410, 80, 410], ground, skyColor: new THREE.Color(SKY) };
}
