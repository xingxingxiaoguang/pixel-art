// 场景编排：地面 + 地形 + 建筑 + 摆件 + 动态元素 → 网格与逐帧更新器
import * as THREE from 'three';
import { G, V } from './config.js';
import { M } from './palette.js';
import { Kit, SCREEN_R, SCREEN_U } from './kit.js';
import { GroundPainter } from './ground.js';
import { shared, makeToonMat, makeNormalMat, makeIdMat } from './shaders.js';
import { paintGround, buildTerrain } from './terrain.js';
import { buildBuildings } from './buildings.js';
import { buildProps } from './props.js';
import { fireFrames, smokeFrames, flagFrames, glowFrames, buildWheel, buildTumbleweed, dustPuffs, dustClouds, nearSand, dustDevils } from './fx.js';

const VIEW = [0.61237244, 0.5, 0.61237244];

export function buildWorld() {
  const scene = new THREE.Scene();

  // ── 地面：一张 576×576 的材质索引图（每个地面像素恰好是屏幕上的 2 个像素）──
  const gp = new GroundPainter();
  paintGround(gp);
  shared.tGround.value = gp.texture();
  shared.uGround.value.set(gp.x0, gp.z0, gp.n);   // 地面贴图：像素坐标 → 贴图 uv

  const mats = { toon: makeToonMat(false), normal: makeNormalMat(), id: makeIdMat(false) };
  const gmats = { toon: makeToonMat(true), normal: makeNormalMat(), id: makeIdMat(true) };

  // 每个网格一份 toon 材质（只把 uHaze 独立出来，其余 uniform 仍与共享对象同一个引用，
  // 否则阴影矩阵等更新不会生效）；normal / id 共用
  const addMesh = (kit, cast, mm = mats, haze = 0) => {
    const m = new THREE.Mesh(kit.toGeometry(), null);
    if (cast) m.layers.enable(1);          // 阴影投射层
    const toon = mm.toon.clone();
    toon.uniforms = Object.assign({}, mm.toon.uniforms, { uHaze: { value: haze } });
    m.userData.mats = { toon, normal: mm.normal, id: mm.id };
    m.material = toon;
    scene.add(m);
    return m;
  };

  const x0 = gp.x0 * G, x1 = (gp.x0 + gp.n) * G;   // 贴图覆盖的像素范围（gp.x0/n 为像素单位）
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
  buildBuildings(k);
  buildProps(k, deco, gp);

  // 空气透视：按「物体平均深度」算一个雾量，把实体拆成若干网格，每个网格整体淡出
  const hazeOf = (x, y, z) => {
    const d = 1234 - (x * VIEW[0] + y * VIEW[1] + z * VIEW[2]);
    const f = Math.min(1, Math.max(0, (d - 930) / (1290 - 930)));
    return Math.min(0.86, Math.round((0.04 + f * f * 0.9) / 0.08) * 0.08);
  };
  const buckets = k.splitByDepth((x, y, z) => Math.round(hazeOf(x, y, z) / 0.08), 12);
  for (const [b, kit] of [...buckets].sort((a, c) => a[0] - c[0])) addMesh(kit, true, mats, b * 0.08);
  addMesh(deco, false);

  // ── 动态元素 ──
  const updaters = [];
  const anim = (kits, fps, cast = false) => {
    const ms = kits.map(kk => addMesh(kk, cast));
    updaters.push(t => { const i = Math.floor(t * fps + 1e-4) % ms.length; for (let j = 0; j < ms.length; j++) ms[j].visible = j === i; });
    return ms;
  };

  anim(fireFrames(205, 205), 8);                                          // 篝火
  anim(smokeFrames(132.5, 37, 75.5, 4), 8);                               // 主屋烟囱
  anim(smokeFrames(26.5, 21, 47.5, 4), 8);                                // 巴士屋烟囱
  anim(flagFrames(190.5, 46, 69.5, 9, 4, M.red, M.yellow), 8);            // 水塔旗
  anim(flagFrames(215.5, 62, 29.5, 9, 4, M.tealCloth, M.canvas), 8);      // 瞭望塔旗
  anim(glowFrames(60, 120, 9, 11, M.glowTealIn, M.glowTealDim), 2);            // 水晶脉动

  // 风车叶轮：每 0.25s 转 22.5°（8 片叶 → 视觉上每 4 步重复一次）
  const wheel = addMesh(buildWheel(), true);
  wheel.matrixAutoUpdate = false;
  const B = new THREE.Matrix4().makeBasis(new THREE.Vector3(...SCREEN_R), new THREE.Vector3(...SCREEN_U), new THREE.Vector3(...VIEW));
  const hub = new THREE.Vector3(22 * G, 34 * V, 92 * G);
  const Rz = new THREE.Matrix4();
  updaters.push(t => {
    const a = Math.floor(t * 4 + 1e-4) * (Math.PI / 8);
    const c = Math.cos(a), s = Math.sin(a);
    Rz.set(c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    wheel.matrix.copy(B).multiply(Rz).setPosition(hub);
    wheel.matrixWorldNeedsUpdate = true;
  });

  // 浮尘：几团顺风漂移的沙尘，绕过画面后从左侧重来
  const dust = dustPuffs(31, 9);
  for (const p of dust) p.mesh = addMesh(p.kit, false);
  updaters.push(t => {
    for (const p of dust) {
      const kk = Math.round((p.phase + t * p.speed) % p.span);
      const bob = Math.round(Math.sin(t * 1.6 + p.bob));
      p.mesh.position.set((p.x0 + kk) * G, (p.y + bob) * V, (p.z0 - kk) * G);
    }
  });

  // 空中的浮尘团：被风卷起的尘雾，从画面左侧漂进来再绕回去
  const banks = dustClouds(91, 5);
  for (const p of banks) p.mesh = addMesh(p.kit, false);
  updaters.push(t => {
    for (const p of banks) {
      const kk = Math.round((p.phase + t * p.speed) % p.span);
      p.mesh.position.set((p.x0 + kk) * G, p.y * V, (p.z0 - kk) * G);
    }
  });

  // 近景风沙：贴地掠过的半透沙幕 + 被风抽着跑的沙粒
  const devils = dustDevils(57);
  for (const d of devils) d.mesh = addMesh(d.kit, false);
  updaters.push(t => {
    for (const d of devils) {
      const kk = Math.round((d.phase + t * d.speed) % d.span);
      d.mesh.position.set((d.x0 + kk) * G, d.y * V, (d.z0 - kk) * G);
    }
  });
  const ns = nearSand(31);
  const fleckMesh = addMesh(ns.flecks, false);
  const fpos = fleckMesh.geometry.getAttribute('position');
  const fbase = fpos.array.slice();
  updaters.push(t => {
    const a = fpos.array;
    for (const it of ns.items) {
      const kk = (it.phase + t * it.speed) % it.span;
      const sx = -160 + kk;
      const sy = it.sy + Math.round(Math.sin(t * 2.4 + it.phase) * 2);
      const C = 2 * (sy + it.y);
      const px = (sx + C) / 2, pz = (C - sx) / 2;
      const b = it.tri;
      for (let v = b; v < b + 6; v++) {
        const ox = fbase[v * 3] / G, oz = fbase[v * 3 + 2] / G;
        a[v * 3] = (px + ox) * G;
        a[v * 3 + 2] = (pz + oz) * G;
      }
    }
    fpos.needsUpdate = true;
  });

  // 滚草：沿屏幕水平线（x + z = 480）自右向左滚过营地
  const tw = addMesh(buildTumbleweed(), true);
  updaters.push(t => {
    const u = Math.floor(t * 12 + 1e-4) % 104;
    const hop = Math.abs(Math.round(Math.sin(t * 4.5) * 2));
    tw.position.set((292 + u) * G, hop * V, (188 - u) * G);
  });

  return {
    scene,
    updaters,
    bounds: [-125, 0, -125, 412, 70, 412],
    ground,
  };
}
