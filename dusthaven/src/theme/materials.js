import * as THREE from "three";

export const palette = [
  "#c4b18a",
  "#9b8966",
  "#626d54",
  "#4f7168",
  "#a66d46",
  "#d4b86d",
  "#353d33",
];

export const materialDefinitions = {
  sand: {
    name: "风蚀砂土",
    english: "WINDBLOWN SAND",
    colors: ["#c89766", "#ce9e6d", "#bf9060", "#d4a572"],
    type: "sand",
    note: "低对比的成片砂粒与裸露底色交替，保留可行走区域的视觉留白。",
  },
  rust: {
    name: "锈蚀铁皮",
    english: "OXIDIZED STEEL",
    colors: ["#a55f49", "#bd7051", "#7c4946", "#c48561"],
    type: "metal",
    note: "锈蚀沿接缝和板材边缘聚集，用较大的色块表现剥落，压低零散噪点。",
  },
  teal: {
    name: "斑驳旧漆",
    english: "WEATHERED TEAL",
    colors: ["#42857f", "#5a9992", "#3d6568", "#927d59"],
    type: "metal",
    note: "保留大面积褪色铜绿，在边缘露出金属底色。板缝提供有方向的节奏。",
  },
  concrete: {
    name: "破损混凝土",
    english: "AGED CONCRETE",
    colors: ["#c3a17e", "#ceb18f", "#ac886d", "#d5b694"],
    type: "concrete",
    note: "用裂缝、缺角和墙脚污渍表达老化，主体维持安静的大块面。",
  },
  flagstone: {
    name: "暖色石板",
    english: "SANDSTONE PAVING",
    colors: ["#c39a77", "#c8a07c", "#b38e71", "#cfa582"],
    type: "flagstone",
    note: "错缝铺开的砂岩块连接水站广场和各处门前。",
  },
  wood: {
    name: "干燥旧木",
    english: "SALVAGED TIMBER",
    colors: ["#8e6549", "#a97a54", "#655046", "#ba9468"],
    type: "wood",
    note: "木纹沿结构延伸，板缝比细木纹更清楚。端面和边角单独强调厚度。",
  },
  grass: {
    name: "荒野枯草",
    english: "DRY SCRUB",
    colors: ["#aa8b54", "#b0985c", "#8d824e", "#c5a568"],
    type: "grass",
    note: "草叶归纳为小型像素簇，疏密变化与裸土共同构成地表。",
  },
  asphalt: {
    name: "开裂沥青",
    english: "BROKEN ASPHALT",
    colors: ["#80706b", "#917a70", "#6e6067", "#a08372"],
    type: "asphalt",
    note: "保留道路的连续轮廓，在局部加入成组的裂缝与修补痕迹。",
  },
  canvas: {
    name: "军用帆布",
    english: "FADED CANVAS",
    colors: ["#9b9965", "#b0aa75", "#7e8457", "#bdb385"],
    type: "canvas",
    note: "低频织物色差与宽阔褶皱相配合，轮廓上的下垂由几何形体完成。",
  },
};

