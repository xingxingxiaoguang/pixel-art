// 两断面之间逐带连接。绘制与落点查询使用同一条三角形对角线，
// 四角不共面时，道具也能贴住实际渲染的坡面。
export function sectionSurface(profiles) {
  const count = profiles[0]?.length;
  if (profiles.length < 2 || !(count >= 2) || profiles.some((p) => p.length !== count)) {
    throw new Error('Provide at least two profiles with the same number of points');
  }
  const faces = [];
  for (let s = 1; s < profiles.length; s++) {
    for (let band = 0; band < count - 1; band++) {
      const [a, d] = profiles[s - 1].slice(band, band + 2);
      const [b, c] = profiles[s].slice(band, band + 2);
      faces.push({ band, a, b, c }, { band, a, b: c, c: d });
    }
  }
  return {
    paint(kit, materials) {
      if (materials.length !== count - 1) throw new Error('Each surface band needs a material');
      for (const { band, a, b, c } of faces) kit.m(materials[band]).tri(a, b, c, [a[0], a[1] - 1, a[2]]);
    },
    heightAt(x, z) {
      for (const { a, b, c } of faces) {
        const bx = b[0] - a[0],
          bz = b[2] - a[2],
          cx = c[0] - a[0],
          cz = c[2] - a[2];
        const det = bx * cz - bz * cx;
        if (Math.abs(det) < 1e-8) continue;
        const u = ((x - a[0]) * cz - (z - a[2]) * cx) / det;
        const v = (bx * (z - a[2]) - bz * (x - a[0])) / det;
        if (u >= -1e-8 && v >= -1e-8 && u + v <= 1 + 1e-8)
          return a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]);
      }
      return null;
    },
  };
}
