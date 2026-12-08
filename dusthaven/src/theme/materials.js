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
    colors: ["#b6a57d", "#c0af87", "#a99973", "#ccba90"],
    type: "sand",
    note: "低对比的成片砂粒与裸露底色交替，保留可行走区域的视觉留白。",
  },
  rust: {
    name: "锈蚀铁皮",
    english: "OXIDIZED STEEL",
    colors: ["#926547", "#aa7550", "#744f3b", "#bd8c5e"],
    type: "metal",
    note: "锈蚀沿接缝和板材边缘聚集，用较大的色块表现剥落，压低零散噪点。",
  },
  teal: {
    name: "斑驳旧漆",
    english: "WEATHERED TEAL",
    colors: ["#587e72", "#698b7a", "#45675f", "#8a8b67"],
    type: "metal",
    note: "保留大面积褪色铜绿，在边缘露出金属底色。板缝提供有方向的节奏。",
  },
  concrete: {
    name: "破损混凝土",
    english: "AGED CONCRETE",
    colors: ["#a3a38b", "#b0ae96", "#8c917b", "#beb79c"],
    type: "concrete",
    note: "用裂缝、缺角和墙脚污渍表达老化，主体维持安静的大块面。",
  },
  wood: {
    name: "干燥旧木",
    english: "SALVAGED TIMBER",
    colors: ["#847353", "#9c8963", "#615b43", "#afa078"],
    type: "wood",
    note: "木纹沿结构延伸，板缝比细木纹更清楚。端面和边角单独强调厚度。",
  },
  grass: {
    name: "荒野枯草",
    english: "DRY SCRUB",
    colors: ["#8b9464", "#a5a573", "#727b52", "#b5ae79"],
    type: "grass",
    note: "草叶归纳为小型像素簇，疏密变化与裸土共同构成地表。",
  },
  asphalt: {
    name: "开裂沥青",
    english: "BROKEN ASPHALT",
    colors: ["#666c5c", "#747868", "#555e50", "#82846d"],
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
  for (let i = 0; i < 75; i++) {
    const x = Math.floor(random() * 64);
    const y = Math.floor(random() * 64);
    const width = 2 + Math.floor(random() * 5);
    const height = 1 + Math.floor(random() * 3);
    ctx.fillStyle = colors[1 + Math.floor(random() * 3)];
    ctx.fillRect(x, y, width, height);
    if (i % 3 === 0) ctx.fillRect(x + 1, y + height, Math.max(1, width - 2), 1);
  }
  if (def.type === "metal") {
    for (let x = 0; x < 64; x += 8) {
      ctx.fillStyle = colors[2];
      ctx.fillRect(x, 0, 1, 64);
      ctx.fillStyle = colors[1];
      ctx.fillRect(x + 1, 0, 1, 64);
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
        ctx.fillRect(
          Math.floor(random() * 64),
          y + 4 + Math.floor(random() * 9),
          4 + Math.floor(random() * 13),
          1,
        );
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

const clinicRoofTexture = makeTexture({ colors: ["#9b9275", "#a79d80", "#827e65", "#b0a284"], type: "concrete" }, 143);
const roofPaint = clinicRoofTexture.image.getContext("2d");
roofPaint.fillStyle = "#92573f";
for (const arm of [[15, 27, 34, 10], [27, 14, 10, 36]]) roofPaint.fillRect(...arm);
roofPaint.fillStyle = "#9b9275";
for (const [x, y, w, h] of [[15, 27, 5, 2], [27, 14, 3, 5], [43, 33, 6, 4], [33, 46, 4, 4], [29, 30, 3, 2]])
  roofPaint.fillRect(x, y, w, h);

export const tones = {
  homeWindow: solid("#d0a76a"),
  clinicPlaster: new THREE.MeshToonMaterial({ map: materials.concrete.map, color: "#fff0d6", gradientMap: gradient }),
  clinicRoof: new THREE.MeshToonMaterial({ map: clinicRoofTexture, gradientMap: gradient }),
  shopTin: new THREE.MeshToonMaterial({ map: makeTexture({ colors: ["#777b68", "#888978", "#656c5d", "#897c63"], type: "metal" }, 207), gradientMap: gradient }),
  dark: solid("#36463a"),
  metal: solid("#5a6559"),
  trim: solid("#d2c293"),
  yellow: solid("#d3ae57"),
  black: solid("#313c35"),
  glass: solid("#354f4d"),
  light: solid("#eac77b", true),
  red: solid("#a76847"),
  fabric: solid("#777e54"),
  stone: solid("#9a9476"),
};
