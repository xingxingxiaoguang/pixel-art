// u 向画面右，v 是落在 y=0 地面上的纵深，h 是高度。各量均以原生像素为单位。
// 屏幕相对原点的投影为 [u, v-h]，可保留半像素，不替作者取整。
export const groundXZ = (u, v) => [v + u / 2, v - u / 2];
export const groundPoint = (u, v, h = 0) => [v + u / 2, h, v - u / 2];

// 以安装点为局部原点，局部单位为水平步长。angle 用弧度，grade 为沿 a 轴的升高率。
export function localBasis(u = 0, v = 0, h = 0, angle = 0, grade = 0) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (a, b, y = 0) => groundPoint(u + c*a - s*b, v + (s*a + c*b) / 2, h + y + grade*a);
}

// view 和 target 与管线使用同一左上角像素边缘约定，奇数画幅的中心向下取整。
export function framing([width, height], [tx, tz] = [0, 0], [panX, panY] = [0, 0]) {
  const x0 = Math.floor(width / 2) - (tx - tz) - Math.round(panX);
  const y0 = Math.floor(height / 2) - (tx + tz) / 2 + Math.round(panY);
  const project = ([x, y, z]) => [x0 + x - z, y0 + (x + z) / 2 - y];
  const at = ([sx, sy], height = 0) => groundPoint(sx - x0, sy - y0 + height, height);
  // 让未旋转的 Kit 局部锚点恰好落在屏幕给定位置，返回物体原点。
  function align(pixel, [x, y, z], baseHeight = 0) {
    const [a, , b] = at(pixel, baseHeight + y);
    return [a - x, baseHeight, b - z];
  }
  function bounds(points) {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const point of points) {
      const [x, y] = project(point);
      left = Math.min(x, left); top = Math.min(y, top);
      right = Math.max(x, right); bottom = Math.max(y, bottom);
    }
    return left === Infinity ? null : { left, top, right, bottom, width: right-left, height: bottom-top };
  }
  return { project, at, align, bounds };
}
