// 同一组船体剖面，船台上露出肋骨，泊位上的工作船装上甲板、舱室与吊索。
import { F_NOLINE } from '../core/kit.js';
import { M } from '../theme/palette.js';

function hull(k, x, z, keel, scale, open) {
  // 纵向位置、半宽、舷缘抬高量。首尾上翘，船底向龙骨收拢。
  const sections = [
    [-29, 1, 4],
    [-23, 6, 2],
    [-12, 8.4, 0.4],
    [6, 8.8, 0],
    [20, 7.4, 0.8],
    [27, 5.3, 2],
  ];
  const p = ([along, half, sheer], side, beam, h) => [
    x + along * scale,
    keel + (h + sheer) * scale,
    z + side * half * beam * scale,
  ];
  const ref = [x, keel + 4 * scale, z];
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1],
      b = sections[i];
    for (const side of [-1, 1]) {
      const tiers = [
        [0.26, 0, M.oxide],
        [0.72, 2.5, open ? M.timber : M.enamel],
        [1, 7.2, open ? M.beam : M.paper],
        [1.04, 8.5, M.timber],
      ];
      for (let j = 1; j < tiers.length; j++) {
        const [w0, y0, m] = tiers[j - 1],
          [w1, y1] = tiers[j];
        k.m(m).quad(p(a, side, w0, y0), p(b, side, w0, y0), p(b, side, w1, y1), p(a, side, w1, y1), ref);
      }
      if (open) {
        // 舷板内侧也有可见面；逆向绕序使远舷内壁在离屏颜色和 ID 趟一致可见。
        k.m(M.timber).quad(
          p(a, side, 0.99, 8),
          p(b, side, 0.99, 8),
          p(b, side, 0.31, 1),
          p(a, side, 0.31, 1),
          [x, keel + 5 * scale, z + side * 20 * scale]
        );
        k.ribbon(p(a, side, 0.3, 1), p(a, side, 0.98, 8.4), 1.6, M.sand);
      }
    }
    const beam = open ? 0.48 : 1,
      h = open ? 2.5 : 8;
    k.m(open ? M.beam : M.sand).quad(
      p(a, -1, beam, h),
      p(b, -1, beam, h),
      p(b, 1, beam, h),
      p(a, 1, beam, h),
      [x, keel - scale, z]
    );
  }
  for (const station of [sections[0], sections.at(-1)]) {
    k.m(open ? M.timber : M.enamel).quad(
      p(station, -1, 1, 8),
      p(station, 1, 1, 8),
      p(station, 1, 0.26, 0),
      p(station, -1, 0.26, 0),
      ref
    );
  }
}

export function slipway(k) {
  const x = -93,
    z = -28;
  // 船底有留空的工位，枕木与斜撑的顶端都抵住船腹。
  for (const dx of [-15, 1, 16]) {
    k.box(x + dx - 2, z - 11, 4, 22, 15.2, 2.4, M.beam);
    k.box(x + dx - 1.8, z - 2, 3.6, 4, 17.6, 3.7, M.timber);
    for (const side of [-1, 1])
      k.ribbon([x + dx, 17.4, z + side * 10], [x + dx, 25, z + side * 6], 2, M.timber);
  }
  hull(k, x, z, 21, 1, true);
  k.ladder(x + 13, z + 8.6, 15.2, 31, 4, M.beam, { step: 3.2, rung: M.timber });
  for (const dx of [-19, -7, 4, 14]) k.box(x + dx, z - 4, 1.7, 8, 26, 1.1, M.sand);
}

export function workBoat(k, x, z) {
  hull(k, x, z, -0.9, 1.13, false);
  k.box(x + 4, z - 6, 15, 12, 8.8, 8, M.paper);
  k.box(x + 2.8, z - 7, 18, 14, 16.8, 1.8, M.enamel);
  for (const dx of [5.5, 10.5, 15.5]) k.box(x + dx, z + 6, 3.1, 0.5, 12.4, 3, M.glass);
  k.box(x + 19, z - 3.8, 0.5, 7.6, 12.4, 3, M.navy);
  k.cyl(x + 14, z - 3, 1.5, 18.5, 6, 6, M.oxide);
  k.cyl(x + 14, z - 3, 1.6, 23.2, 1.3, 6, M.beam);
  k.box(x - 19, z - 4.5, 10, 9, 8.7, 2, M.timber);
  const mast = [x - 5, 46, z];
  k.cyl(x - 5, z, 1.35, 8.6, 37.4, 6, M.timber, 0.7);
  k.ribbon([x - 5, 18, z], [x - 24, 30, z + 2], 2.3, M.enamel);
  k.f(F_NOLINE);
  k.ribbon(mast, [x - 24, 30, z + 2], 1, M.rope);
  k.ribbon(mast, [x + 24, 11, z + 5], 1, M.rope);
  k.ribbon(mast, [x - 29, 12, z], 1, M.rope);
  k.ribbon([mast[0], 46, z], [mast[0], 53, z], 1, M.navy);
  k.ribbon([x - 24, 30, z + 2], [x - 24, 13, z + 2], 1, M.beam);
  k.f(0);
}

