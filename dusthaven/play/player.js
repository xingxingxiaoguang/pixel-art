import * as THREE from 'three';
import { beam, box, cylinder } from '../src/scene/assets.js';
import { solid, tones } from '../src/theme/materials.js';

const thighLength = 0.48, shinLength = 0.48, ankleHeight = 0.115;
const hipOffset = 0.17, stepHeight = 0.20, stepDuration = 0.32;
const down = new THREE.Vector3(0, -1, 0);
const forward = new THREE.Vector3(0, 0, 1);
const pitchAxis = new THREE.Vector3(1, 0, 0);

function bone(parent, name, x = 0, y = 0, z = 0) {
  const joint = new THREE.Bone();
  joint.name = name;
  joint.position.set(x, y, z);
  parent.add(joint);
  return joint;
}

function legIK(hip, knee, ankle) {
  const direction = new THREE.Vector3(), bend = new THREE.Vector3(), thigh = new THREE.Vector3();
  const rootShin = new THREE.Quaternion(), rootFoot = new THREE.Quaternion();
  return (target, pitch) => {
    direction.copy(target).sub(hip.position);
    const reach = THREE.MathUtils.clamp(direction.length(), 0.01, thighLength + shinLength - 0.002);
    direction.normalize();
    bend.copy(forward).addScaledVector(direction, -forward.dot(direction));
    if (bend.lengthSq() < 0.0001) bend.set(0, -1, 0).addScaledVector(direction, direction.y);
    bend.normalize();
    // Intersect the two fixed-length bone spheres in the forward knee plane.
    const along = (thighLength ** 2 - shinLength ** 2 + reach ** 2) / (2 * reach);
    thigh.copy(direction).multiplyScalar(along).addScaledVector(bend, Math.sqrt(thighLength ** 2 - along ** 2));
    rootShin.setFromUnitVectors(down, direction.multiplyScalar(reach).sub(thigh).normalize());
    hip.quaternion.setFromUnitVectors(down, thigh.normalize());
    knee.quaternion.copy(hip.quaternion).invert().multiply(rootShin);
    rootFoot.setFromAxisAngle(pitchAxis, pitch);
    ankle.quaternion.copy(rootShin).invert().multiply(rootFoot);
  };
}

