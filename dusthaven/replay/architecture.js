import { DodecahedronGeometry, Group, MathUtils, QuadraticBezierCurve3, TubeGeometry, Vector3 } from 'three';
import { beam, box, createAsset, cylinder, mesh } from '../src/scene/assets.js';
import { groundShape } from '../src/scene/land.js';
import { campBench, outlyingRocks, utilityPoles, utilityWireRadius } from '../src/scene/map.js';
import { materials, tones } from '../src/theme/materials.js';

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

export function terrainBoundary() {
  const points = groundShape().getPoints();
  if (points[0].equals(points.at(-1))) points.pop();
  return points.map(({ x, y }) => [x, y]);
}

export function surroundingsModels(definitions) {
  const objects = [], models = new Map();
  const add = (asset, x, y, z, rotation = 0, castsShadow = true) => {
    objects.push({ uid: `detail-${objects.length + 1}`, asset, x, y, z, rotation, castsShadow });
  };
  models.set('power-pole', () => {
    const pole = new Group();
    box(pole, 0.15, 5, 0.15, 0, 2.5, 0, materials.wood);
    box(pole, 1.15, 0.12, 0.14, 0, 4.8, 0, tones.dark);
    for (const dx of [-0.4, 0.4]) cylinder(pole, 0.1, 0.1, 0.15, dx, 4.92, 0, tones.trim);
    return pole;
  });
  for (const [x, z] of utilityPoles) add('power-pole', x, 0, z);
  for (let i = 0; i + 1 < utilityPoles.length; i++) {
    const [x, z] = utilityPoles[i], [x1, z1] = utilityPoles[i + 1];
    const dx = x1 - x, dz = z1 - z, length = Math.hypot(dx, dz);
    const asset = `wire-${i + 1}`;
    models.set(asset, () => {
      const group = new Group();
      const curve = new QuadraticBezierCurve3(new Vector3(-length / 2, 4.95, 0), new Vector3(0, 4.15, 0), new Vector3(length / 2, 4.95, 0));
      mesh(group, new TubeGeometry(curve, 16, utilityWireRadius, 3, false), tones.dark).castShadow = false;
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
  add('camp-bench', campBench[0], 0, campBench[1]);
  for (const [index, radius] of [0.42, 0.72, 1.03].entries()) {
    models.set(`foothill-${index + 1}`, () => {
      const group = new Group();
      const rock = mesh(group, new DodecahedronGeometry(radius, 0), tones.stone);
      rock.scale.set(1.4, 0.8, 1);
      return group;
    });
  }
  for (const { x, z, radius, yaw } of outlyingRocks()) {
    const asset = `foothill-${Math.min(3, Math.floor((radius - 0.3) / 0.3) + 1)}`;
    add(asset, x, radius * 0.3, z, Math.round(MathUtils.radToDeg(yaw) / 90) * 90);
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
