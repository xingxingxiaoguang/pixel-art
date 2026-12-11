import * as THREE from 'three';
import { ART, CAM_TARGET, G, SCREEN_R, SCREEN_U } from '../src/config.js';
import { createPipeline } from '../src/core/pipeline.js';
import { mesh } from '../src/scene/assets.js';
import { insideMap } from '../src/scene/land.js';
import { campBench, createDefaultMap, utilityPoles } from '../src/scene/map.js';
import { buildWorld } from '../src/scene/world.js';
import { solid } from '../src/theme/materials.js';
import { createNavigation } from './navigation.js';
import { createPlayer } from './player.js';

const movementKeys = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
const canvas = document.getElementById('view');
const status = document.getElementById('status');
const { spawn, zoom, lookAhead, walkSpeed } = ART.play;
const scale = ART.scene.pixelsPerMeter;

function start() {
  const map = createDefaultMap(), player = createPlayer(spawn);
  const marker = new THREE.Group();
  const ring = mesh(marker, new THREE.RingGeometry(0.16, 0.27, 12), solid('#e4bd74', true), 0, 0.032, 0, [-Math.PI / 2, 0, 0]);
  ring.castShadow = false;
  marker.visible = false;
  const world = buildWorld({ map, actors: [player.root, marker] });
  const pipeline = createPipeline(canvas, world);
  const details = utilityPoles.map(([x, z]) => ({ x, z, shapes: [[0, 0, 0.22, 0.22]] }));
  details.push({ x: campBench[0], z: campBench[1], shapes: [[0, 0, 2.23, 0.55]] });
  const navigation = createNavigation(map.objects, (x, z, margin) =>
    insideMap(x, z, margin) || (Math.abs(x) <= 4 - margin && z >= 22 && z <= 35 - margin), details);
  const position = player.root.position;
  if (!navigation.isClear(position.x, position.z)) throw new Error('主角起点被挡住');

  const cameraStart = new THREE.Vector3(CAM_TARGET[0] * G, 0, CAM_TARGET[1] * G);
  const right = new THREE.Vector3(...SCREEN_R), up = new THREE.Vector3(...SCREEN_U);
  const focus = new THREE.Vector3(), ray = new THREE.Raycaster();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const cursor = new THREE.Vector2(), hit = new THREE.Vector3();
  const keys = new Set();
  let trail = [], panX = 0, panY = 0, speed = 0;
  function clearTrail() {
    trail = [];
    marker.visible = false;
  }
  function releaseControls() {
    keys.clear();
    clearTrail();
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    canvas.focus();
    const rect = canvas.getBoundingClientRect();
    cursor.set((event.clientX - rect.left) / rect.width * 2 - 1,
      1 - (event.clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(cursor, pipeline.camera);
    if (!ray.ray.intersectPlane(floor, hit)) return;
    trail = navigation.path(position, { x: hit.x / scale, z: hit.z / scale });
    const target = trail.at(-1);
    marker.visible = Boolean(target);
    if (target) marker.position.set(target.x, 0, target.z);
  });
  addEventListener('keydown', (event) => {
    if (event.code === 'Escape') { releaseControls(); return; }
    if (!movementKeys[event.code] || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    keys.add(event.code);
    clearTrail();
  });
  addEventListener('keyup', (event) => keys.delete(event.code));
  addEventListener('blur', releaseControls);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseControls(); });
  addEventListener('resize', () => { pipeline.layout(); pipeline.render(); });

  function move(dt) {
    const startX = position.x, startZ = position.z;
    let dx = 0, dz = 0, distance = walkSpeed * dt;
    if (keys.size) {
      let screenX = 0, screenY = 0;
      for (const code of keys) { screenX += movementKeys[code][0]; screenY += movementKeys[code][1]; }
      dx = screenX - screenY;
      dz = -screenX - screenY;
    } else if (trail.length) {
      dx = trail[0].x - position.x;
      dz = trail[0].z - position.z;
      distance = Math.min(distance, Math.hypot(dx, dz));
    }
    const length = Math.hypot(dx, dz);
    if (length > 0.0001) {
      dx *= distance / length;
      dz *= distance / length;
      if (navigation.isClear(position.x + dx, position.z + dz)) {
        position.x += dx;
        position.z += dz;
      } else {
        if (navigation.isClear(position.x + dx, position.z)) position.x += dx;
        if (navigation.isClear(position.x, position.z + dz)) position.z += dz;
      }
    }
    if (trail.length && Math.hypot(trail[0].x - position.x, trail[0].z - position.z) < 0.001) {
      trail.shift();
      marker.visible = trail.length > 0;
    }
    const vx = (position.x - startX) / dt, vz = (position.z - startZ) / dt;
    speed = Math.hypot(vx, vz);
    if (speed > 0.15) {
      const angle = Math.atan2(vx, vz) - player.root.rotation.y;
      player.root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-14 * dt));
    }
    player.update(dt, vx, vz);
  }

  function draw() {
    focus.set(position.x * scale, 0, position.z * scale).sub(cameraStart);
    const x = Math.round(focus.dot(right)), y = Math.round(focus.dot(up) + lookAhead);
    if (x !== panX || y !== panY) pipeline.panBy(x - panX, y - panY);
    else pipeline.render();
    panX = x;
    panY = y;
  }
  pipeline.setZoom(zoom);
  pipeline.sampleTime(0);
  draw();
  canvas.focus({ preventScroll: true });
  status.hidden = true;

  const fixedStep = 1 / 60;
  let previous = performance.now(), drawnAt = 0, accumulator = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    accumulator += Math.min((now - previous) / 1000, 0.10);
    previous = now;
    while (accumulator >= fixedStep) {
      move(fixedStep);
      accumulator -= fixedStep;
    }
    if (now - drawnAt < 1000 / 32) return;
    pipeline.sampleTime(now / 1000);
    draw();
    drawnAt = now;
  }
  window.__dusthavenPlay = {
    snapshot: () => ({
      position: [position.x, position.z],
      speed,
      route: trail.map(({ x, z }) => [x, z]),
      feet: player.legs.map(({ ankle }) => ankle.getWorldPosition(new THREE.Vector3()).divideScalar(scale).toArray()),
      camera: pipeline.camera.position.toArray(),
    }),
  };
  requestAnimationFrame(tick);
}

try {
  start();
} catch (error) {
  status.textContent = '无法启动实时探索，请确认浏览器已启用 WebGL 2。';
  console.error(error);
}