export function createPlayer(spawn) {
  const jacket = solid('#557775'), shoulderCloth = solid('#708e87'), scarf = solid('#bc7353');
  const trousers = solid('#535866'), skin = solid('#b88662'), leather = solid('#8c6b51');
  const root = new THREE.Group();
  root.name = 'player';
  root.position.set(spawn[0], 0.01, spawn[1]);
  root.rotation.y = 0.65;
  const hips = bone(root, 'pelvis', 0, 0.90);
  const spine = bone(hips, 'spine');
  const head = bone(spine, 'head', 0, 0.71, 0.035);
  cylinder(spine, 0.33, 0.235, 0.57, 0, 0.36, 0, jacket).scale.z = 0.68;
  box(spine, 0.48, 0.12, 0.33, 0, 0.10, 0, leather);
  cylinder(spine, 0.15, 0.18, 0.15, 0, 0.68, 0.05, scarf);
  box(spine, 0.14, 0.28, 0.08, 0.065, 0.52, 0.21, scarf, [0, 0, 0.21]);
  box(spine, 0.43, 0.54, 0.24, 0, 0.36, -0.22, leather);
  cylinder(spine, 0.115, 0.115, 0.51, 0, 0.66, -0.25, tones.trim, 8, [0, 0, Math.PI / 2]);
  beam(spine, [-0.20, 0.59, 0.179], [0.18, 0.13, 0.183], 0.07, leather);
  cylinder(head, 0.225, 0.16, 0.33, 0, 0.145, 0.025, skin).scale.z = 0.85;
  cylinder(head, 0.215, 0.245, 0.18, 0, 0.30, -0.02, jacket);
  box(head, 0.45, 0.091, 0.12, 0, 0.25, 0.19, tones.dark);
  box(head, 0.31, 0.07, 0.04, 0, 0.25, 0.26, tones.trim);
  const arms = [], legs = [];
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'left' : 'right';
    const shoulder = bone(spine, `${name}-shoulder`, side * 0.30, 0.52);
    const elbow = bone(shoulder, `${name}-elbow`, side * 0.042, -0.26);
    shoulder.rotation.z = side * 0.20;
    elbow.rotation.x = -0.20;
    box(shoulder, 0.20, 0.29, 0.20, 0, -0.12, 0, shoulderCloth);
    box(elbow, 0.145, 0.23, 0.16, 0, -0.10, 0, jacket);
    box(elbow, 0.14, 0.13, 0.15, 0, -0.24, 0.015, skin);
    arms.push(shoulder);
    const hip = bone(hips, `${name}-hip`, side * hipOffset);
    const knee = bone(hip, `${name}-knee`, 0, -thighLength);
    const ankle = bone(knee, `${name}-ankle`, 0, -shinLength);
    box(hip, 0.221, thighLength + 0.06, 0.24, 0, -thighLength / 2, 0, trousers);
    box(knee, 0.179, shinLength, 0.18, 0, -shinLength / 2, 0, trousers);
    box(knee, 0.16, 0.18, 0.057, 0, -0.08, 0.105, leather);
    box(ankle, 0.222, 0.175, 0.345, 0, -0.023, 0.055, tones.black);
    legs.push({ side, ankle, solve: legIK(hip, knee, ankle), plant: new THREE.Vector3() });
  }

  let step = null, nextLeg = 0, elapsed = 0, gait = 0, strideWeight = 0;
  const target = new THREE.Vector3();
  function neutral(leg) {
    const offset = leg.side * 0.19, depth = leg.side * 0.04;
    return new THREE.Vector3(root.position.x + offset * Math.cos(root.rotation.y) + depth * Math.sin(root.rotation.y),
      ankleHeight, root.position.z - offset * Math.sin(root.rotation.y) + depth * Math.cos(root.rotation.y));
  }
  for (const leg of legs) leg.plant.copy(neutral(leg));
  function update(dt, velocityX, velocityZ) {
    elapsed += dt;
    const speed = Math.hypot(velocityX, velocityZ), walking = speed > 0.16;
    gait += speed * dt * Math.PI / 0.77;
    strideWeight = THREE.MathUtils.damp(strideWeight, walking ? 1 : 0, 10, dt);
    if (!step) {
      const settle = legs.findIndex((leg) => leg.plant.distanceTo(neutral(leg)) > 0.19);
      const index = walking ? nextLeg : settle;
      if (index >= 0) {
        const from = legs[index].plant.clone(), goal = neutral(legs[index]);
        if (walking) {
          goal.x += velocityX * 0.42;
          goal.z += velocityZ * 0.42;
        }
        step = { index, from, goal, elapsed: 0, duration: walking ? stepDuration : 0.22 };
        nextLeg = 1 - index;
      }
    }
    if (step) {
      const leg = legs[step.index];
      const t = Math.min(1, (step.elapsed += dt) / step.duration);
      if (!walking) step.goal.lerp(neutral(leg), Math.min(1, dt / (step.duration - step.elapsed + dt)));
      leg.plant.lerpVectors(step.from, step.goal, t * t * (3 - 2 * t));
      leg.plant.y += stepHeight * Math.sin(Math.PI * t);
      if (t === 1) step = null;
    }
    hips.position.y = 0.87 + Math.sin(elapsed * 3.0) * 0.012 * (1 - strideWeight)
      - 0.025 * Math.cos(gait * 2) * strideWeight;
    spine.rotation.y = Math.sin(gait) * 0.13 * strideWeight + Math.sin(elapsed * 1.8) * 0.06 * (1 - strideWeight);
    head.rotation.z = 0.07 * Math.sin(elapsed * 2.4) * (1 - strideWeight);
    const cos = Math.cos(root.rotation.y), sin = Math.sin(root.rotation.y);
    legs.forEach((leg, i) => {
      const dx = leg.plant.x - root.position.x, dz = leg.plant.z - root.position.z;
      target.set(dx * cos - dz * sin, leg.plant.y - hips.position.y, dx * sin + dz * cos);
      const pitch = step?.index === i ? -0.24 * Math.sin(step.elapsed / step.duration * Math.PI * 2) : 0;
      leg.solve(target, pitch);
      arms[i].rotation.x = leg.side * Math.sin(gait) * 0.41 * strideWeight + Math.sin(elapsed * 2.1) * 0.06;
    });
  }
  update(0, 0, 0);
  return { root, update, legs };
}
