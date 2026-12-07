// 场景编排：地面 + 地形 + 建筑 + 摆件 + 动态元素 → 网格与逐帧更新器
import * as THREE from 'three';
import { G, V, VIEW_W, PAN_LIMIT, CANYON_GUST, CAMPFIRE, ATMOSPHERE } from './config.js';
import { M } from './palette.js';
import { Kit, SCREEN_R, SCREEN_U } from './kit.js';
import { GroundPainter } from './ground.js';
import { shared, makeToonMat, makeNormalMat, makeIdMat } from './shaders.js';
import { paintGround, buildTerrain } from './terrain.js';
import { buildBuildings } from './buildings.js';
import { buildProps } from './props.js';
import { fireFrames, smokeFrames, flagFrames, buildWheel, buildTumbleweed, buildDryLeaf, buildPlasticBag, nearSand } from './fx.js';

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

  // ── 静态实体 ──
  const k = new Kit();
  buildTerrain(k);
  const windowLights = buildBuildings(k);
  const streetLamps = buildProps(k, gp);

  // 空气透视：按「物体平均深度」算一个雾量，把实体拆成若干网格，每个网格整体淡出
  const hazeOf = (x, y, z) => {
    const H = ATMOSPHERE.haze;
    const d = H.origin - (x * VIEW[0] + y * VIEW[1] + z * VIEW[2]);
    const f = Math.min(1, Math.max(0, (d - H.near) / (H.far - H.near)));
    return Math.min(H.max, Math.round((H.base + f * f * H.curve) / 0.08) * 0.08);
  };
  const buckets = k.splitByDepth((x, y, z) => Math.round(hazeOf(x, y, z) / 0.08), 12);
  for (const [b, kit] of [...buckets].sort((a, c) => a[0] - c[0])) addMesh(kit, true, mats, b * 0.08);

  // ── 动态元素 ──
  const updaters = [];
  const anim = (kits, fps, onFrame) => {
    const ms = kits.map(kk => addMesh(kk, false));
    updaters.push((t, seconds) => {
      const i = Math.floor(t * fps + 1e-4) % ms.length;
      for (let j = 0; j < ms.length; j++) ms[j].visible = j === i;
      onFrame?.(i, seconds);
    });
  };

  const flames = fireFrames(...CAMPFIRE);
  const flameLights = flames.map(({ light: [x, y, z, intensity] }) => new THREE.Vector4(x * G, y * V, z * G, intensity));
  const campfireLight = flameLights[0].clone();
  let lastFireTime = 0;
  anim(flames.map(({ kit }) => kit), 8, (i, seconds) => {
    // 火光稍慢地跟随火舌，亮度过渡比位置更柔和。
    const dt = seconds - lastFireTime;
    const target = flameLights[i];
    const intensity = THREE.MathUtils.damp(campfireLight.w, target.w, 7, dt);
    campfireLight.lerp(target, 1 - Math.exp(-11 * dt));
    campfireLight.w = intensity;
    lastFireTime = seconds;
  });
  anim(smokeFrames(132.5, 37, 75.5, 4), 8);                               // 主屋烟囱
  anim(smokeFrames(26.5, 21, 47.5, 4), 8);                                // 巴士屋烟囱
  anim(flagFrames(190.5, 46, 69.5, 9, 4, M.red, M.yellow), 8);            // 水塔旗
  anim(flagFrames(215.5, 62, 29.5, 9, 4, M.tealCloth, M.canvas), 8);      // 瞭望塔旗

  // 谷口的局部阵风带动叶轮，转速带一点惯性。
  const wheel = addMesh(buildWheel(), true);
  wheel.matrixAutoUpdate = false;
  const B = new THREE.Matrix4().makeBasis(new THREE.Vector3(...SCREEN_R), new THREE.Vector3(...SCREEN_U), new THREE.Vector3(...VIEW));
  const hub = new THREE.Vector3(22 * G, 34 * V, 92 * G);
  const Rz = new THREE.Matrix4();
  const hubAlongWind = (hub.x - hub.z) / G;
  let wheelAngle = 0, wheelSpeed = 0.55, lastWheelTime = 0;
  updaters.push((_, seconds) => {
    const dt = Math.min(0.25, seconds - lastWheelTime);
    lastWheelTime = seconds;
    const travel = (hubAlongWind - seconds * CANYON_GUST.speed) / CANYON_GUST.spacing + CANYON_GUST.phase;
    const phase = travel - Math.round(travel);
    const gust = THREE.MathUtils.smoothstep(phase, -0.48, -0.06) * (1 - THREE.MathUtils.smoothstep(phase, 0.04, 0.31));
    wheelSpeed = THREE.MathUtils.damp(wheelSpeed, 0.55 + 1.15 * gust, 1.3, dt);
    wheelAngle = (wheelAngle + wheelSpeed * dt) % (2 * Math.PI);
    const c = Math.cos(wheelAngle), s = Math.sin(wheelAngle);
    Rz.set(c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    wheel.matrix.copy(B).multiply(Rz).setPosition(hub);
    wheel.matrixWorldNeedsUpdate = true;
  });

  const { flecks, grains, span } = nearSand();
  const sandMesh = addMesh(flecks, false);
  // 沙粒在整个风场移动，初始几何包围球只覆盖中线。
  sandMesh.frustumCulled = false;
  const positions = sandMesh.geometry.getAttribute('position').setUsage(THREE.DynamicDrawUsage);
  const rest = positions.array.slice();
  updaters.push(t => {
    for (const { firstVertex, phase, speed } of grains) {
      const across = (phase + t * speed) % span - span / 2;
      const bob = Math.round(Math.sin(t * 2.4 + phase) * 2);
      const dx = (bob + across / 2) * G, dz = (bob - across / 2) * G;
      for (let v = firstVertex; v < firstVertex + 6; v++) {
        positions.array[3 * v] = rest[3 * v] + dx;
        positions.array[3 * v + 2] = rest[3 * v + 2] + dz;
      }
    }
    positions.needsUpdate = true;
  });

  // 风滚草顺风穿过帐篷前方。折返点留在最大平移范围外，连投影也完全离开后才回绕。
  const tw = addMesh(buildTumbleweed(), true);
  tw.geometry.translate(0, -2 * V, 0);
  const rollAxis = new THREE.Vector3(0, 1, 0).cross(new THREE.Vector3(...SCREEN_R)).normalize();
  const pathHalfWidth = Math.ceil(VIEW_W / 2 + PAN_LIMIT + 16);
  updaters.push((_, seconds) => {
    const distance = (seconds * 24) % (2 * pathHalfWidth);
    const across = distance - pathHalfWidth;
    const hop = 1.6 * Math.abs(Math.sin(distance / 6));
    tw.position.set((245 + across / 2) * G, 3.2 + hop * V, (245 - across / 2) * G);
    tw.quaternion.setFromAxisAngle(rollAxis, distance / 3.2);
  });

  const leaf = addMesh(buildDryLeaf(), true);
  const bag = addMesh(buildPlasticBag(), true);
  const facing = new THREE.Quaternion().setFromRotationMatrix(B);
  updaters.push((_, seconds) => {
    const pass = Math.floor(seconds / 23);
    const phase = pass * 2.4;
    const age = seconds % 23 - 1.7 * (1 - Math.cos(phase));
    const isLeaf = pass % 2 === 0;
    const across = -360 + age * (isLeaf ? 65 : 57) + 6 * Math.sin(1.8 * age);
    const active = age >= 0 && across <= 360;
    leaf.visible = active && isLeaf;
    bag.visible = active && !isLeaf;
    if (!active) return;

    const mesh = isLeaf ? leaf : bag;
    const lane = 233 + 13 * Math.sin(phase) + 2 * Math.sin(age * 1.2);
    const roll = isLeaf ? -age * 3.9 : 0.45 + 0.8 * Math.sin(age * 1.7 + phase);
    const height = isLeaf ? 2 + 4 * Math.abs(Math.sin(roll)) : 6 + 13 * (0.5 + 0.5 * Math.sin(age * 1.3 + phase));
    mesh.position.set((lane + across / 2) * G, height * V, (lane - across / 2) * G);
    mesh.quaternion.copy(facing);
    mesh.rotateZ(roll);
    mesh.rotateY(0.8 * Math.sin(age * 3.1));
    if (!isLeaf) {
      const puff = 0.5 + 0.5 * Math.sin(age * 4.2);
      bag.scale.set(0.58 + 0.42 * puff, 1.08 - 0.2 * puff, 0.5 + 0.5 * puff);
    }
  });

  return {
    scene,
    updaters,
    bounds: [-125, 0, -125, 412, 70, 412],
    ground,
    streetLamps,
    windowLights,
    campfireLight,
    skyColor: ATMOSPHERE.skyColor,
    groups: k.groupNames,
  };
}
