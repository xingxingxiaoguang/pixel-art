import { BufferGeometry, DodecahedronGeometry, Float32BufferAttribute, Group, MathUtils, QuadraticBezierCurve3, TubeGeometry, Vector3 } from 'three';
import { beam, box, createAsset, cylinder, mesh } from '../src/scene/assets.js';
import { groundShape } from '../src/scene/land.js';
import { Surroundings } from '../src/scene/surroundings.js';
import { materials, randomSeed, tones } from '../src/theme/materials.js';

export function fenceModule(id) {
  if (id === 'fence-panel') {
    const panel = createAsset('fence');
    for (const part of panel.children.filter(({ material }) => material === materials.wood)) part.removeFromParent();
    return panel;
  }
  const post = new Group();
  box(post, 0.15, 2.1, 0.15, 0, 1.05, 0, materials.wood);
  return post;
}

// Recover runs from authored panels so their orientation, terminals and gap stay
// aligned with the source layout. The authored gate remains a separate building.
export function fencePaths(objects) {
  const rows = new Map();
  for (const { uid, x, z, rotation } of objects.filter(({ asset }) => asset === 'fence')) {
    if (rotation % 90 !== 0) throw new Error(`${uid} 的围栏朝向需要沿世界坐标轴。`);
    const alongX = rotation % 180 === 0;
    const [lane, center] = alongX ? [z, x] : [x, z];
    const key = `${alongX}/${lane}`;
    if (!rows.has(key)) rows.set(key, { alongX, lane, centers: [] });
    rows.get(key).centers.push(center);
  }
  return [...rows.values()].map(({ alongX, lane, centers }, i) => {
    centers.sort((a, b) => a - b);
    const head = centers[0] - 2, tail = centers.at(-1) + 2;
    const point = (value) => alongX ? [value, lane] : [lane, value];
    const openings = centers.slice(1).flatMap((center, index) => {
      const width = center - centers[index] - 4;
      return width > 0 ? [{ segment: 0, offset: centers[index] + 2 - head, width }] : [];
    });
    return { id: `perimeter-${i + 1}`, kit: 'scrap', points: [point(head), point(tail)], openings };
  });
}

export function plateau(map) {
  const points = groundShape().getPoints();
  if (points[0].equals(points.at(-1))) points.pop();
  const boundary = points.map(({ x, y }) => [x, y]);
  const source = new Group();
  Surroundings.prototype.createGround.call({ map, root: source });
  const tiers = source.children.filter(({ geometry }) => geometry.type === 'ExtrudeGeometry');
  const models = new Map();
  const objects = boundary.map(([x0, z0], index) => {
    const [x1, z1] = boundary[(index + 1) % boundary.length];
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    const dx = x1 - x0, dz = z1 - z0;
    const yaw = Math.atan2(-dz, dx);
    const rotation = MathUtils.radToDeg(yaw);
    const asset = dx && dz ? 'plateau-diagonal' : 'plateau-edge';
    if (!models.has(asset)) {
      const model = new Group();
      const toLocal = (sx, sz, y, scale) => {
        const px = sx * scale - x, pz = sz * scale - z;
        return [px * Math.cos(yaw) - pz * Math.sin(yaw), y, px * Math.sin(yaw) + pz * Math.cos(yaw)];
      };
      function quad(group, a, b, c, d, material) {
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
        geometry.computeVertexNormals();
        mesh(group, geometry, material).castShadow = false;
      }
      for (const [i, tier] of tiers.entries()) {
        const scale = tier.scale.x, bottom = tier.position.y;
        const top = bottom + tier.geometry.parameters.options.depth * scale;
        const lowerA = toLocal(x0, z0, bottom, scale), lowerB = toLocal(x1, z1, bottom, scale);
        const upperA = toLocal(x0, z0, top, scale), upperB = toLocal(x1, z1, top, scale);
        quad(model, lowerA, upperA, upperB, lowerB, tier.material);
        const next = tiers[i + 1];
        if (next) quad(model, upperA, toLocal(x0, z0, top, next.scale.x),
          toLocal(x1, z1, top, next.scale.x), upperB, tier.material);
      }
      models.set(asset, model);
    }
    return { uid: `plateau-${index + 1}`, asset, x, z, rotation, castsShadow: false };
  });
  for (const node of source.children) node.geometry.dispose();
  return { boundary, objects, models };
}

