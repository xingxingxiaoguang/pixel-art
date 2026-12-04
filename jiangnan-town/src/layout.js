// 场景布局（像素坐标）：河道、街道、房屋、树、摆件的位置都在这里，地面图 / 建筑 / 摆件共用
export const L = {
  streets: [
    { x0: -168, z0: 82, x1: 408, z1: 90, kind: 'slab' },     // 远岸沿河街（窄，房子贴近水边，倒影才映得进去）
    { x0: -168, z0: 142, x1: 408, z1: 160, kind: 'slab' },   // 近岸沿河街
    { x0: 122, z0: 8, x1: 150, z1: 82, kind: 'slab' },       // 桥头的巷子（远岸，向里）
    { x0: 122, z0: 156, x1: 150, z1: 216, kind: 'slab' },    // 桥头的巷子（近岸，向外）
    { x0: 28, z0: 82, x1: 70, z1: 90, kind: 'cobble' },      // 河埠头前的空地
  ],
  plazas: [
    { x0: 104, z0: 82, x1: 170, z1: 90, kind: 'cobble' },    // 远岸桥头
    { x0: 104, z0: 142, x1: 170, z1: 160, kind: 'cobble' },  // 近岸桥头
  ],
  // 远岸第一排（沿街，z 54..82），正面向河，墙脚离水边 10 px（屏幕 5 行）
  row1: [
    { x: -128, z: 54, w: 40, d: 28, ridge: 'z', storeys: 1, gable: 'plain' },
    { x: -84, z: 54, w: 40, d: 28, ridge: 'x', storeys: 1, gable: 'matou' },
    { x: -40, z: 54, w: 32, d: 28, ridge: 'x', storeys: 1, gable: 'matou', lanterns: true },
    { x: -6, z: 54, w: 36, d: 28, ridge: 'x', storeys: 2, gable: 'matou', shop: 'wine', lanterns: true },
    { x: 32, z: 54, w: 28, d: 28, ridge: 'z', storeys: 1, gable: 'plain', lanterns: true },
    { x: 68, z: 54, w: 32, d: 28, ridge: 'x', storeys: 1, gable: 'matou' },
    { x: 102, z: 54, w: 20, d: 28, ridge: 'z', storeys: 1, gable: 'plain' },
    // 巷子 122..150
    { x: 150, z: 54, w: 26, d: 28, ridge: 'x', storeys: 1, gable: 'matou' },
    { x: 178, z: 54, w: 32, d: 28, ridge: 'x', storeys: 2, gable: 'matou', shop: 'tea', lanterns: true },
    { x: 212, z: 54, w: 32, d: 28, ridge: 'z', storeys: 1, gable: 'plain' },
    { x: 246, z: 54, w: 34, d: 28, ridge: 'x', storeys: 1, gable: 'matou', lanterns: true },
    { x: 282, z: 54, w: 38, d: 28, ridge: 'x', storeys: 2, gable: 'matou', shop: 'tea' },
    { x: 322, z: 54, w: 30, d: 28, ridge: 'z', storeys: 1, gable: 'plain' },
  ],
  // 第二排（z 22..48），只露屋顶，预先混雾
  row2: [
    { x: -130, z: 22, w: 36, d: 26, ridge: 'x', storeys: 2, gable: 'matou' },
    { x: -90, z: 22, w: 30, d: 26, ridge: 'z', storeys: 1, gable: 'plain' },
    { x: -56, z: 22, w: 40, d: 26, ridge: 'x', storeys: 1, gable: 'matou' },
    { x: -12, z: 22, w: 36, d: 26, ridge: 'x', storeys: 2, gable: 'matou' },
    { x: 30, z: 22, w: 34, d: 26, ridge: 'z', storeys: 1, gable: 'plain' },
    { x: 70, z: 22, w: 30, d: 26, ridge: 'x', storeys: 1, gable: 'matou' },
    { x: 104, z: 22, w: 16, d: 26, ridge: 'x', storeys: 1, gable: 'plain' },
    { x: 152, z: 22, w: 34, d: 26, ridge: 'x', storeys: 2, gable: 'matou' },
    { x: 190, z: 22, w: 30, d: 26, ridge: 'z', storeys: 1, gable: 'plain' },
    { x: 226, z: 22, w: 36, d: 26, ridge: 'x', storeys: 1, gable: 'matou' },
    { x: 266, z: 22, w: 40, d: 26, ridge: 'x', storeys: 2, gable: 'matou' },
    { x: 310, z: 22, w: 36, d: 26, ridge: 'x', storeys: 1, gable: 'matou' },
  ],
  // 第三排（z -16..8），烟里只剩屋顶
  row3: [
    { x: -80, z: -16, w: 40, d: 24, ridge: 'x', storeys: 2, gable: 'matou' },
    { x: -20, z: -16, w: 36, d: 24, ridge: 'z', storeys: 1, gable: 'plain' },
    { x: 60, z: -16, w: 40, d: 24, ridge: 'x', storeys: 1, gable: 'matou' },
    { x: 170, z: -16, w: 40, d: 24, ridge: 'x', storeys: 2, gable: 'matou' },
    { x: 240, z: -16, w: 36, d: 24, ridge: 'x', storeys: 1, gable: 'plain' },
    { x: 300, z: -16, w: 40, d: 24, ridge: 'x', storeys: 2, gable: 'matou' },
  ],
  pagoda: { x: 12, z: -4, w: 20, d: 20 },
  // 近岸（z 172..214），背朝观者；比河道退开，屋脊刚好露出在水面倒影下缘之外
  near: [
    { x: -16, z: 172, w: 40, d: 32, ridge: 'x', storeys: 1, gable: 'matou', lanterns: true },
    { x: 28, z: 172, w: 38, d: 32, ridge: 'x', storeys: 1, gable: 'matou', lanterns: true },
    { x: 70, z: 172, w: 36, d: 32, ridge: 'z', storeys: 1, gable: 'plain' },
    // 巷子 122..150
    { x: 152, z: 180, w: 40, d: 32, ridge: 'x', storeys: 1, gable: 'matou', lanterns: true },
    { x: 196, z: 178, w: 36, d: 32, ridge: 'z', storeys: 1, gable: 'plain' },
    { x: 236, z: 182, w: 40, d: 32, ridge: 'x', storeys: 1, gable: 'matou', lanterns: true },
  ],
  yardWall: { x0: -16, z: 218, x1: 66, h: 8, gate: 22 },     // 近岸院墙（圆洞门在 x=22）
  // 近岸房前的竹篱笆（街道与房子之间留出的院子），门前留口
  fences: [{ x0: -44, x1: 118, z: 164 }, { x0: 150, x1: 332, z: 164 }],
  waterHouse: { x: 176, z: 80, w: 22, d: 34 },               // 水阁：后半架在水上
  steps: { x: 78, z: 92, w: 14, d: 12 },                     // 河埠头（从远岸伸进水里）
  pavilion: { x: 252, z: 80, w: 14, d: 14 },                 // 亭子（远岸，桥头右侧）
  willows: [
    { x: -70, z: 154 }, { x: 52, z: 154 }, { x: 172, z: 154 }, { x: 296, z: 154 },   // 近岸 4 棵，别把水面挡满
    { x: -140, z: 84 }, { x: 166, z: 84, small: true },
    { x: 150, z: -40 }, { x: 215, z: -12 }, { x: 60, z: -62 },          // 远处草地
  ],
  peach: [{ x: 22, z: 164 }, { x: 144, z: 168 }, { x: 270, z: 164 }, { x: 95, z: -28 }, { x: 170, z: -60 }, { x: 140, z: 230 }, { x: 250, z: -60 }],
  bamboo: [{ x: 40, z: 216 }, { x: -6, z: 216 }, { x: 240, z: 28 }, { x: 120, z: 238 }, { x: 100, z: -56 }],
  stalls: [
    { x: 8, z: 146, w: 18, d: 9, kind: 'tea' },               // 近岸街边茶摊
    { x: 100, z: 146, w: 16, d: 10, kind: 'cake' },          // 近岸街边点心摊
  ],
  rack: { x: 56, z: 146, w: 14 },                           // 蓝印花布晾架（近岸）
  lanternString: { x0: 122, z0: 84, x1: 150, y: 13, n: 4 }, // 巷口灯笼串
  stoneLanterns: [{ x: 118, z: 88 }, { x: 154, z: 88 }, { x: 118, z: 152 }, { x: 154, z: 152 }],
  mooredBoat: { x: 52, z: 118 },
  boats: [
    { x: -40, z: 120, speed: 8, span: 440, dir: 1 },        // 顺流（+x）慢船：8 px/s
  ],
  ducks: [{ x: 150, z: 134 }, { x: 154, z: 133 }, { x: 158, z: 134.5 }],
  people: [
    { x: 136, z: 116, y: 14, robe: 'robeBlue', hat: true },         // 桥上
    { x: 60, z: 87, robe: 'robeBrown' }, { x: 92, z: 86, robe: 'robeWhite', hat: true },
    { x: 160, z: 88, robe: 'robeRed' }, { x: 180, z: 86, robe: 'robeBlue' },
    { x: 85, z: 95, robe: 'robeBlue', squat: true },         // 河埠头洗衣
    { x: 20, z: 150, robe: 'robeWhite', hat: true }, { x: 232, z: 150, robe: 'robeBrown' },
    { x: 48, z: 84, robe: 'robeWhite', hat: true },          // 远岸街边
  ],
  birds: [{ x: 100, z: 40, y: 34 }, { x: 104, z: 46, y: 36 }, { x: 96, z: 44, y: 33 }],
  // 院墙前的菜园 + 草地上的灌木丛
  garden: { x0: 28, z0: 236, x1: 100, z1: 278 },
  bushes: [
    { x: 10, z: 236, r: 3.2 }, { x: 112, z: 234, r: 2.6 }, { x: 24, z: 284, r: 2.2 }, { x: 104, z: 286, r: 3.0 },
    { x: 144, z: 200, r: 2.4 }, { x: 290, z: 206, r: 2.8 }, { x: 284, z: 192, r: 2.4 }, { x: 330, z: 200, r: 3.0 },
    { x: -150, z: 60, r: 2.6 }, { x: 120, z: -40, r: 2.4 }, { x: 200, z: -50, r: 2.8 }, { x: -40, z: -50, r: 2.4 },
  ],
};
