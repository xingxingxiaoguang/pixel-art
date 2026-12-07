// 建筑：主厂房（锯齿天窗）、锅炉房与砖烟囱、水泥料仓、冷却塔、仓库月台、门房、围墙、管廊、铁路、灯塔
import { M } from './palette.js';
import { L } from './layout.js';
import { F_NOLINE } from './kit.js';

export function buildBuildings(k, deco) {
  const out = { smoke: [], steam: [], glows: [], flickers: [], bounds: [] };

  // ════════════════ 主厂房 ════════════════
  {
    const h = L.hall, w = h.x1 - h.x0, d = h.z1 - h.z0;
    k.group(g => {
      // 基座 + 墙
      g.m(M.concreteDark).box(h.x0 - 2, h.z0 - 2, w + 4, d + 4, 0, 3, M.concreteDark);
      g.m(M.concreteWall).box(h.x0, h.z0, w, d, 3, h.wallH - 3, M.concreteWall);
      // 砖砌墙裙
      g.m(M.brickSoot).box(h.x0 - 0.3, h.z0 - 0.3, w + 0.6, d + 0.6, 3, 9, M.brickSoot);
      // 壁柱（+z 面与 +x 面）
      for (let x = h.x0 + 4; x < h.x1 - 2; x += 20) g.m(M.concreteWallB).box(x, h.z1 - 1, 2.2, 1.4, 0, h.wallH, M.concreteWallB);
      for (let z = h.z0 + 8; z < h.z1 - 4; z += 22) g.m(M.concreteWallB).box(h.x1 - 1, z, 1.4, 2.2, 0, h.wallH, M.concreteWallB);

      // +z 墙：两层高窗（部分亮着，部分碎了）
      const lit = [1, 4];
      L.hallWindows.forEach((x, i) => {
        const broken = i === 2 || i === 6;
        const m = lit.includes(i) ? M.windowLit : M.glassDark;
        g.m(broken ? M.dark : m).box(x, h.z1 - 0.45, 8, 0.9, 15, 8, broken ? M.dark : m);
        g.m(broken ? M.dark : m).box(x, h.z1 - 0.45, 8, 0.9, 25, 6, broken ? M.dark : m);
        if (broken) {
          g.m(M.plank).box(x + 0.5, h.z1 - 0.7, 7.4, 0.8, 18.5, 1.2, M.plank);
          g.m(M.plankB).box(x + 0.5, h.z1 - 0.7, 7.4, 0.8, 22.2, 1.0, M.plankB);
        }
        // 窗框
        g.m(M.ironDark).box(x - 0.4, h.z1 - 0.6, 0.7, 1.1, 15, 8, M.ironDark);
        g.m(M.ironDark).box(x + 7.7, h.z1 - 0.6, 0.7, 1.1, 15, 8, M.ironDark);
        g.m(M.ironDark).box(x, h.z1 - 0.6, 8, 1.1, 22.4, 0.7, M.ironDark);
      });
      // +x 山墙：两列窄窗
      for (const z of [h.z0 + 10, h.z0 + 44]) {
        g.m(M.glassDark).box(h.x1 - 0.4, z, 0.9, 6, 14, 8, M.glassDark);
        g.m(M.glassDark).box(h.x1 - 0.4, z, 0.9, 6, 24, 6, M.glassDark);
      }

      // 窗下的雨痕
      L.hallWindows.forEach((x, i) => {
        if (i % 2) return;
        for (const [dx, hh] of [[2, 7], [5, 4]]) k.m(M.soot).box(x + dx, h.z1 - 0.2, 0.7, 0.5, 8, hh, M.soot);
      });

      // 卷帘门 + 警示框
      const dr = L.hallDoor;
      g.m(M.ironDark).box(dr.x0, h.z1 - 0.5, dr.x1 - dr.x0, 1, 0.5, dr.h, M.ironDark);
      for (let y = 2; y < dr.h; y += 2.2) g.m(M.rust).box(dr.x0 + 0.8, h.z1 - 0.75, dr.x1 - dr.x0 - 1.6, 0.6, y, 0.6, M.rust);
      g.m(M.hazard).box(dr.x0 - 2, h.z1 - 0.8, 1.8, 1.2, 0, dr.h + 2, M.hazard);
      g.m(M.hazard).box(dr.x1 + 0.2, h.z1 - 0.8, 1.8, 1.2, 0, dr.h + 2, M.hazard);
      g.m(M.hazard).box(dr.x0 - 2, h.z1 - 0.8, dr.x1 - dr.x0 + 4, 1.2, dr.h + 0.2, 1.8, M.hazard);
      g.m(M.dark).box(dr.x0 + 3, h.z1 - 0.7, dr.x1 - dr.x0 - 6, 0.7, dr.h - 8, 7, M.dark);

      // 锯齿天窗：四齿，斜面朝 -z 抬起，竖向玻璃朝向镜头（+z 端）；几块玻璃透出厂房里的暖光
      const teeth = 3, td = d / teeth, th = 14, gh = 6.2;
      const paneLit = (i, x) => (i === 1 && x > -84 && x < -62) || (i === 2 && x > -126 && x < -108);
      for (let i = 0; i < teeth; i++) {
        const za = h.z0 + i * td, zb = za + td;
        g.m(i % 2 ? M.tinRoofB : M.tinRoof).shed(h.x0, za, w, td - 0.4, h.wallH, 0, 0, th, th);
        // 竖向玻璃带 + 窗间柱
        for (let x = h.x0 + 2; x < h.x1 - 2; x += 12) {
          const on = paneLit(i, x);
          g.m(on ? M.windowLit : (i % 2 ? M.glass : M.glassDark)).box(x, zb - 1.3, 9.4, 1.0, h.wallH + 0.2, gh, on ? M.windowLit : M.glassDark);
          g.m(M.ironDark).box(x - 0.6, zb - 1.7, 0.9, 1.6, h.wallH, gh + 1.1, M.ironDark);
        }
        // 玻璃上沿封板 + 齿尖挡板
        g.m(M.ironDark).box(h.x0, zb - 1.6, w, 1.6, h.wallH + gh, 1.0, M.ironDark);
        g.m(M.steelPanel).box(h.x0, zb - 1.7, w, 1.8, h.wallH + gh + 1, th - gh - 1.4, M.steelPanel);
        // 齿端的山墙三角（+x 面可见）
        g.m(M.concreteWall).tri([h.x1 - 0.6, h.wallH, za], [h.x1 - 0.6, h.wallH, zb], [h.x1 - 0.6, h.wallH + th, zb], [h.x1 - 12, h.wallH, zb]);
        g.m(M.concreteWallB).tri([h.x0 + 0.6, h.wallH, za], [h.x0 + 0.6, h.wallH, zb], [h.x0 + 0.6, h.wallH + th, zb], [h.x0 + 12, h.wallH, zb]);
      }
      // 檐口封板 + 前排雨檐
      g.m(M.steelPanel).box(h.x0 - 0.5, h.z0 - 0.5, w + 1, 0.9, h.wallH - 1, 1.4, M.steelPanel);
      g.m(M.steelPanel).box(h.x0 - 0.5, h.z1 - 0.4, w + 1, 0.9, h.wallH - 1, 1.4, M.steelPanel);
      g.m(M.rust).box(h.x0 + 6, h.z0 + 9, 9, 0.5, h.wallH + 3, 3, M.rust);
      g.m(M.rust).box(h.x0 + 54, h.z0 + 26, 14, 0.5, h.wallH + 2, 2.4, M.rustB);
      // 屋面上的煤烟与雨水锈迹（贴着坡面，斜向拖开）
      for (const [sx, sz, ww, dd, m] of [[70, -8, 3, 16, M.soot], [74, -4, 2, 12, M.soot], [30, 4, 2.5, 14, M.rustDark], [96, -2, 2, 18, M.rustB]]) {
        g.m(m).box(h.x0 + sx, h.z0 + sz, ww, dd, h.wallH + 1.2, 0.5, m);
        g.m(m).box(h.x0 + sx + 0.6, h.z0 + sz + 1, ww, dd, h.wallH + 2.6, 0.5, m);
        g.m(m).box(h.x0 + sx + 1.2, h.z0 + sz + 2, ww, dd, h.wallH + 4, 0.5, m);
      }
      // 屋顶通风器
      for (const [vx, vh] of [[16, 4], [58, 5]]) {
        g.m(M.iron).cyl(h.x0 + vx, h.z0 + 10, 1.6, h.wallH + 1, vh, 8, M.iron, 1.2);
        g.m(M.ironDark).cyl(h.x0 + vx, h.z0 + 10, 2.2, h.wallH + 1 + vh, 0.8, 8, M.ironDark, 2.2);
      }

      // 外墙上的锈迹与破损贴片
      g.m(M.rust).box(h.x0 + 12, h.z1 - 0.4, 6, 0.6, 6, 5, M.rust);
      g.m(M.rustB).box(h.x0 + 56, h.z1 - 0.4, 3, 0.6, 4, 8, M.rustB);
      g.m(M.soot).box(h.x0 + 30, h.z1 - 0.4, 10, 0.6, h.wallH - 7, 6, M.soot);
    });
    // 檐下的灯（暖黄，坏了一半）
    for (const x of [-132, -108, -66]) out.glows.push([x, 30.5, h.z1 + 0.8]);
  }

  // ════════════════ 锅炉房 + 烟囱 ════════════════
  {
    const b = L.boiler, w = b.x1 - b.x0, d = b.z1 - b.z0;
    k.group(g => {
      g.m(M.concreteDark).box(b.x0 - 1, b.z0 - 1, w + 2, d + 2, 0, 3, M.concreteDark);
      g.m(M.brick).box(b.x0, b.z0, w, d, 3, b.h - 3, M.brick);
      g.m(M.brickSoot).box(b.x0, b.z0, w, d, b.h - 4, 4, M.brickSoot);
      g.m(M.tinRoof).gable(b.x0 - 1, b.z0 - 1, w + 2, d + 2, b.h, b.roofH, 'x', M.tinRoof, M.tinRoofB);
      // 门与窗
      g.m(M.ironDark).box(b.x0 + 24, b.z1 - 0.4, 7, 0.8, 0, 11, M.ironDark);
      g.m(M.ironDark).box(b.x0 + 6, b.z1 - 0.4, 5, 0.8, 8, 5, M.ironDark);
      g.m(M.forge).box(b.x0 + 6.6, b.z1 - 0.75, 3.8, 0.5, 8.6, 3.8, M.forge);   // 炉火透出的窗
      // 屋顶通风帽
      g.m(M.rust).cyl(b.x0 + 10, b.z0 + 10, 2.2, b.h + b.roofH, 4, 8, M.rust, 1.6);
    });

    // 砖烟囱：分五段收分，铁箍 + 梯子 + 顶帽
    const ch = L.chimney;
    k.group(g => {
      let r = ch.r, y = 0;
      const segs = 5, hs = ch.h / segs;
      for (let i = 0; i < segs; i++) {
        const r2 = ch.r + (ch.top - ch.r) * ((i + 1) / segs);
        g.m(i % 2 ? M.brickSoot : M.brick).cyl(ch.x, ch.z, r - 0.001, y, hs, 10, i % 2 ? M.brickSoot : M.brick, r2);
        y += hs; r = r2;
      }
      for (let i = 0; i < segs; i++) g.m(M.ironDark).cyl(ch.x, ch.z, ch.r + (ch.top - ch.r) * (i / segs) + 0.4, i * hs, 1.2, 10, M.ironDark, ch.r + (ch.top - ch.r) * (i / segs) + 0.2);
      // 顶帽（外张）
      g.m(M.soot).cyl(ch.x, ch.z, ch.top, ch.h, 3, 10, M.soot, ch.top + 1.6);
      g.m(M.dark).cyl(ch.x, ch.z, ch.top + 0.2, ch.h + 2, 2.2, 10, M.dark, ch.top + 0.2);
      // 检修梯（+x 面）
      g.f(F_NOLINE).m(M.ironDark);
      g.strut([ch.x + ch.r - 0.4, 2, ch.z - 2.2], [ch.x + ch.top - 0.2, ch.h - 2, ch.z - 2.2], 0.6, M.ironDark);
      g.strut([ch.x + ch.r - 0.4, 2, ch.z + 1.8], [ch.x + ch.top - 0.2, ch.h - 2, ch.z + 1.8], 0.6, M.ironDark);
      for (let y2 = 3; y2 < ch.h - 2; y2 += 4) g.m(M.ironDark).box(ch.x + ch.r - 0.4, ch.z - 2.2, 0.5, 4, y2, 0.5, M.ironDark);
      g.f(0);
    });
    out.smoke.push([ch.x + 1, ch.h + 5, ch.z + 1, 1.0]);
    out.glows.push([b.x0 + 8.5, 10, b.z1 + 0.9]);
  }

  // ════════════════ 料仓 + 输送廊 ════════════════
  {
    k.group(g => {
      const s0 = L.silos[0], s1 = L.silos[2];
      g.m(M.concreteDark).box(s0.x - 14, s0.z - 14, (s1.x - s0.x) + 28, (s1.z - s0.z) + 28, 0, 4, M.concreteDark);
      for (const s of L.silos) {
        g.m(M.concreteB).cyl(s.x, s.z, s.r, 4, s.h, 12, M.concreteB);
        for (let y = 10; y < s.h; y += 10) g.m(M.concreteDark).cyl(s.x, s.z, s.r + 0.5, 4 + y, 1.3, 12, M.concreteDark);
        // 锥顶 + 顶帽
        g.m(M.concreteB).cyl(s.x, s.z, s.r, 4 + s.h, 7, 12, M.concreteB, 2.4);
        g.m(M.ironDark).cyl(s.x, s.z, 2.6, 4 + s.h + 6.5, 1.6, 8, M.ironDark, 2.2);
        // 筒身上的梯子
        g.f(F_NOLINE).m(M.ironDark);
        g.strut([s.x + s.r - 0.5, 4, s.z + 2], [s.x + 2.2, 4 + s.h - 1, s.z + 2], 0.5, M.ironDark);
        g.f(0);
        // 出料管
        g.m(M.rustDark).cyl(s.x, s.z + s.r - 2, 1.2, 0, 6, 6, M.rustDark);
        // 锈水从环缝往下淌
        for (let j = 0; j < 4; j++) {
          const a = 0.4 + j * 1.5, rr = s.r + 0.2;
          g.m(j % 2 ? M.rustDark : M.soot).box(s.x + Math.cos(a) * rr, s.z + Math.sin(a) * rr, 0.7, 0.7, 8 + j * 2, 3 + j, M.rustDark);
        }
        // 锥顶下沿的檐口
        g.m(M.concreteDark).cyl(s.x, s.z, s.r + 0.25, 4 + s.h, 0.7, 12, M.concreteDark);
      }
      // 筒仓之间的人行天桥
      for (let i = 0; i < L.silos.length - 1; i++) {
        const a = L.silos[i], b = L.silos[i + 1];
        g.m(M.steelB).box(Math.min(a.x, b.x) + 2, a.z + 2, Math.abs(b.x - a.x), 2.4, 30, 1.2, M.steelB);
        g.f(F_NOLINE).m(M.ironDark);
        g.box(Math.min(a.x, b.x) + 2, a.z + 1.9, Math.abs(b.x - a.x), 0.5, 33, 0.5, M.ironDark);
        g.box(Math.min(a.x, b.x) + 2, a.z + 4.4, Math.abs(b.x - a.x), 0.5, 33, 0.5, M.ironDark);
        g.f(0);
      }
      // 输送廊：从料仓顶斜下到厂房，带支腿
      const c = L.conveyor;
      const A = c.from, B = c.to;
      g.m(M.tinRoof).strut(A, B, c.w, M.tinRoof);
      g.m(M.rustDark).strut([A[0], A[1] + c.w, A[2]], [B[0], B[1] + c.w, B[2]], 1.2, M.rustDark);
      for (const t of [0.18, 0.42, 0.68, 0.9]) {
        const px = A[0] + (B[0] - A[0]) * t, pz = A[2] + (B[2] - A[2]) * t;
        const py = A[1] + (B[1] - A[1]) * t - c.w;
        g.m(M.iron).box(px - 2.5, pz - 0.8, 1.6, 1.6, 0, py, M.iron);
        g.m(M.iron).box(px + 1, pz - 0.8, 1.6, 1.6, 0, py, M.iron);
        g.f(F_NOLINE).m(M.ironDark).strut([px - 2, 0, pz], [px + 2, py, pz], 0.7, M.ironDark);
      }
      g.f(0);
    });
  }

  // ════════════════ 冷却塔 ════════════════
  {
    const c = L.cooling;
    k.group(g => {
      const rings = [];
      const prof = [
        [0, c.r0], [10, c.r0 - 3], [24, c.r0 - 7.5], [c.throatY, c.rThroat],
        [c.throatY + 14, c.rThroat + 3.5], [c.h - 3, c.rTop], [c.h, c.rTop + 0.5],
      ];
      for (const [y, r] of prof) {
        const ring = [];
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          ring.push([c.x + Math.cos(a) * r, y, c.z + Math.sin(a) * r]);
        }
        rings.push(ring);
      }
      g.loft(rings, M.concreteWall, true);
      // 塔口：外沿一圈、口内暗面、口沿的煤烟
      g.m(M.concrete).cyl(c.x, c.z, c.rTop + 1.2, c.h, 1.8, 14, M.concrete);
      g.m(M.dark).cyl(c.x, c.z, c.rTop - 1.6, c.h + 1.8, 0.8, 14, M.dark);
      g.m(M.soot).cyl(c.x, c.z, c.rTop + 1.4, c.h - 1.2, 1.6, 14, M.soot);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2 + 0.2;
        const px = c.x + Math.cos(a) * (c.rTop + 0.7), pz = c.z + Math.sin(a) * (c.rTop + 0.7);
        g.m(M.iron).box(px - 0.5, pz - 0.5, 1, 1, c.h + 1.8, 3.4, M.iron);
        g.m(M.ironDark).box(px - 0.5, pz - 0.5, 1, 1, c.h + 4.6, 0.6, M.ironDark);
      }
      // 底部集水池
      g.m(M.concreteDark).cyl(c.x, c.z, c.r0 + 1, 0, 4, 14, M.concreteDark);
      g.m(M.soot).cyl(c.x, c.z, c.r0 - 0.5, 3.4, 0.8, 14, M.soot);
      // 水渍与雨痕：从塔口往下拖的暗条
      for (let i = 0; i < 9; i++) {
        const a = 0.2 + i * 0.62;
        for (let j = 0; j < 3; j++) {
          const yy = c.h * (0.22 + j * 0.24) + (i % 2) * 3;
          const rr = c.rTop + 2 + (c.h - yy) * 0.16;
          g.m(j === 0 ? M.concreteDark : M.soot).box(c.x + Math.cos(a) * rr, c.z + Math.sin(a) * rr, 1.6, 1.6, yy, c.h * 0.2, M.concreteDark);
        }
      }
      // 塔基的泵房与管道
      g.m(M.brickSoot).box(c.x - 26, c.z + 8, 14, 10, 0, 8, M.brickSoot);
      g.m(M.tinRoofB).shed(c.x - 26.5, c.z + 7.5, 15, 11, 8, 0.4, 3, 3, 0.4, 'z', M.tinRoofB);
      g.m(M.ironDark).box(c.x - 12.2, c.z + 12, 0.8, 4, 0, 7, M.ironDark);
      g.m(M.rustDark).cyl(c.x - 14, c.z + 5, 2.2, 0, 2.4, 8, M.rustDark);
      g.f(F_NOLINE).m(M.rust);
      for (const z of [c.z + 3, c.z + 6]) g.strut([c.x - 12, 4, z], [c.x + c.r0 - 6, 4, z], 1.4, M.rust);
      g.f(0);
    });
    out.steam.push([c.x, c.h + 4, c.z, 1.0]);
  }

  // ════════════════ 仓库 + 月台 ════════════════
  {
    const w = L.warehouse, wh = w.x1 - w.x0, wd = w.z1 - w.z0;
    const yEave = w.wallH, yRidge = w.wallH + w.roofH, zm = (w.z0 + w.z1) / 2;
    const yAt = (x, z) => yRidge - Math.abs(z - zm) / (wd / 2 + 1) * w.roofH;   // 屋面高度（含出檐）
    k.group(g => {
      g.m(M.concreteDark).box(w.x0 - 1.5, w.z0 - 1.5, wh + 3, wd + 3, 0, 2.5, M.concreteDark);
      g.m(M.steelPanel).box(w.x0, w.z0, wh, wd, 2.5, w.wallH - 2.5, M.steelPanel);
      // 竖向波纹（亮暗两档交替）
      for (let x = w.x0 + 2; x < w.x1 - 1; x += 4) g.m(x % 8 < 4 ? M.tin : M.steelPanel).box(x, w.z1 - 0.35, 1, 0.7, 2.5, w.wallH - 2.5, M.tin);
      for (let z = w.z0 + 2; z < w.z1 - 1; z += 4) g.m(z % 8 < 4 ? M.tin : M.steelPanel).box(w.x1 - 0.35, z, 0.7, 1, 2.5, w.wallH - 2.5, M.tin);
      // 墙上的雨痕与锈水
      for (let i = 0; i < 7; i++) {
        const dx = w.x0 + 6 + i * 13, hh = 3 + (i * 7) % 9;
        g.m(i % 3 ? M.rustDark : M.soot).box(dx, w.z1 - 0.15, 1.1, 0.5, 2.5, hh, M.rustDark);
      }
      // 墙裙锈蚀 + 檐口泛水
      g.m(M.rustDark).box(w.x0 - 0.2, w.z0 - 0.2, wh + 0.4, wd + 0.4, 2.5, 4, M.rustDark);
      g.m(M.steel).box(w.x0 - 0.4, w.z1 - 0.5, wh + 0.8, 0.9, w.wallH - 1, 1.5, M.steel);
      g.m(M.tinRoof).gable(w.x0 - 1, w.z0 - 1, wh + 2, wd + 2, w.wallH, w.roofH, 'x', M.tinRoof, M.tinRoofB);
      g.m(M.ridge).box(w.x0 - 1.5, zm - 0.8, wh + 3, 1.6, yRidge - 0.4, 1.4, M.ridge);

      // 屋面立缝（沿坡向，每 6 px 一道）
      const seam = (x) => g.f(F_NOLINE).m(M.tin).strut([x, yRidge + 0.4, zm], [x, yEave + 0.3, w.z1 + 0.6], 0.35, M.tin);
      for (let x = w.x0 + 3; x < w.x1 - 1; x += 6) { seam(x); g.f(0); }
      // 屋面锈斑 + 修补铁皮
      const roofPatch = (x0, z0, x1, z1, m) => {
        const p = (x, z) => [x, yAt(x, z) + 0.45, z];
        g.m(m).quad(p(x0, z0), p(x1, z0), p(x1, z1), p(x0, z1), [w.x0 + wh / 2, yRidge, zm]);
      };
      for (let i = 0; i < 11; i++) {
        const sx = w.x0 + 4 + i * 7.3 + (i % 4) * 1.7;
        const z0 = -23 + (i * 5) % 14, len = 5 + (i * 5) % 9;
        roofPatch(sx, z0, sx + 1.2 + (i % 3) * 0.8, z0 + len, i % 4 === 0 ? M.rustDark : M.soot);
      }
      roofPatch(w.x0 + 18, -16, w.x0 + 30, -8, M.steelPanel);
      roofPatch(w.x0 + 34, -12, w.x0 + 40, -2, M.rustDark);

      // 屋脊上的排气管
      for (const vx of [w.x0 + 14, w.x0 + 52]) {
        g.m(M.ironDark).box(vx - 1.4, zm - 1.4, 2.8, 2.8, yRidge, 1.2, M.ironDark);
        g.m(M.iron).cyl(vx, zm, 1.1, yRidge + 1.2, 4.5, 8, M.iron, 1.4);
        g.m(M.soot).cyl(vx, zm, 1.5, yRidge + 5.7, 0.9, 8, M.soot, 1.5);
      }
      // 两扇天窗（横向长条，玻璃反天光）
      for (const [sx, sz] of [[w.x0 + 16, -8], [w.x0 + 40, 0]]) {
        const gx0 = sx, gx1 = sx + 12, gz0 = sz, gz1 = sz + 4;
        g.m(M.glass).quad([gx0, yAt(gx0, gz0) + 0.9, gz0], [gx1, yAt(gx1, gz0) + 0.9, gz0], [gx1, yAt(gx1, gz1) + 0.9, gz1], [gx0, yAt(gx0, gz1) + 0.9, gz1], [w.x0 + wh / 2, yRidge, zm]);
        g.m(M.ironDark).box(gx0 - 0.5, gz0 - 0.4, 0.8, 4.8, yAt(gx0, gz1), 1.2, M.ironDark);
        g.m(M.ironDark).box(gx1 - 0.3, gz0 - 0.4, 0.8, 4.8, yAt(gx1, gz1), 1.2, M.ironDark);
      }
      // 屋脊通风器 + 检修口
      for (const vx of [w.x0 + 22, w.x0 + 44, w.x0 + 60]) {
        g.m(M.rust).box(vx - 1.2, zm - 3, 2.4, 6, yRidge, 1.6, M.rust);
        g.m(M.iron).cyl(vx, zm, 1.2, yRidge + 1.6, 2.4, 8, M.iron, 1.6);
        g.m(M.ironDark).cyl(vx, zm, 2.0, yRidge + 3.6, 0.9, 8, M.ironDark, 2.0);
      }
      g.m(M.ironDark).box(w.x0 + 30, zm - 4, 6, 6, yRidge - 0.4, 1.4, M.ironDark);
      g.m(M.rust).box(w.x0 + 31, zm - 3, 4, 4, yRidge + 1, 1.2, M.rust);

      // 两扇卷帘门 + 门楣
      for (const dx of [10, 46]) {
        g.m(M.ironDark).box(w.x0 + dx, w.z1 - 0.5, 16, 1, 0, 13, M.ironDark);
        for (let y = 1.5; y < 13; y += 2) g.m(M.rust).box(w.x0 + dx + 0.7, w.z1 - 0.8, 14.6, 0.5, y, 0.5, M.rust);
        g.m(M.hazard).box(w.x0 + dx - 1.2, w.z1 - 0.9, 1.2, 1.2, 0, 14, M.hazard);
        g.m(M.hazard).box(w.x0 + dx + 16, w.z1 - 0.9, 1.2, 1.2, 0, 14, M.hazard);
        g.m(M.soot).box(w.x0 + dx, w.z1 - 0.7, 16, 0.6, 13, 1.6, M.soot);
      }
      // 墙上褪色的编号「07」：3×5 点阵
      const DIGIT = {
        0: ['111', '101', '101', '101', '111'],
        7: ['111', '001', '010', '010', '010'],
      };
      const num = (x, y, z, ch, sc = 1.6) => {
        const rows = DIGIT[ch];
        for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (rows[r][c] === '1') {
          g.m(M.hazardDark).box(x + c * 2 * sc, z, 2 * sc, 0.4, y + (4 - r) * 2 * sc, 2 * sc, M.hazardDark);
        }
      };
      num(w.x0 + 12, 6, w.z1 - 0.3, '0', 0.9);
      num(w.x0 + 19, 6, w.z1 - 0.3, '7', 0.9);

      // 月台
      const dk = L.dock;
      g.m(M.concrete).box(dk.x0, dk.z0, dk.x1 - dk.x0, dk.z1 - dk.z0, 0, dk.h, M.concrete);
      g.m(M.concreteDark).box(dk.x0, dk.z1 - 0.6, dk.x1 - dk.x0, 0.6, 0, dk.h + 0.5, M.concreteDark);
      g.m(M.hazard).box(dk.x1 - 8, dk.z1 - 0.6, 7, 0.8, dk.h, 0.5, M.hazard);   // 台沿警示条
      // 台阶 + 雨棚
      g.m(M.concreteB).box(dk.x0 + 6, dk.z1, 8, 3, 0, 2, M.concreteB);
      g.m(M.tinRoofB).box(w.x0 - 2, 8, wh + 4, 8, 17.5, 1, M.tinRoofB);
      for (const px of [w.x0, w.x0 + wh * 0.5, w.x1 - 1.5]) {
        g.m(M.iron).box(px, 16, 1.5, 1.5, 0, 17.5, M.iron);
        g.m(M.ironDark).strut([px + 0.7, 17.4, 15.4], [px + 0.7, 6, 15.4], 0.6, M.ironDark);
      }
    });
    out.glows.push([w.x0 + 30, 15, w.z1 + 2]);
    out.glows.push([w.x0 + 66, 15, w.z1 + 2]);
  }

  // ════════════════ 场外远景：铁轨对面的破仓库（压住左上角的雾） ════════════════
  {
    k.group(g => {
      // 塌了一半的砖房
      g.m(M.brickSoot).box(-206, -66, 30, 18, 0, 15, M.brickSoot);
      g.m(M.brickSoot).box(-206, -66, 12, 18, 15, 5, M.brickSoot);
      g.m(M.brickSoot).box(-188, -66, 12, 18, 0, 9, M.brickSoot);
      // 缺失的屋面与露出的梁
      g.m(M.soot).box(-205, -65, 28, 16, 15.5, 0.8, M.soot);
      for (let i = 0; i < 5; i++) g.m(M.ironDark).box(-205 + i * 6, -65, 0.8, 16, 14.5, 1.2, M.ironDark);
      // 窗洞
      for (let i = 0; i < 3; i++) g.m(M.dark).box(-202 + i * 8, -48.4, 3.4, 0.6, 6, 5, M.dark);
      // 旁边倒下的水塔支架
      g.f(F_NOLINE).m(M.ironDark);
      for (const [dx, dz] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) g.strut([-166 + dx, 0, -58 + dz], [-167 + dx * 0.5, 22, -59 + dz * 0.5], 0.8, M.ironDark);
      for (const y of [8, 15]) g.box(-170, -62, 7, 7, y, 0.6, M.ironDark);
      g.f(0);
      g.m(M.rustDark).cyl(-167, -59, 4.2, 16, 5, 10, M.rustDark, 2.6);
      // 远处一辆报废的罐车
      g.m(M.rustB).box(-150, -44, 16, 5, 1.4, 4, M.rustB);
      g.m(M.ironDark).box(-148, -43, 10, 3, 5.4, 1.2, M.ironDark);
    });
  }

  // ════════════════ 后场：储油罐区（厂房背后） ════════════════
  {
    const X0 = -132, Z0 = -101, X1 = -74, Z1 = -59;
    // 围堰
    k.m(M.concreteB).box(X0, Z0, X1 - X0, 3, 0, 4.5, M.concreteB);
    k.m(M.concreteB).box(X0, Z1 - 3, X1 - X0, 3, 0, 4.5, M.concreteB);
    k.m(M.concreteB).box(X0, Z0, 3, Z1 - Z0, 0, 4.5, M.concreteB);
    k.m(M.concreteB).box(X1 - 3, Z0, 3, Z1 - Z0, 0, 4.5, M.concreteB);

    const tank = (cx, cz, r, h, m) => {
      k.group(g => {
        g.m(M.concreteDark).cyl(cx, cz, r + 1.2, 0, 1.2, 16, M.concreteDark);
        g.m(m).cyl(cx, cz, r, 1.2, h, 16, m);
        g.m(M.iron).cyl(cx, cz, r + 0.5, 1.2 + h * 0.35, 1.2, 16, M.iron);
        g.m(M.iron).cyl(cx, cz, r + 0.5, 1.2 + h * 0.7, 1.2, 16, M.iron);
        g.m(M.rust).cyl(cx, cz, r + 0.1, 1.2 + h * 0.52, 3.4, 16, M.rust);
        g.m(M.tinRoof).cyl(cx, cz, r + 0.6, 1.2 + h, 1.4, 16, M.tinRoof, 1.6);
        g.m(M.ironDark).cyl(cx, cz, r * 0.5, 1.2 + h + 1.4, 1.2, 12, M.ironDark);
        // 盘梯：沿罐壁的螺旋踏面
        for (let i = 0; i < 22; i++) {
          const a0 = i * 0.55, yy = 1.2 + i * (h - 2) / 22;
          g.m(M.ironDark).box(cx + Math.cos(a0) * (r * 0.86), cz + Math.sin(a0) * (r * 0.86), 3.4, 1.4, yy, 0.5, M.ironDark);
        }
        // 罐顶栏杆
        for (let i = 0; i < 10; i++) {
          const a0 = i / 10 * Math.PI * 2;
          g.m(M.iron).box(cx + Math.cos(a0) * (r - 0.4) - 0.4, cz + Math.sin(a0) * (r - 0.4) - 0.4, 0.8, 0.8, 1.2 + h + 1.4, 3, M.iron);
        }
      });
    };
    tank(-116, -82, 12, 19, M.steelPanel);
    tank(-92, -75, 9, 15, M.rustDark);
    // 连接管廊
    k.f(F_NOLINE).m(M.ironDark);
    for (const z of [-78, -74]) k.strut([-128, 7, z], [-74, 7, z], 1.1, M.rust);
    for (let x = -128; x <= -74; x += 10) k.strut([x, 0, -76], [x, 7.4, -76], 0.8, M.ironDark);
    k.f(0);
    // 罐区侧的小泵房
    k.m(M.brick).box(-78, -98, 10, 8, 0, 8, M.brick);
    k.m(M.tinRoofB).shed(-78.5, -98.5, 11, 9, 8, 0.2, 2.4, 2.4, 0.2, 'z', M.tinRoofB);
    k.m(M.ironDark).box(-74.3, -95, 0.8, 4, 0, 7, M.ironDark);
    // 远一点的废烟囱，压住背景
    k.group(g => {
      g.m(M.brickSoot).cyl(-150, -84, 3.2, 0, 34, 10, M.brickSoot);
      g.m(M.soot).cyl(-150, -84, 2.8, 34, 2, 10, M.soot);
      for (let y = 12; y < 34; y += 12) g.m(M.brick).cyl(-150, -84, 3.4, y, 1.1, 10, M.brick);
    });
  }

  // ════════════════ 门房 + 道闸 ════════════════
  {
    const gd = L.guard;
    k.group(g => {
      g.m(M.concrete).box(gd.x0, gd.z0, gd.x1 - gd.x0, gd.z1 - gd.z0, 0, gd.h, M.concreteWallB);
      g.m(M.tinRoof).gable(gd.x0 - 1, gd.z0 - 1, gd.x1 - gd.x0 + 2, gd.z1 - gd.z0 + 2, gd.h, 5, 'x', M.tinRoof, M.tinRoofB);
      // 面向大门的窗与门
      g.m(M.windowLit).box(gd.x0 - 0.4, gd.z0 + 4, 0.9, 7, 7, 4, M.windowLit);
      g.m(M.ironDark).box(gd.x0 + 2, gd.z1 - 0.4, 5, 0.8, 0, 9, M.ironDark);
      // 道闸（红白相间）
      g.m(M.ironDark).box(gd.x0 - 4, gd.z1 - 1.5, 2.5, 2.5, 0, 11, M.ironDark);
      for (let i = 0; i < 7; i++) {
        g.m(i % 2 ? M.canvas : M.red).box(gd.x0 - 4 - (i + 1) * 3.4, gd.z1 - 0.7, 3.4, 1, 9, 1.6, i % 2 ? M.canvas : M.red);
      }
    });
    out.glows.push([gd.x0 - 2, 11.5, gd.z0 + 4]);
  }

  // ════════════════ 围墙 + 大门 ════════════════
  {
    const f = L.fence, gate = L.gate;
    const post = (x, z) => k.m(M.iron).box(x - 0.8, z - 0.8, 1.6, 1.6, 0, 9, M.iron);
    const run = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const horiz = Math.abs(x1 - x0) > Math.abs(z1 - z0);
      // 立柱
      for (let t = 0; t <= len; t += 18) {
        const x = x0 + (x1 - x0) * (t / len), z = z0 + (z1 - z0) * (t / len);
        post(x, z);
      }
      // 上下横杆
      if (horiz) {
        k.m(M.ironDark).box(Math.min(x0, x1), z0 - 0.4, len, 0.8, 8.4, 0.8, M.ironDark);
        k.m(M.ironDark).box(Math.min(x0, x1), z0 - 0.4, len, 0.8, 4.2, 0.8, M.ironDark);
        // 斜向铁丝网
        k.f(F_NOLINE).m(M.ironDark);
        for (let t = 0; t < len - 8; t += 6) k.strut([x0 + t, 0.6, z0], [x0 + t + 8, 8.4, z0], 0.35, M.ironDark);
        k.f(0);
        // 顶部刺铁丝
        k.f(F_NOLINE).m(M.steel);
        for (let t = 0; t < len; t += 7) k.strut([x0 + t, 9.6, z0], [x0 + t + 7, 10.2, z0], 0.3, M.steel);
        k.f(0);
      } else {
        k.m(M.ironDark).box(x0 - 0.4, Math.min(z0, z1), 0.8, len, 8.4, 0.8, M.ironDark);
        k.m(M.ironDark).box(x0 - 0.4, Math.min(z0, z1), 0.8, len, 4.2, 0.8, M.ironDark);
        k.f(F_NOLINE).m(M.ironDark);
        for (let t = 0; t < len - 8; t += 6) k.strut([x0, 0.6, z0 + t], [x0, 8.4, z0 + t + 8], 0.35, M.ironDark);
        k.f(0);
      }
    };
    // 后墙 / 左墙 / 右墙 / 前墙（门口留缺口）
    run(f.x0, f.z0, f.x1, f.z0);
    run(f.x0, f.z0, f.x0, f.z1);
    run(f.x1, f.z0, f.x1, 30);
    run(f.x1, 46, f.x1, f.z1);
    run(f.x0, f.z1, gate.x0, f.z1);
    run(gate.x1, f.z1, f.x1, f.z1);
    // 右侧围栏被撬开的缺口：断柱、倒下的网片、散落的碎石
    for (const [gz, tilt] of [[31, -1], [45, 1]]) {
      k.f(F_NOLINE).m(M.ironDark);
      k.strut([f.x1 - tilt * 1.5, 0, gz], [f.x1 + tilt * 2, 8.5, gz + tilt * 2], 0.9, M.ironDark);
      k.f(0);
    }
    k.f(F_NOLINE).m(M.ironDark);
    k.strut([f.x1 + 2, 0.8, 31], [f.x1 - 5, 3.6, 39], 0.4, M.ironDark);
    k.strut([f.x1 + 1, 2.6, 32], [f.x1 - 6, 1.2, 41], 0.4, M.ironDark);
    for (let t = 0; t < 12; t += 3) k.strut([f.x1 + 2, 0.9, 31 + t], [f.x1 - 5, 3.4, 33 + t], 0.3, M.ironDark);
    k.f(0);
    // 大门门柱
    for (const x of [gate.x0 - 1.5, gate.x1 + 1.5]) {
      k.m(M.concreteDark).box(x - 1.6, f.z1 - 1.6, 3.2, 3.2, 0, 13, M.concreteDark);
      k.m(M.hazard).box(x - 1.6, f.z1 - 1.9, 3.2, 0.7, 10, 2.4, M.hazard);
    }
    // 大门上方的破旧门架
    k.m(M.ironDark).box(gate.x0 - 3, f.z1 - 0.8, gate.x1 - gate.x0 + 6, 1.6, 12, 1.2, M.ironDark);
    k.m(M.rust).box((gate.x0 + gate.x1) / 2 - 14, f.z1 - 1.4, 28, 0.7, 12.6, 4.5, M.rust);
  }

  // ════════════════ 管廊 ════════════════
  {
    const p = L.pipes, A = p.from, B = p.to;
    k.group(g => {
      const dx = A[0] - B[0], dz = A[2] - B[2], L2 = Math.hypot(dx, dz);
      const ox = -dz / L2, oz = dx / L2;
      const cols = [M.steelB, M.rust, M.copper];
      for (let i = 0; i < 3; i++) {
        const o = (i - 1) * 2.2;
        g.m(cols[i]).strut([A[0] + ox * o, A[1] + i * 1.2, A[2] + oz * o], [B[0] + ox * o, B[1] + i * 1.2, B[2] + oz * o], 1.3, cols[i]);
      }
      // 支柱与横梁
      for (const t of [0.15, 0.4, 0.65, 0.88]) {
        const px = A[0] + (B[0] - A[0]) * t, pz = A[2] + (B[2] - A[2]) * t;
        const py = A[1] + (B[1] - A[1]) * t;
        g.m(M.iron).box(px - 0.9, pz - 0.9, 1.8, 1.8, 0, py + 1, M.iron);
        g.m(M.ironDark).box(px - 5, pz - 0.7, 10, 1.4, py + 0.4, 0.8, M.ironDark);
        g.f(F_NOLINE).m(M.ironDark).strut([px - 3, 0, pz], [px + 3, py * 0.6, pz], 0.5, M.ironDark);
        g.f(0);
      }
      // 法兰与阀门
      for (const [px, pz, py] of [[A[0] + 4, A[2] - 6, A[1] + 2], [B[0] + 6, B[2] + 8, B[1] + 3]]) {
        g.m(M.rustDark).cyl(px, pz, 1.6, py, 2.4, 8, M.rustDark);
        g.m(M.hazard).box(px + 1.4, pz - 0.3, 2.6, 0.6, py + 1, 0.6, M.hazard);
      }
    });
  }

  // ════════════════ 铁轨 ════════════════
  {
    const r = L.rail, len = r.z1 - r.z0;
    k.group(g => {
      for (let z = r.z0; z < r.z1; z += 7) {
        g.m(M.plankDark).box(r.x - 7, z, 14, 2.6, 0.4, 0.9, M.plankDark);
      }
      g.m(M.rust).box(r.x - r.gauge - 0.5, r.z0, 1.1, len, 1.2, 1.2, M.rust);
      g.m(M.rust).box(r.x + r.gauge - 0.5, r.z0, 1.1, len, 1.2, 1.2, M.rust);
      // 端部车挡
      g.m(M.ironDark).box(r.x - 5, r.z0 - 2, 10, 2.4, 1, 4, M.ironDark);
      g.m(M.rust).box(r.x - 4, r.z0 - 2.2, 8, 0.6, 4.4, 1.4, M.rust);
    });
  }

  // ════════════════ 灯塔 ════════════════
  for (const fl of L.floods) {
    k.group(g => {
      const s = 3.2;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        g.m(M.iron).strut([fl.x + sx * s, 0, fl.z + sz * s], [fl.x + sx * 0.6, fl.h, fl.z + sz * 0.6], 0.9, M.iron);
      }
      // 塔身横撑 + 爬梯
      g.f(F_NOLINE).m(M.ironDark);
      for (let y = 8; y < fl.h - 2; y += 8) {
        g.box(fl.x - 2.2 - y * 0.04, fl.z - 2.2 - y * 0.04, 4.4 + y * 0.08, 0.6, y, 0.5, M.ironDark);
        g.box(fl.x - 2.2 + y * 0.08, fl.z - 2.2 - y * 0.04, 0.6, 4.4 - y * 0.04, y, 0.5, M.ironDark);
      }
      g.f(0);
      g.m(M.ironDark).box(fl.x - 2.2, fl.z - 2.2, 4.4, 4.4, fl.h - 1, 1.4, M.ironDark);
      g.m(M.hazardDark).box(fl.x - 2.6, fl.z - 1.2, 5.2, 2.4, fl.h, 2.6, M.hazardDark);
      for (let i = 0; i < 3; i++) g.m(M.lamp).box(fl.x - 1.8 + i * 1.6, fl.z - 1.6, 1.2, 0.8, fl.h + 0.6, 1.2, M.lamp);
    });
    out.glows.push([fl.x, fl.h + 1.2, fl.z]);
  }

  return out;
}