export function surroundingsModels(definitions) {
  const objects = [], models = new Map();
  const add = (asset, x, y, z, rotation = 0, castsShadow = true) => {
    objects.push({ uid: `detail-${objects.length + 1}`, asset, x, y, z, rotation, castsShadow });
  };
  const poles = [[-6, -6], [4, -6], [14, 0], [5, 11]];
  models.set('power-pole', () => {
    const pole = new Group();
    box(pole, 0.15, 5, 0.15, 0, 2.5, 0, materials.wood);
    box(pole, 1.15, 0.12, 0.14, 0, 4.8, 0, tones.dark);
    for (const dx of [-0.4, 0.4]) cylinder(pole, 0.1, 0.1, 0.15, dx, 4.92, 0, tones.trim);
    return pole;
  });
  for (const [x, z] of poles) add('power-pole', x, 0, z);
  for (let i = 0; i + 1 < poles.length; i++) {
    const [x, z] = poles[i], [x1, z1] = poles[i + 1];
    const dx = x1 - x, dz = z1 - z, length = Math.hypot(dx, dz);
    const asset = `wire-${i + 1}`;
    models.set(asset, () => {
      const group = new Group();
      const curve = new QuadraticBezierCurve3(new Vector3(-length / 2, 4.95, 0), new Vector3(0, 4.15, 0), new Vector3(length / 2, 4.95, 0));
      mesh(group, new TubeGeometry(curve, 16, 0.025, 3, false), tones.dark).castShadow = false;
      return group;
    });
    add(asset, (x + x1) / 2, 0, (z + z1) / 2, MathUtils.radToDeg(Math.atan2(-dz, dx)), false);
  }
  models.set('radio-mast', () => {
    const mast = new Group();
    beam(mast, [0, 0, 0], [0, 9.4, 0], 0.08, tones.dark);
    beam(mast, [0, 0.1, 0], [-2.2, 0.1, 1.8], 0.05, tones.metal);
    for (let y = 6; y < 9.4; y++) {
      const width = (9.8 - y) * 0.45;
      beam(mast, [-width, y, 0], [width, y, 0], 0.06, tones.metal);
    }
    return mast;
  });
  add('radio-mast', -13, 0, -13);
  models.set('camp-bench', () => {
    const bench = new Group();
    box(bench, 2.3, 0.2, 0.5, 0, 0.65, 0, materials.wood);
    for (const x of [-0.8, 0.8]) box(bench, 0.2, 0.6, 0.4, x, 0.3, 0, tones.dark);
    return bench;
  });
  add('camp-bench', 4.6, 0, 9);
  for (const [index, radius] of [0.42, 0.72, 1.03].entries()) {
    models.set(`foothill-${index + 1}`, () => {
      const group = new Group();
      const rock = mesh(group, new DodecahedronGeometry(radius, 0), tones.stone);
      rock.scale.set(1.4, 0.8, 1);
      return group;
    });
  }
  const rng = randomSeed(771);
  for (let i = 0; i < 60; i++) {
    const angle = rng() * Math.PI * 2, distance = 29 + rng() * 12, radius = 0.3 + rng() * 0.9;
    add(`foothill-${Math.min(3, Math.floor((radius - 0.3) / 0.3) + 1)}`,
      Math.cos(angle) * distance, -2.05 + radius * 0.3, Math.sin(angle) * distance,
      Math.round(MathUtils.radToDeg(rng() * 7) / 90) * 90);
  }
  const gate = definitions.find(({ role }) => role === 'gate');
  if (gate) {
    models.set('flagpole', () => {
      const group = new Group();
      box(group, 0.07, 5.5, 0.07, 4.1, 2.75, -1.5, tones.dark);
      return group;
    });
    add('flagpole', gate.x, 0, gate.z, gate.rotation);
  }
  return { objects, models };
}
