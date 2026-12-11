const radius = 0.29;
const cellSize = 0.5;
const footprints = {
  gate: [[-5.2, 0, 2.75, 2.6], [-3.5, 0, 0.84, 1.2], [3.5, 0, 0.84, 1.2], [4.1, -1.5, 0.2, 0.2]],
  fence: [[0, 0, 4.04, 0.34]],
  clinic: [[0, 0, 6.2, 5], [0, 2.92, 2.53, 1.08]],
  garage: [[0, -0.18, 7.16, 5.06], [-2.5, 3.19, 0.67, 0.7], [2.5, 3.19, 0.67, 0.7]],
  market: [[0, 0, 5.52, 4.18], [2.94, 1.48, 0.69, 0.71], [-1.96, 2.82, 0.68, 0.68]],
  shelter: [[0, 0, 5.74, 4.64], [0.82, 2.61, 1.60, 0.73]],
  watertower: [[0, 0, 4.04, 4.05]],
  watchtower: [[0, 0.2, 2.85, 3.25]],
  bus: [[0, 0, 3.16, 7.02]],
  well: [[0, 0, 3.80, 3.80]],
  campfire: [[0, 0, 1.55, 1.55]],
  generator: [[0, 0, 2.08, 1.30]],
  solar: [[0, 0, 3.12, 1.90]],
  crates: [[0.1, -0.1, 1.90, 1.43]],
  barrels: [[0, -0.10, 1.75, 1.30]],
  scrap: [[0, 0, 1.42, 1.25]],
  sign: [[0, 0, 0.21, 0.20]],
  lamp: [[0, 0, 0.50, 0.50]],
  cliff: [[0, 0, 5.40, 4.70]],
  rocks: [[0, 0, 2.08, 1.72]],
  cactus: [[0, 0, 0.80, 0.60]],
  'shade-shelter': [[-2.05, -1.49, 0.66, 0.66], [2.05, -1.49, 0.66, 0.66],
    [-2.05, 1.49, 0.66, 0.66], [2.05, 1.49, 0.66, 0.66], [0, -0.90, 3.0, 0.57]],
};

const offsets = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const size = 121, minX = -30, minZ = -24, rows = 119;
const index = (column, row) => row * size + column;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function createNavigation(objects, withinBounds, details = []) {
  const blockers = [...objects, ...details].flatMap(({ asset, x, z, rotation = 0, shapes = footprints[asset] }) => {
    const yaw = rotation * Math.PI / 180, cos = Math.cos(yaw), sin = Math.sin(yaw);
    return (shapes ?? []).map(([cx, cz, width, depth]) => ({ x, z, cos, sin, cx, cz, width, depth }));
  });
  function isClear(x, z) {
    if (!withinBounds(x, z, radius)) return false;
    return !blockers.some((obstacle) => {
      const dx = x - obstacle.x, dz = z - obstacle.z;
      if (Math.abs(dx) > 8 || Math.abs(dz) > 8) return false;
      const lx = dx * obstacle.cos - dz * obstacle.sin - obstacle.cx;
      const lz = dx * obstacle.sin + dz * obstacle.cos - obstacle.cz;
      const gapX = Math.max(0, Math.abs(lx) - obstacle.width / 2);
      const gapZ = Math.max(0, Math.abs(lz) - obstacle.depth / 2);
      return gapX * gapX + gapZ * gapZ < radius * radius;
    });
  }
  function canTraverse(from, to) {
    const steps = Math.max(1, Math.ceil(distance(from, to) / (cellSize / 3)));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (!isClear(from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t)) return false;
    }
    return true;
  }
  const cells = Array.from({ length: size * rows }, (_, id) => {
    const column = id % size, row = Math.floor(id / size);
    const x = minX + column * cellSize, z = minZ + row * cellSize;
    return isClear(x, z) ? { id, column, row, x, z } : null;
  });
  function closest(point, needsConnection = false) {
    let best = null, bestDistance = Infinity;
    for (const cell of cells) {
      if (!cell) continue;
      const d = distance(point, cell);
      if (d < bestDistance && (!needsConnection || canTraverse(point, cell))) {
        best = cell;
        bestDistance = d;
      }
    }
    return best;
  }
  function path(start, target) {
    if (canTraverse(start, target)) return [target];
    const first = closest(start, true), end = closest(target);
    if (!first || !end) return [];
    const cost = new Float64Array(cells.length).fill(Infinity);
    const parent = new Int32Array(cells.length).fill(-1);
    const queued = new Uint8Array(cells.length);
    const open = [first];
    cost[first.id] = 0;
    queued[first.id] = 1;
    let best = first;
    const score = (cell) => cost[cell.id] + distance(cell, end);
    while (open.length) {
      let head = 0;
      for (let i = 1; i < open.length; i++) if (score(open[i]) < score(open[head])) head = i;
      const [cell] = open.splice(head, 1);
      queued[cell.id] = 0;
      if (distance(cell, target) < distance(best, target)) best = cell;
      if (cell === end) { best = end; break; }
      for (const [dx, dz] of offsets) {
        const x = cell.column + dx, z = cell.row + dz;
        if (x < 0 || x >= size || z < 0 || z >= rows) continue;
        const next = cells[index(x, z)];
        if (!next) continue;
        const length = cost[cell.id] + cellSize * Math.hypot(dx, dz);
        if (length >= cost[next.id] || !canTraverse(cell, next)) continue;
        parent[next.id] = cell.id;
        cost[next.id] = length;
        if (!queued[next.id]) { queued[next.id] = 1; open.push(next); }
      }
    }
    const trail = [];
    for (let id = best.id; id !== -1; id = parent[id]) trail.push(cells[id]);
    trail.reverse();
    if (canTraverse(best, target)) trail.push(target);
    const waypoints = [];
    let from = start;
    for (let i = 0; i < trail.length;) {
      let j = trail.length - 1;
      while (j > i && !canTraverse(from, trail[j])) j--;
      from = trail[j];
      if (distance(from, waypoints.at(-1) ?? start) > 0.001) waypoints.push(from);
      i = j + 1;
    }
    return waypoints;
  }
  return { isClear, path };
}