export function randomSeed(seed = 1) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function makeTexture(def, seed) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const random = randomSeed(seed);
  const colors = def.colors;
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < (def.type === "sand" ? 40 : 75); i++) {
    const x = Math.floor(random() * 64);
    const y = Math.floor(random() * 64);
    const width = 2 + Math.floor(random() * 5);
    const height = 1 + Math.floor(random() * 3);
    ctx.fillStyle = colors[1 + Math.floor(random() * 3)];
    ctx.fillRect(x, y, width, height);
    if (i % 3 === 0) ctx.fillRect(x + 1, y + height, Math.max(1, width - 2), 1);
  }
  if (def.type === "metal" || def.type === "salvagedTin") {
    for (let x = 0; x < 64; x += 8) {
      ctx.fillStyle = colors[2];
      ctx.fillRect(x, 0, 1, 64);
      ctx.fillStyle = colors[1];
      ctx.fillRect(x + 1, 0, 1, 64);
      if (def.type === "salvagedTin") {
        const y = (x * 5 + 7) % 49;
        ctx.fillStyle = colors[3];
        ctx.fillRect(x + 1, y, 2, 12);
        ctx.fillRect(x + 3, y + 2, 3, 5);
      }
    }
    for (let y = 3; y < 64; y += 28) {
      ctx.fillStyle = colors[2];
      ctx.fillRect(3, y, 2, 2);
      ctx.fillRect(59, y, 2, 2);
    }
  }
  if (def.type === "wood") {
    for (let y = 0; y < 64; y += 16) {
      ctx.fillStyle = colors[2];
      ctx.fillRect(0, y, 64, 1);
      ctx.fillStyle = colors[1];
      ctx.fillRect(0, y + 1, 64, 1);
      for (let j = 0; j < 7; j++) {
        ctx.fillStyle = colors[j % 2 ? 1 : 2];
        const x = Math.floor(random() * 64), grainY = y + 4 + Math.floor(random() * 9);
        ctx.fillRect(x, grainY, 4 + Math.floor(random() * 13), 1);
      }
    }
  }
  if (def.type === "concrete" || def.type === "asphalt") {
    ctx.fillStyle = colors[2];
    let x = 18;
    for (let y = 8; y < 45; y += 2) {
      x += Math.floor(random() * 5) - 2;
      ctx.fillRect(x, y, 2, 3);
    }
    ctx.fillStyle = colors[1];
    ctx.fillRect(41, 20, 8, 3);
    ctx.fillRect(39, 23, 12, 4);
  }
  if (def.type === "grass") {
    for (let i = 0; i < 65; i++) {
      const x = Math.floor(random() * 64);
      const y = Math.floor(random() * 64);
      ctx.fillStyle = colors[(i % 3) + 1];
      ctx.fillRect(x, y, 1, 3);
      ctx.fillRect(x + 1, y + 2, 2, 2);
      ctx.fillRect(x + 3, y + 1, 1, 2);
    }
  }
  if (def.type === "flagstone") {
    ctx.fillStyle = colors[2];
    ctx.fillRect(0, 0, 64, 64);
    for (let row = 0; row < 8; row++) for (let x = -(row * 7 % 16); x < 64; x += 16) {
      ctx.fillStyle = colors[[0, 0, 1, 3][Math.floor(random() * 4)]];
      ctx.fillRect(x, row * 8, 15, 7);
    }
  }
  if (def.type === "canvas") {
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = colors[2];
    for (let y = 0; y < 64; y += 4) ctx.fillRect(0, y, 64, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapNearestFilter;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

const gradient = new THREE.DataTexture(new Uint8Array([70, 135, 205, 255]), 4, 1, THREE.RedFormat);
gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
gradient.generateMipmaps = false;
gradient.needsUpdate = true;

export const materials = {};
Object.entries(materialDefinitions).forEach(([key, def], index) => {
  materials[key] = new THREE.MeshToonMaterial({
    map: makeTexture(def, index * 17 + 3),
    gradientMap: gradient,
    color: "#ffffff",
  });
});

const solidCache = new Map();
export function solid(color, emissive = false) {
  const key = `${color}/${emissive}`;
  if (!solidCache.has(key)) {
    solidCache.set(
      key,
      new THREE.MeshToonMaterial({
        color,
        gradientMap: gradient,
        emissive: emissive ? color : "#000000",
        emissiveIntensity: emissive ? 0.5 : 0,
      }),
    );
  }
  return solidCache.get(key);
}

function paintMarks(texture, color, rectangles) {
  const ctx = texture.image.getContext("2d");
  ctx.fillStyle = color;
  for (const rect of rectangles) ctx.fillRect(...rect);
}

const clinicRoofColors = ["#b29d86", "#bfab94", "#9c8272", "#ad917c"];
const clinicRoofTexture = makeTexture({ colors: clinicRoofColors, type: "concrete" }, 143);
paintMarks(clinicRoofTexture, "#967064", [[15, 28, 34, 9], [27, 15, 10, 34]]);
paintMarks(clinicRoofTexture, clinicRoofColors[0], [
  [15, 28, 6, 3], [27, 15, 4, 6], [42, 32, 7, 5], [32, 43, 5, 6], [28, 30, 5, 2], [33, 21, 4, 2],
]);
const clinicWall = makeTexture({ colors: ["#bca892", "#c5b19c", "#9d8777", "#ae9886"], type: "concrete" }, 61);
paintMarks(clinicWall, "#a68f7e", [[2, 50, 17, 8], [5, 47, 8, 4], [42, 55, 18, 7], [51, 50, 9, 6], [31, 19, 7, 3]]);
paintMarks(clinicWall, "#8f776a", [[5, 54, 11, 4], [49, 58, 12, 4], [33, 20, 4, 2]]);

export const tones = {
  homeWindow: solid("#d0a76a"),
  adobe: new THREE.MeshToonMaterial({ map: materials.concrete.map, color: "#f3bdad", gradientMap: gradient }),
  awning: solid("#42918b"),
  water: solid("#3c9a9f"),
  waterLight: solid("#a0ded4"),
  roadStripe: solid("#d3aa66"),
  clinicPlaster: new THREE.MeshToonMaterial({ map: clinicWall, gradientMap: gradient }),
  clinicRoof: new THREE.MeshToonMaterial({ map: clinicRoofTexture, gradientMap: gradient }),
  shopTin: new THREE.MeshToonMaterial({ map: makeTexture({ colors: ["#716b65", "#8f8275", "#5d5861", "#956a50"], type: "metal" }, 207), gradientMap: gradient }),
  garageTin: new THREE.MeshToonMaterial({ map: makeTexture({ colors: ["#8e8580", "#a09589", "#696061", "#97694f"], type: "salvagedTin" }, 233), gradientMap: gradient }),
  dark: solid("#473849"),
  metal: solid("#625e67"),
  trim: solid("#d9bd91"),
  yellow: solid("#dda24c"),
  black: solid("#403540"),
  glass: solid("#38515e"),
  light: solid("#eac77b", true),
  red: solid("#a76847"),
  fabric: solid("#777e54"),
  stone: solid("#aa7e63"),
};

export const residentColors = Object.fromEntries(Object.entries({
  guard: { coat: "#81734e", sleeves: "#726342", skin: "#bd916b", trousers: "#49404b", accent: "#dfb977", gear: "#473646" },
  mechanic: { coat: "#ae6c4a", sleeves: "#cc8a54", skin: "#b4815d", trousers: "#375364", accent: "#d79643", gear: "#365e72" },
  medic: { coat: "#ead4b8", sleeves: "#dec6ad", skin: "#a77654", trousers: "#435767", accent: "#b34e44", gear: "#457473" },
  trader: { coat: "#4b8381", sleeves: "#487475", skin: "#a77357", trousers: "#50424a", accent: "#b75949", gear: "#91764e" },
}).map(([id, colors]) => [id, Object.fromEntries(Object.entries(colors).map(([name, color]) => [name, solid(color)]))]));