export function eastBerth(k, quayZ) {
  // 靠岸走道接到旧栈桥外端；水面上留出能读清系泊绳的间隙。
  for (let x = 34; x < 109; x += 15) {
    k.box(x, quayZ + 35, 15, 8, 4.8, 2.8, M.beam);
    k.box(x, quayZ + 34.6, 14.7, 9, 7.6, 0.7, M.timber);
    k.cyl(x + 3, quayZ + 41, 1.4, -1.5, 12.7, 7, M.beam);
    k.cyl(x + 3, quayZ + 41, 1.55, 10.6, 1.2, 7, M.paper);
  }
  workBoat(k, 75, quayZ + 61);
  k.f(F_NOLINE);
  k.cable([45, 11.8, quayZ + 61], [52, 11.3, quayZ + 41], { sag: 4, material: M.rope });
  k.cable([103, 11, quayZ + 57], [97, 11.3, quayZ + 41], { sag: 3, material: M.rope });
  k.f(0);
}

export function derrick(k) {
  const x = -125,
    z = -16,
    head = [-97, 69, -27],
    foot = [x, 22, z];
  k.box(x - 4, z - 4, 8, 8, 15.2, 2, M.gravel);
  k.cyl(x, z, 2.7, 17, 36, 8, M.enamel, 1.7);
  k.cyl(x, z, 3.6, 20, 3.6, 8, M.navy);
  k.ribbon(foot, head, 3.6, M.enamel);
  k.ribbon([x - 2.5, 25, z], [head[0] - 2, head[1], head[2]], 1.5, M.navy);
  k.cylZ(z - 3.8, z + 3.8, x, 21, 2.8, 8, M.beam);
  k.f(F_NOLINE);
  k.ribbon([x, 53, z], head, 1, M.rope);
  k.ribbon([x, 53, z], [x - 12, 16, z - 9], 1, M.rope);
  k.ribbon(head, [head[0], 39, head[2]], 1, M.navy);
  k.f(0);
  k.cylZ(head[2] - 1, head[2] + 1, head[0], head[1], 1.8, 8, M.oxide);
  k.box(head[0] - 1.3, head[2] - 1, 2.6, 2, 36.7, 2.5, M.beam);
  k.ribbon([head[0], 37, head[2]], [head[0] - 5, 33, head[2]], 1, M.rope);
  k.ribbon([head[0], 37, head[2]], [head[0] + 5, 33, head[2]], 1, M.rope);
  k.cylX(head[0] - 8, head[0] + 8, 32.5, head[2], 1.2, 6, M.timber);
}

// 三根供电杆之间的实接点兼作电缆端点。支撑杆有圆柱体积，细线按投影宽度生成。
export function powerLine(k) {
  const poles = [
    [-137, 51, -53],
    [-67, 61, -83],
    [35, 57, -93],
  ];
  for (const [x, top, z] of poles) {
    k.cyl(x, z, 1.8, 15, top - 15, 6, M.timber, 0.85);
    k.box(x - 4.5, z - 0.8, 9, 1.6, top - 2, 1.4, M.beam);
    for (const dx of [-3.2, 3.2]) k.cyl(x + dx, z, 0.85, top - 1, 2.4, 6, M.paper);
  }
  k.f(F_NOLINE);
  for (let i = 1; i < poles.length; i++) {
    const tip = ([x, y, z], dx) => [x + dx, y + 1.3, z];
    for (const [dx, sag] of [
      [-3.2, 9],
      [3.2, 7],
    ])
      k.cable(tip(poles[i - 1], dx), tip(poles[i], dx), { sag, material: M.navy });
  }
  k.f(0);
}

// 外锚地的帆船把大块布色放在前景。帆用数条有弧度的裁片共边，
// 桁杆、前支索和后支索另走线宽通道，因此浅布与天空都能透过索具。
export function gaffCutter(k, x, z) {
  hull(k, x, z, -0.6, 1.12, false);
  k.box(x - 15, z - 4, 12, 8, 8.7, 2.4, M.enamel);
  k.box(x + 12, z - 3, 8, 6, 8.8, 1.6, M.timber);
  k.cyl(x + 5, z, 1.55, 8.7, 50.5, 7, M.timber, 0.8);
  const peak = [x - 15, 61, z + 2],
    throat = [x + 4, 46, z];
  const clew = [x - 24, 17, z + 6],
    tack = [x + 4, 17, z];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const panel = (end, root, t) => {
    const p = mix(end, root, t);
    p[2] += 2.8 * Math.sin(Math.PI * t);
    return p;
  };
  for (let i = 0; i < 5; i++) {
    const a = i / 5,
      b = (i + 1) / 5;
    k.m([M.oxide, M.tile, M.tile, M.paint, M.tile][i]).quad(
      panel(peak, throat, a),
      panel(peak, throat, b),
      panel(clew, tack, b),
      panel(clew, tack, a),
      [x, 22, z - 2]
    );
  }
  k.ribbon(peak, throat, 1.7, M.timber);
  k.ribbon(clew, tack, 2.1, M.beam);
  const masthead = [x + 5, 59, z],
    bowsprit = [x + 37, 13, z];
  k.ribbon([x + 23, 10, z], bowsprit, 2.1, M.timber);
  k.m(M.paper).tri([x + 7.5, 50, z], [x + 32, 15, z], [x + 10, 18, z + 1.5], [x, 10, z - 2]);
  k.f(F_NOLINE);
  k.ribbon(masthead, bowsprit, 1, M.rope);
  k.ribbon(masthead, peak, 1, M.rope);
  k.ribbon(masthead, [x - 26, 11, z + 4], 1, M.rope);
  k.ribbon([x + 5, 42, z], [x + 11, 9, z + 8], 1, M.rope);
  const buoy = [x + 43, 2.5, z - 14];
  k.cable([x + 28, 10.5, z + 1], buoy, { sag: 2.2, material: M.rope });
  k.f(0).cyl(buoy[0], buoy[2], 2.4, 0, 2.9, 7, M.oxide, 1.4);
}
