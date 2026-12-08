// 局部平面用 (u,v)，高程沿 +Y。toWorld 允许调用方旋转、平移自己的地形坐标。
import { ShapeUtils, Vector2 } from 'three';

const worldXZ = (u, v, height) => [u, height, v];

function topTriangle(kit, a, b, c) {
  kit.tri(a, b, c, [a[0], a[1]-1, a[2]]);
}

function checkPolygon(points, dimensions) {
  if (!Array.isArray(points) || points.length < 3 || points.some(p =>
    !Array.isArray(p) || p.length !== dimensions || !p.every(Number.isFinite))) {
    throw new RangeError('A footprint needs at least three finite points of the specified dimension');
  }
  let twiceArea = 0;
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i], [nx, ny] = points[(i + 1) % points.length];
    if (x === nx && y === ny) throw new RangeError('Consecutive footprint points must be distinct');
    twiceArea += x * ny - nx * y;
  }
  if (twiceArea === 0) throw new RangeError('A footprint needs a nonzero area');
}

// 距最近边的距离。内部为正，边界为零，支持顺时针和逆时针的简单凹多边形。
function signedDistance(x, y, polygon) {
  let inside = false, distance = Infinity;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[j], [bx, by] = polygon[i];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    distance = Math.min(distance, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    if ((ay > y) !== (by > y) && x < ax + dx * (y - ay) / dy) inside = !inside;
  }
  return inside ? distance : -distance;
}

// profile(bed, signedDistance, detail) 返回此层贡献的高度，detail 是可选的局部采样信息。
export function createBedHeight(beds, profile) {
  for (const bed of beds) checkPolygon(bed.edge, 2);
  return (u, v, detail) => {
    let height = 0;
    for (const bed of beds) height += profile(bed, signedDistance(u, v, bed.edge), detail);
    return height;
  };
}

// 在含端点的范围内取等距样本。kit 使用调用者当前的材质。
export function drawHeightField(kit, {
  heightAt, toWorld = worldXZ, bounds, step, offset = 0, clipBelow = -Infinity
}) {
  const [u0, u1, v0, v1] = bounds;
  if (bounds.length !== 4 || !bounds.every(Number.isFinite) || !(u0 < u1 && v0 < v1) || !Number.isFinite(step) || step <= 0) {
    throw new RangeError('A height field needs increasing finite bounds and a positive finite step');
  }
  const columns = Math.ceil((u1-u0)/step), rows = Math.ceil((v1-v0)/step);
  let previous;
  for (let j = 0; j <= rows; j++) {
    const v = Math.min(v0+j*step, v1);
    const row = [];
    for (let i = 0; i <= columns; i++) {
      const u = Math.min(u0+i*step, u1);
      row.push(toWorld(u, v, heightAt(u, v) + offset));
    }
    if (previous) for (let i = 1; i < row.length; i++) {
      const a = previous[i-1], b = previous[i], c = row[i], d = row[i-1];
      if (Math.max(a[1], b[1], c[1], d[1]) < clipBelow) continue;
      if (Math.abs(b[1] - d[1]) < Math.abs(a[1] - c[1])) {
        topTriangle(kit, a, d, b);
        topTriangle(kit, b, d, c);
      } else {
        topTriangle(kit, a, d, c);
        topTriangle(kit, a, c, b);
      }
    }
    previous = row;
  }
}

// 顶缘用局部 [du,dv,dh] 表示。剖面控制壁脚、内收层和凸唇的横向比例及垂直落差。
// faceReference 可指定 Kit 使用的体内参考点（世界坐标），以保留某件作品的面向选择。
export function drawRockLedge(kit, {
  at: [u, v, top], outline, heightAt, profile, materials,
  toWorld = worldXZ, faceReference, decorateWall
}) {
  checkPolygon(outline, 3);
  const {footScale, minDepth, embed, undercut, lip} = profile;
  if (![footScale, undercut.scale, lip.scale].every(n => Number.isFinite(n) && n > 0) ||
      ![minDepth, undercut.drop, lip.drop, embed].every(Number.isFinite) ||
      !(minDepth >= undercut.drop && undercut.drop >= lip.drop && lip.drop >= 0 && embed >= 0)) {
    throw new RangeError('Ledge rings need positive scales and ordered depths from the top');
  }
  const ring = (scale, drop) => outline.map(([du, dv, dh]) =>
    toWorld(u + du * scale, v + dv * scale, top + dh - drop));
  const rim = ring(1, 0), shelf = ring(lip.scale, lip.drop), neck = ring(undercut.scale, undercut.drop);
  const foot = outline.map(([du, dv, dh]) => {
    const x = u + du * footScale, y = v + dv * footScale;
    return toWorld(x, y, Math.min(top + dh - minDepth, heightAt(x, y)) - embed);
  });
  // 面向默认按每条边的内侧确定，凹口的两壁也会各自朝外。
  const footprint = rim.map(([x, , z]) => new Vector2(x, z));
  const winding = Math.sign(ShapeUtils.area(footprint));
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    const dx = rim[j][0] - rim[i][0], dz = rim[j][2] - rim[i][2];
    const side = (bottom, upper, material) => {
      const inside = faceReference ?? [
        (bottom[i][0] + upper[j][0]) / 2 - winding * dz,
        (bottom[i][1] + upper[j][1]) / 2,
        (bottom[i][2] + upper[j][2]) / 2 + winding * dx
      ];
      kit.m(material).quad(bottom[i], bottom[j], upper[j], upper[i], inside);
    };
    side(foot, neck, materials.wall);
    decorateWall?.(kit, {
      index: i, width: Math.hypot(outline[j][0]-outline[i][0], outline[j][1]-outline[i][1]),
      footA: foot[i], footB: foot[j], topA: neck[i], topB: neck[j]
    });
    side(neck, shelf, materials.bed);
    side(shelf, rim, materials.cap);
  }
  const plan = outline.map(([x, y]) => new Vector2(x, y));
  for (const [a, b, c] of ShapeUtils.triangulateShape(plan, [])) {
    topTriangle(kit.m(materials.cap), rim[a], rim[b], rim[c]);
  }
}
