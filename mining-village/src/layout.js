// 矿村总平面：所有坐标都是「地面像素」，原点在画面中心附近。
// 屏幕位置换算（规划用）：sx = 236 + x − z，sy = 37 + (x + z)/2 − y
//   +x → 屏幕右下，+z → 屏幕左下，−z → 右上（远），−x → 左上（远）
// 板块：右上矿山台地（洞口/斜坡/栈桥）→ 中右选矿楼+井架 → 右下料场 → 左下村子 → 左侧远山。

export const L = {
  // ── 矿山台地 ──
  bench: { x0: 20, z0: -112, x1: 232, z1: -10, y: 18 },     // 顶面 y=18，+z 岩壁面在 z=-10
  knoll: { cx: 125, cz: -56, rx: 26, ry: 26, rz: 20 },       // 洞口上方的岩包（从台地顶面起算；前缘在 z≈-36..-42）
  knoll2: { cx: 200, cz: -62, rx: 18, ry: 13, rz: 15 },     // 台地右后方的第二块露头
  portal: { x: 119, z: -31, w: 12, h: 11 },                 // 洞口：x 119..131，底在台地顶面
  powderHouse: { x: 46, z: -72, w: 12, d: 10 },             // 台地左：火药库（小石屋）

  // ── 轨道 ──
  track: {
    x: 125,                               // 主线中心 x
    yardZ0: -31, yardZ1: -10, y: 18,      // 洞口 → 台地边（平）
    inclineZ0: -10, inclineZ1: 25, yTop: 18, yBot: 10,   // 斜坡
    trestleZ0: 25, trestleZ1: 58,         // 栈桥（平，y=10），尽头是选矿楼的矿仓
    siding: { z: 82, x0: 142, x1: 290 },  // 选矿楼 → 料场（地面）
    shaft: { x: 186, z0: 24, z1: 82 },    // 井口 → 接入料场线
    halfGauge: 2,                         // 轨距一半
  },
  inclineY(z) {
    const t = L.track;
    const u = Math.min(1, Math.max(0, (z - t.inclineZ0) / (t.inclineZ1 - t.inclineZ0)));
    return t.yTop + (t.yBot - t.yTop) * u;
  },

  // ── 工业建筑 ──
  breaker: { x0: 110, z0: 55, x1: 140, z1: 82, wallH: 24, roofH: 6, chimney: { x: 135, z: 56, w: 3.5, top: 40 } },
  winch:   { x0: 152, z0: 14, x1: 174, z1: 34, wallH: 13, roofH: 5 },
  shaft:   { cx: 186, cz: 8, h: 38, spread: 7, top: 2.5, sheaveY: 40 },
  waterTower: { x: -6, z: 150, legH: 22, tankR: 6, tankH: 8 },
  forge:   { x: 176, z: 96, w: 18, d: 14, wallH: 11 },
  shed:    { x: 244, z: 96, w: 28, d: 20 },

  // ── 村子 ──
  roadA: { x0: 12, x1: 22, z0: 14, z1: 250 },      // 主街（沿 z）
  roadB: { z0: 150, z1: 160, x0: 20, x1: 142 },    // 横街（沿 x），尽头是料场大门
  bunkhouse: { x: 30, z: 90, w: 44, d: 22, wallH: 13, roofH: 7 },
  store:     { x: 34, z: 124, w: 26, d: 20, wallH: 12, roofH: 6 },
  cabin1:    { x: 68, z: 126, w: 20, d: 18, wallH: 10, roofH: 5 },
  cabin2:    { x: 40, z: 172, w: 22, d: 18, wallH: 10, roofH: 5 },
  cabinFar:  { x: -34, z: 58, w: 22, d: 18, wallH: 10, roofH: 5 },

  // ── 料场 ──
  yard: { x0: 130, z0: 95, x1: 300, z1: 172 },
  yardFence: { x: 140, z0: 100, z1: 150, gate: [115, 125] },    // 村 | 料场
  frontFence: { z: 172, x0: 130, x1: 240 },
  orePiles: [ { x: 150, z: 100, r: 7 }, { x: 166, z: 112, r: 5 }, { x: 215, z: 104, r: 6.5 } ],
  coalPile: { x: 150, z: 64, r: 5 },
  parkedCarts: [ { x: 160, z: 82 }, { x: 200, z: 82 }, { x: 240, z: 82 } ],

  // ── 左侧远山（雾中）──
  hill: { x0: -168, z0: -20, x1: -78, z1: 140, lower: 22, upper: 40, upperX1: -100 },

  // ── 散点 ──
  lanterns: [ [16, 148], [24, 100], [24, 200], [136, 90], [112, -14, 18], [105, 84] ],
  workers: [ { x: 200, z: 87 }, { x: 112, z: 90 }, { x: 17, z: 170 }, { x: 52, z: 150 } ],
  pines: [
    // 左山顶（两级台地）
    { x: -120, z: 20, y: 22 }, { x: -100, z: 60, y: 22 }, { x: -140, z: 80, y: 22 }, { x: -90, z: 10, y: 22 },
    { x: -130, z: 40, y: 40, big: true }, { x: -110, z: 100, y: 40, big: true }, { x: -150, z: 60, y: 40, big: true },
    // 左山下
    { x: -50, z: 90 }, { x: -62, z: 122 }, { x: -44, z: 30 }, { x: -56, z: 148, big: true },
    // 台地顶
    { x: 40, z: -80, y: 18 }, { x: 55, z: -50, y: 18, big: true }, { x: 30, z: -30, y: 18 },
    { x: 200, z: -30, y: 18 }, { x: 225, z: -60, y: 18, big: true }, { x: 175, z: -95, y: 18 },
    { x: 80, z: -100, y: 18, big: true }, { x: 150, z: -100, y: 18 },
    // 左下前景
    { x: 15, z: 230, big: true }, { x: 4, z: 256, big: true }, { x: 30, z: 248, big: true }, { x: 36, z: 262, big: true },
    { x: 168, z: 246, big: true },
    // 远岭顶
    { x: -44, z: -36, y: 32, big: true }, { x: -26, z: -46, y: 32 }, { x: 10, z: -26, y: 20 }, { x: -70, z: -24, y: 20, big: true }, { x: 18, z: -40, y: 20 },
    // 屋后 / 右缘
    { x: 82, z: 92 }, { x: -22, z: 160 }, { x: 282, z: 60, big: true }, { x: 300, z: 110, big: true },
  ],
};
