// 场景编排：地面 + 河道/水底 + 建筑 + 摆件 + 倒影 + 动态元素 → 网格与逐帧更新器
import * as THREE from 'three';
import { G, V, WATER_Y, CANAL, FOG, VIEW_DIR, CAM_TARGET } from './config.js';
import { M, SKY } from './palette.js';
import { Kit, F_EMIT, F_WATER, R } from './kit.js';
import { GroundPainter } from './ground.js';
import { shared, makeToonMat, makeNormalMat, makeIdMat } from './shaders.js';
import { paintGround, buildTerrain } from './terrain.js';
import { buildBuildings } from './buildings.js';
import { buildProps } from './props.js';
import { buildFrames, buildMovingBoat, peachCrowns } from './fx.js';

const VIEW = VIEW_DIR;
const FLOOR_Y = -120;       // 水底高度（像素）：够深，倒影不会被截断
const DEEP_SHIFT = 117;     // 视线从水面落到水底，在 x/z 上各滑过的像素数（≈ 2·(yw−yfloor)·0.612 / G）

export function buildWorld() {
  const scene = new THREE.Scene();

  // ── 地面：一张 576×576 的材质索引图（每个地面像素恰好是屏幕上的 2 个像素）──
  const gp = new GroundPainter();
  paintGround(gp);
  shared.tGround.value = gp.texture();
  shared.uGround.value.set(gp.x0, gp.z0, gp.n);

  const mats = { toon: makeToonMat(false), normal: makeNormalMat(false), id: makeIdMat(false) };
  const gmats = { toon: makeToonMat(true), normal: makeNormalMat(true), id: makeIdMat(true) };
  // 倒影材质：reflect() 不翻面，所以要双面
  const rmats = { toon: makeToonMat(false, true), normal: makeNormalMat(false, true), id: makeIdMat(false, true) };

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

  // ── 水底：id=1、F_WATER；地面图里的水面索引处挖空露出它；远岸一侧铺一条深水带 ──
  const fk = new Kit();
  fk.id(1).m(M.water).f(F_WATER | F_EMIT).box(CANAL.x0 - DEEP_SHIFT, CANAL.z0 - DEEP_SHIFT, CANAL.x1 - CANAL.x0 + DEEP_SHIFT, CANAL.z1 - CANAL.z0 + DEEP_SHIFT, FLOOR_Y - 1, 1);
  fk.m(M.waterDeep).box(CANAL.x0 - DEEP_SHIFT, CANAL.z0 - DEEP_SHIFT, CANAL.x1 - CANAL.x0 + DEEP_SHIFT, 14, FLOOR_Y + 0.2, 1);
  const floor = addMesh(fk, false, rmats);

  // ── 实体（投影）与贴花 / 光晕（不投影）；对岸的东西再画一份进 rk 做倒影 ──
  const k = new Kit(), deco = new Kit(), rk = new Kit(), rdeco = new Kit();
  buildTerrain(k);
  buildBuildings(k, rk);
  buildProps(k, deco, rk, rdeco);
  peachCrowns(deco);

  // 空气透视：按「物体平均深度」算一个雾量，把实体拆成若干网格，每个网格整体淡出
  const T = (CAM_TARGET[0] * G) * VIEW[0] + (CAM_TARGET[1] * G) * VIEW[2];   // 视线目标点的 P·VIEW
  const hazeOf = (x, y, z) => {
    const d = CAM_D + T - (x * VIEW[0] + y * VIEW[1] + z * VIEW[2]);   // 线性视深（与后处理里的 z0 同量纲）
    const f = Math.min(1, Math.max(0, (d - FOG.near) / (FOG.far - FOG.near)));
    return Math.min(0.72, Math.round((0.02 + f * f * 0.7) / 0.08) * 0.08);
  };
  const buckets = k.splitByDepth((x, y, z) => Math.round(hazeOf(x, y, z) / 0.08), 12);
  for (const [b, kit] of [...buckets].sort((a, c) => a[0] - c[0])) addMesh(kit, true, mats, b * 0.08);
  addMesh(deco, false);

  // 倒影：对岸实体按深度分桶后镜像；对岸贴花（灯笼、人、船、灯串）整体镜像
  const rb = rk.splitByDepth((x, y, z) => Math.round(hazeOf(x, y, z) / 0.08), 12);
  for (const [, kit] of rb) addMesh(kit, false, rmats);          // rk 里的几何已在各自 builder 里镜像+推到水边
  addMesh(rdeco, false, rmats);

  // ── 动态元素 ──
  const updaters = [];
  const anim = (kits, fps, cast = false, mm = mats) => {
    const ms = kits.map(kk => addMesh(kk, cast, mm));
    updaters.push(t => { const i = Math.floor(t * fps + 1e-4) % ms.length; for (let j = 0; j < ms.length; j++) ms[j].visible = j === i; });
    return ms;
  };

  const fr = buildFrames();
  anim(fr.willow, 4);
  anim(fr.willowR, 4, false, rmats);
  anim(fr.rack, 2);
  anim(fr.flag, 4);
  anim(fr.duck, 2);
  anim(fr.bird, 2);
  anim(fr.steam, 2);
  anim(fr.ripple, 3, false, rmats);

  // 行船：沿河道 +x 每步前进 speed/8 px（8 步/秒），每两步上下颠一次；倒影反向颠
  const mb = buildMovingBoat();
  const boatMesh = addMesh(mb.kit, true);
  const boatRefl = addMesh(mb.refl, false, rmats);
  updaters.push(t => {
    const b = mb.boat;
    const step = Math.floor(t * 8);
    const px = b.x + (step * (b.speed / 8)) % b.span;
    const bob = (step >> 1) & 1;
    boatMesh.position.set(px * G, bob * 0.6, b.z * G);
    boatRefl.position.set(px * G, -bob * 0.6, b.z * G);
  });

  return { scene, updaters, bounds: [-170, -70, -170, 410, 80, 410], ground, skyColor: new THREE.Color(SKY) };
}
const CAM_D = 1000;
