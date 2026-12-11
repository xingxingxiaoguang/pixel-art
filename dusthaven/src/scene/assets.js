import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { glyphRuns, layoutGlyphs } from "../../../isometric-pixel-template/src/core/glyphs.js";
import { materials, tones, solid, randomSeed } from "../theme/materials.js";
import signGlyphs from "../theme/sign-glyphs.json" with { type: "json" };

const tileMaterials = {
  "sand-tile": "sand",
  "grass-tile": "grass",
  "road-tile": "asphalt",
  "concrete-tile": "concrete",
  "flagstone-tile": "flagstone",
};

export function mesh(group, geometry, material, x = 0, y = 0, z = 0, rotation = null) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  if (rotation) object.rotation.set(...rotation);
  object.castShadow = true;
  object.receiveShadow = true;
  group.add(object);
  return object;
}

export function box(group, width, height, depth, x, y, z, material, rotation) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const uv = geometry.attributes.uv;
  const normals = geometry.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const verticalFace = Math.abs(normals.getY(i)) < 0.5;
    const surfaceWidth = Math.abs(normals.getX(i)) > 0.5 ? depth : width;
    uv.setXY(i, (uv.getX(i) * surfaceWidth) / 3, (uv.getY(i) * (verticalFace ? height : depth)) / 3);
  }
  return mesh(group, geometry, material, x, y, z, rotation);
}

export function cylinder(group, radiusTop, radiusBottom, height, x, y, z, material, sides = 8, rotation) {
  const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, sides);
  return mesh(group, geometry, material, x, y, z, rotation);
}

export function beam(group, start, end, thickness, material) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const length = a.distanceTo(b);
  const object = box(group, thickness, length, thickness, 0, 0, 0, material);
  object.position.copy(a).add(b).multiplyScalar(0.5);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  return object;
}

export function signTexture(
  text, background = "#d2c49c", color = "#46513b", width = 128, height = 32, pixelGap = null,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  context.fillStyle = context.strokeStyle = color;
  if (pixelGap === null) {
    context.strokeRect(2, 2, width - 4, height - 4);
    context.font = `bold ${Math.floor(height * 0.53)}px monospace`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, width / 2, height / 2 + 1, width - 12);
  } else {
    const layout = layoutGlyphs(signGlyphs, text, pixelGap);
    const left = Math.floor((width - layout.width) / 2), top = Math.floor((height - layout.height) / 2);
    for (const run of glyphRuns(layout)) context.fillRect(left + run.x, top + run.y, run.width, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = pixelGap === null ? THREE.NearestMipmapNearestFilter : THREE.NearestFilter;
  return new THREE.MeshToonMaterial({ map: texture, gradientMap: materials.sand.gradientMap });
}

const signs = {
  clinic: signTexture("CLINIC", "#bfa98e", "#715046", 34, 11, 1),
  garage: signTexture("REPAIR", "#a98c5c", "#443d39", 46, 11, 2),
  gate: signTexture("D U S T H A V E N", "#88473f", "#f0cf9f", 256, 40),
  market: signTexture("MART", "#4c7066", "#e3ca99", 28, 10, 1),
  basket: signTexture("▣", "#76513b", "#f0d6a1", 11, 9, 1),
  left: signTexture("← WATER", "#ab9b70", "#48543d"),
  right: signTexture("REPAIR →", "#8c9d77", "#384e3d"),
};

function plaque(group, material, width, height, x, y, z) {
  box(group, width + 0.12, height + 0.12, 0.14, x, y, z - 0.02, tones.dark);
  mesh(group, new THREE.PlaneGeometry(width, height), material, x, y, z + 0.06);
}

function windowFrame(group, x, y, z, width = 1.1, height = 1, glass = tones.glass) {
  box(group, width + 0.18, height + 0.18, 0.12, x, y, z, tones.dark);
  box(group, width, height, 0.14, x, y, z + 0.02, glass);
  box(group, width + 0.24, 0.12, 0.22, x, y - height / 2, z + 0.05, tones.trim);
  box(group, 0.06, height, 0.05, x, y, z + 0.11, tones.trim);
  box(group, width, 0.06, 0.05, x, y, z + 0.11, tones.trim);
}

function door(group, x, z, material = materials.wood) {
  box(group, 1.34, 2.2, 0.18, x, 1.24, z, tones.dark);
  box(group, 1.15, 2.02, 0.12, x, 1.18, z + 0.11, material);
  box(group, 0.1, 0.12, 0.12, x + 0.37, 1.13, z + 0.24, tones.yellow);
  box(group, 1.6, 0.18, 0.7, x, 0.16, z + 0.3, materials.concrete);
}

function roof(group, width, depth, y, material, slope = 0.14) {
  box(group, width, 0.18, depth, 0, y, 0, material, [slope, 0, 0]);
  for (let x = -width / 2 + 0.15; x < width / 2; x += 0.42) {
    box(group, 0.045, 0.05, depth, x, y + 0.11, 0, material, [slope, 0, 0]);
  }
  const halfDepth = depth / 2, rise = Math.sin(slope) * halfDepth;
  box(group, width + 0.1, 0.19, 0.14, 0, y + rise, -halfDepth, tones.dark);
  box(group, width + 0.1, 0.16, 0.14, 0, y - rise, halfDepth, tones.dark);
}

export function barrel(group, x, z, color = materials.rust, y = 0, scale = 1) {
  const bodyRadius = 0.43 * scale, hoopRadius = 0.445 * scale;
  cylinder(group, bodyRadius, bodyRadius, 1.15 * scale, x, y + 0.575 * scale, z, color, 12);
  for (const offset of [0.1, 0.36, 0.85, 1.08])
    cylinder(group, hoopRadius, hoopRadius, 0.055 * scale, x, y + offset * scale, z, tones.dark, 12);
  const capRadius = 0.07 * scale;
  cylinder(group, capRadius, capRadius, 0.03, x + 0.21 * scale, y + 1.16 * scale, z, tones.metal, 6);
}

export function crate(group, x, y, z, scale = 1) {
  box(group, scale, scale, scale, x, y + scale / 2, z, materials.wood);
  for (const offset of [-0.39, 0.39]) {
    const edgeX = x + offset * scale;
    box(group, scale * 1.05, 0.09, 0.09, x, y + scale * (0.5 + offset), z + scale * 0.51, tones.trim);
    box(group, 0.09, scale * 1.04, 0.09, edgeX, y + scale / 2, z + scale * 0.52, tones.trim);
    box(group, 0.1, 0.08, scale, edgeX, y + scale + 0.03, z, tones.trim);
  }
  const front = z + scale * 0.55;
  beam(group, [x - scale * 0.4, y + scale * 0.12, front], [x + scale * 0.4, y + scale * 0.88, front], 0.08, tones.trim);
}

function shelter(group) {
  box(group, 6.1, 0.3, 5.1, 0, 0.15, 0, materials.concrete);
  box(group, 5.7, 2.76, 4.6, 0, 1.68, 0, tones.adobe);
  box(group, 5.95, 0.18, 4.84, 0, 3.10, 0, materials.concrete);
  for (const x of [-2.86, 2.86]) box(group, 0.22, 0.45, 4.85, x, 3.31, 0, tones.adobe);
  for (const z of [-2.31, 2.31]) box(group, 5.55, 0.37, 0.22, 0, 3.27, z, tones.adobe);
  box(group, 0.48, 0.84, 0.45, -1.54, 3.62, -0.9, materials.rust);
  box(group, 0.65, 0.14, 0.63, -1.54, 4.08, -0.9, tones.dark);
  box(group, 2.14, 0.06, 1.15, 1.05, 3.23, 0.75, materials.wood, [0, 0.09, 0]);
  door(group, 0.82, 2.37, materials.teal);
  windowFrame(group, -1.46, 1.85, 2.36, 1.36, 1, tones.homeWindow);
  const sideWindow = new THREE.Group();
  sideWindow.position.x = 2.88;
  sideWindow.rotation.y = Math.PI / 2;
  windowFrame(sideWindow, 0.23, 1.85, 0, 1.45, 1, tones.homeWindow);
  group.add(sideWindow);
  box(group, 2.4, 0.11, 1.38, 0.82, 2.68, 2.89, tones.awning, [0.26, 0, 0]);
  box(group, 2.4, 0.19, 0.09, 0.82, 2.46, 3.55, tones.awning);
  for (const x of [-0.24, 1.88]) beam(group, [x, 2.49, 3.57], [x, 2.14, 2.34], 0.12, materials.wood);
}

function clinic(group) {
  const oxide = solid("#925f51"), enamel = solid("#ccba9d"), doorPaint = solid("#586c64");
  box(group, 6.2, 0.35, 5, 0, 0.175, 0, materials.concrete);
  box(group, 5.9, 2.75, 4.7, 0, 1.7, 0, tones.clinicPlaster);
  box(group, 6.18, 0.16, 4.98, 0, 3.14, 0, materials.concrete);
  mesh(group, new THREE.PlaneGeometry(6.14, 4.94), tones.clinicRoof, 0, 3.23, 0, [-Math.PI / 2, 0, 0]);
  box(group, 5.94, 0.4, 0.2, 0, 3.39, -2.36, tones.clinicPlaster);
  for (const x of [-2.93, 2.93]) box(group, 0.2, 0.4, 4.68, x, 3.39, 0, tones.clinicPlaster);
  const parapet = new THREE.Shape().moveTo(-3, 0).lineTo(3, 0).lineTo(3, 0.42)
    .lineTo(1.64, 0.42).lineTo(1.18, 1.16).lineTo(0.65, 1.46)
    .lineTo(-0.65, 1.46).lineTo(-1.18, 1.16).lineTo(-1.64, 0.42).lineTo(-3, 0.42).closePath();
  mesh(group, new THREE.ExtrudeGeometry(parapet, { depth: 0.28, bevelEnabled: false }), tones.clinicPlaster, 0, 3.17, 2.18);
  box(group, 0.10, 0.48, 4.7, 2.96, 0.57, 0, oxide);
  box(group, 5.91, 0.48, 0.10, 0, 0.57, 2.36, oxide);
  cylinder(group, 0.72, 0.72, 0.09, 0, 3.92, 2.49, oxide, 8, [Math.PI / 2, 0, 0]);
  box(group, 1.00, 0.30, 0.04, 0, 3.92, 2.55, enamel);
  box(group, 0.32, 1.00, 0.04, 0, 3.92, 2.554, enamel);
  box(group, 0.16, 0.085, 0.02, -0.425, 3.80, 2.575, oxide);
  box(group, 0.11, 0.13, 0.02, 0.11, 4.36, 2.579, oxide);
  box(group, 2.18, 2.2, 0.15, 0, 1.47, 2.40, tones.dark);
  for (const x of [-0.49, 0.49]) box(group, 0.9, 2.01, 0.08, x, 1.46, 2.5, doorPaint);
  for (const x of [-1.99, 1.99]) windowFrame(group, x, 1.84, 2.44, 1.06, 0.91);
  plaque(group, signs.clinic, 2.24, 0.58, 0, 2.85, 2.53);
  box(group, 2.82, 0.18, 0.78, 0, 2.53, 2.74, oxide, [0.19, 0, 0]);
  for (let i = 0; i < 3; i++) box(group, 2.53, 0.14, 0.54, 0, 0.07 + i * 0.14, 3.31 - i * 0.34, materials.concrete);
}

export function spannerGeometry(scale) {
  const outline = new THREE.Shape().moveTo(-0.96, 0).lineTo(-0.83, -0.17).lineTo(0.29, -0.17)
    .lineTo(0.63, -0.4).lineTo(1.02, -0.28).lineTo(0.71, 0).lineTo(1.02, 0.28)
    .lineTo(0.63, 0.4).lineTo(0.29, 0.17).lineTo(-0.83, 0.17).closePath();
  return new THREE.ExtrudeGeometry(outline, { depth: 0.12, bevelEnabled: false }).scale(scale, scale, scale);
}

function garageRoof(group) {
  const ridge = [-0.36, 4.91], eaves = [[-3.96, 3.62], [4.06, 3.55]];
  const tin = tones.garageTin, sheets = [tin, tones.shopTin, tin, materials.rust, tin];
  const overhangs = [0.07, -0.08, 0.16, -0.13, 0.06];
  for (const [side, [eaveX, eaveY]] of eaves.entries()) {
    for (const [i, extension] of overhangs.entries()) {
      const endX = eaveX + Math.sign(eaveX) * extension;
      const dx = endX - ridge[0], dy = eaveY - ridge[1];
      const z = -2.35 + i * 1.16, material = sheets[(i + side * 2) % sheets.length];
      box(group, Math.hypot(dx, dy) + 0.07, 0.17, i === 4 ? 1.42 : 1.21,
        ridge[0] + dx / 2, ridge[1] + dy / 2, z, material, [0, 0, Math.atan(dy / dx)]);
      for (const offset of [-0.31, 0.24]) {
        const ribZ = z + offset;
        beam(group, [ridge[0], ridge[1] + 0.10, ribZ], [endX, eaveY + 0.10, ribZ], 0.084, material);
      }
    }
    beam(group, [ridge[0], ridge[1] - 0.14, 2.72], [eaveX, eaveY - 0.12, 2.72], 0.22, materials.rust);
    beam(group, [eaveX * 0.75, 3.67, 2.72], [eaveX * 0.43, 4.23, 2.72], 0.15, tones.metal);
  }
  box(group, 0.32, 0.15, 5.93, ridge[0], ridge[1] + 0.095, 0.04, tones.shopTin);
  box(group, 0.59, 0.09, 0.98, 4.16, 3.49, 1.01, tin, [0.045, 0.06, -0.53]);
  const rear = new THREE.Shape().moveTo(-3.51, 3.49).lineTo(3.51, 3.49).lineTo(ridge[0], ridge[1] - 0.12).closePath();
  mesh(group, new THREE.ExtrudeGeometry(rear, { depth: 0.16, bevelEnabled: false }), tones.shopTin, 0, 0, -2.47);
}

function garage(group) {
  const tin = tones.garageTin, hoistPaint = solid("#c59451");
  box(group, 7.4, 0.2, 5.4, 0, 0.1, 0, materials.concrete);
  box(group, 5, 0.18, 1.25, 0, 0.09, 3.31, materials.concrete);
  box(group, 7, 3.76, 0.24, 0, 2.08, -2.42, tones.shopTin);
  for (const x of [-3.39, 3.39]) {
    box(group, 0.22, 3.48, 4.7, x, 1.94, 0, tin);
    box(group, 1.16, 3.45, 0.33, x * 0.86, 1.94, 2.33, tones.shopTin);
  }
  garageRoof(group);
  box(group, 0.065, 1.45, 1.42, 3.516, 1.06, -1.3, tones.shopTin);
  box(group, 0.065, 1.17, 0.82, 3.518, 0.88, 1.71, materials.rust);
  box(group, 7.22, 0.25, 0.36, 0, 3.65, 2.63, tones.dark);
  plaque(group, signs.garage, 3.8, 0.62, -0.19, 3.77, 2.85);
  for (const x of [-1, 1]) box(group, 0.29, 0.025, 4.05, x, 0.212, 1.87, tones.metal);
  box(group, 1.45, 0.88, 0.63, 2.22, 0.65, 1.38, materials.rust);
  box(group, 1.55, 0.12, 0.75, 2.22, 1.15, 1.38, tones.metal);
  mesh(group, spannerGeometry(1.34), tones.yellow, 3.51, 2.24, 0.28, [0, Math.PI / 2, 0.57]);
  const gantryZ = 3.19;
  for (const x of [-2.5, 2.5]) {
    box(group, 0.67, 0.24, 0.7, x, 0.28, gantryZ, tones.metal);
    beam(group, [x, 0.35, gantryZ], [x * 0.91, 3.09, gantryZ], 0.34, hoistPaint);
    beam(group, [x * 0.94, 2.30, gantryZ], [x * 0.63, 3.02, gantryZ], 0.17, hoistPaint);
  }
  box(group, 5.04, 0.33, 0.42, 0, 3.13, gantryZ, hoistPaint);
  box(group, 0.50, 0.29, 0.50, -0.55, 2.93, gantryZ, tones.dark);
  box(group, 0.09, 0.63, 0.09, -0.55, 2.54, gantryZ, tones.metal);
  mesh(group, new THREE.TorusGeometry(0.23, 0.085, 6, 10, 4.7), tones.trim, -0.55, 2.06, gantryZ, [0, 0, 1.05]);
  beam(group, [-0.55, 1.88, gantryZ], [-0.96, 1.49, gantryZ], 0.07, tones.metal);
  beam(group, [-0.55, 1.88, gantryZ], [-0.14, 1.49, gantryZ], 0.07, tones.metal);
  box(group, 1.14, 0.44, 0.74, -0.55, 1.27, gantryZ, tones.metal);
  for (const x of [-0.90, -0.55, -0.20]) cylinder(group, 0.12, 0.14, 0.18, x, 1.54, gantryZ, tones.trim);
}

function market(group) {
  const band = solid("#56776f"), fadedStripe = solid("#aa785b");
  box(group, 5.74, 0.23, 4.99, 0, 0.115, 0.39, materials.concrete);
  box(group, 5.42, 2.73, 0.22, 0, 1.57, -1.95, tones.clinicPlaster);
  for (const x of [-2.62, 2.62]) box(group, 0.18, 2.73, 4.12, x, 1.57, 0, tones.clinicPlaster);
  box(group, 5.54, 0.18, 4.24, 0, 2.98, 0, materials.asphalt);
  for (const x of [-2.68, 2.68]) box(group, 0.19, 0.34, 4.24, x, 3.18, 0, tones.clinicPlaster);
  box(group, 5.42, 0.34, 0.19, 0, 3.18, -2.04, tones.clinicPlaster);
  box(group, 5.62, 0.61, 0.46, 0, 2.99, 2.05, band);
  box(group, 5.69, 0.11, 0.49, 0, 2.74, 2.06, fadedStripe);
  box(group, 0.12, 0.11, 1.60, 2.73, 2.74, 1.24, fadedStripe);
  for (const [x, width] of [[-1.42, 2.72], [1.64, 2.28]]) box(group, width, 0.075, 0.05, x, 3.25, 2.29, tones.trim);
  plaque(group, signs.market, 3.78, 0.60, -0.22, 3.01, 2.32);
  box(group, 1.83, 0.065, 0.94, -0.94, 3.105, 0.78, tones.shopTin, [0, 0.12, 0]);
  box(group, 1.17, 0.58, 0.82, 1.40, 3.31, -0.69, tones.garageTin);
  box(group, 1.26, 0.11, 0.91, 1.40, 3.62, -0.69, materials.rust);
  for (const y of [3.19, 3.32, 3.45]) box(group, 0.75, 0.042, 0.03, 1.40, y, -0.264, tones.dark);
  box(group, 3.00, 0.60, 0.22, -1.20, 0.53, 2.05, tones.clinicPlaster);
  box(group, 2.80, 1.77, 0.12, -1.15, 1.66, 1.69, solid("#66574a"));
  for (const x of [-2.50, -1.29, 0.30]) box(group, 0.10, 1.82, 0.18, x, 1.71, 2.15, tones.metal);
  for (const y of [0.94, 1.53]) box(group, 2.68, 0.10, 0.44, -1.08, y, 1.94, materials.wood);
  for (const [i, [x, width, color]] of [
    [-2.09, 0.50, tones.trim], [-1.57, 0.34, fadedStripe], [-0.95, 0.38, band],
    [-0.50, 0.35, tones.yellow], [-0.08, 0.31, tones.trim],
  ].entries()) {
    box(group, width, 0.31 + 0.05 * (i % 2), 0.27, x, 1.16, 2, color);
    cylinder(group, width * 0.32, width * 0.37, 0.29 + 0.07 * (i % 3), x, 1.77 - 0.02 * (i % 2), 1.94, color);
  }
  box(group, 0.86, 0.23, 0.10, -2.00, 0.96, 2.25, materials.wood, [0, 0, 0.09]);
  box(group, 0.59, 2.40, 0.22, 2.42, 1.43, 2.05, tones.clinicPlaster);
  for (const x of [0.35, 2.06]) box(group, 0.17, 2.39, 0.24, x, 1.43, 2.18, band);
  box(group, 1.88, 0.20, 0.43, 1.20, 2.57, 2.22, band);
  box(group, 1.24, 0.08, 0.13, 1.22, 2.48, 2.38, tones.light);
  box(group, 1.51, 0.026, 0.54, 1.20, 0.244, 2.59, solid("#947b58"));
  const leaf = new THREE.Group();
  leaf.position.set(0.43, 0, 2.10);
  leaf.rotation.y = 1.14;
  box(leaf, 1.46, 2.20, 0.08, 0.73, 1.33, 0, band);
  box(leaf, 1.25, 1.65, 0.10, 0.73, 1.50, 0, tones.glass);
  box(leaf, 0.12, 0.32, 0.12, 1.27, 1.23, 0.065, tones.trim);
  group.add(leaf);
  const blade = new THREE.Group();
  blade.position.set(2.47, 2.76, 2.75);
  blade.rotation.y = 1.0;
  group.add(blade);
  box(group, 0.12, 0.12, 1.10, 2.47, 3.23, 2.66, tones.dark);
  plaque(blade, signs.basket, 1.06, 0.90, 0, 0, 0);
  box(group, 0.10, 1.31, 1.23, 2.74, 1.10, 0.41, tones.shopTin);
  box(group, 0.69, 1.45, 0.71, 2.94, 0.82, 1.48, materials.teal);
  box(group, 0.52, 0.75, 0.045, 2.94, 1.05, 1.86, tones.glass);
  crate(group, -1.96, 0.02, 2.82, 0.68);
}

function waterTower(group) {
  for (const x of [-1.62, 1.62])
    for (const z of [-1.62, 1.62]) {
      box(group, 0.85, 0.25, 0.85, x, 0.125, z, materials.concrete);
      beam(group, [x, 0.2, z], [x * 0.84, 4.5, z * 0.84], 0.27, tones.dark);
    }
  for (const z of [-1.60, 1.60]) {
    beam(group, [-1.57, 0.65, z], [1.39, 4.39, z * 0.86], 0.16, tones.metal);
    beam(group, [1.57, 0.65, z], [-1.39, 4.39, z * 0.86], 0.16, tones.metal);
  }
  cylinder(group, 2.16, 2.16, 0.26, 0, 4.47, 0, materials.wood, 16);
  cylinder(group, 2.0, 2.0, 3.65, 0, 6.39, 0, materials.teal, 16);
  for (const y of [4.68, 4.94, 7.97, 8.23]) cylinder(group, 2.04, 2.04, 0.14, 0, y, 0, tones.metal, 16);
  cylinder(group, 0.62, 2.03, 0.63, 0, 8.55, 0, materials.teal, 16);
  cylinder(group, 0.48, 0.53, 0.22, 0, 8.94, 0, tones.metal, 12);
  const ladderX = 2.18;
  for (const z of [-0.31, 0.31]) box(group, 0.1, 4.68, 0.10, ladderX, 2.34, z, tones.metal);
  for (let y = 0.4; y < 4.6; y += 0.37) box(group, 0.10, 0.085, 0.68, ladderX, y, 0, tones.trim);
  const drop = new THREE.Shape().moveTo(0, 1.1).lineTo(0.68, 0.04)
    .quadraticCurveTo(0.97, -0.87, 0, -0.88).quadraticCurveTo(-0.97, -0.87, -0.68, 0.04).closePath();
  mesh(group, new THREE.ShapeGeometry(drop), tones.trim, 1.25, 6.35, 1.58, [0, 0.63, 0]);
  beam(group, [-0.72, 4.68, 1.42], [-0.72, 3.62, 1.92], 0.30, tones.metal);
  beam(group, [-0.72, 3.7, 1.92], [-0.72, 0.08, 1.92], 0.24, materials.teal);
}

function watchtower(group) {
  for (const x of [-1.25, 1.25])
    for (const z of [-1.25, 1.25])
      box(group, 0.18, 4.2, 0.18, x, 2.1, z, materials.wood);
  beam(group, [-1.25, 0.5, -1.25], [1.25, 3.6, -1.25], 0.14, materials.wood);
  beam(group, [1.25, 0.5, -1.25], [-1.25, 3.6, -1.25], 0.14, materials.wood);
  box(group, 3.2, 0.2, 3.2, 0, 3.5, 0, materials.wood);
  for (const x of [-1.4, 1.4]) {
    box(group, 0.12, 2.3, 0.12, x, 4.6, -1.4, tones.metal);
    box(group, 0.12, 2.3, 0.12, x, 4.6, 1.4, tones.metal);
    box(group, 0.1, 0.8, 2.9, x, 4, 0, materials.teal);
  }
  box(group, 2.9, 0.8, 0.1, 0, 4, -1.4, materials.teal);
  box(group, 2.9, 0.5, 0.1, 0, 3.85, 1.4, materials.teal);
  roof(group, 3.6, 3.6, 5.6, materials.rust, 0.1);
  for (const x of [-0.4, 0.4])
    beam(group, [x, 0, 2], [x, 3.5, 1.4], 0.08, tones.metal);
  for (let i = 0; i < 10; i++)
    box(group, 0.8, 0.07, 0.07, 0, i * 0.35 + 0.2, 2 - i * 0.06, tones.trim);
  cylinder(group, 0.25, 0.35, 0.5, 0.7, 4.65, 1.3, tones.yellow, 8, [
    Math.PI / 2,
    0,
    0,
  ]);
}

function gate(group) {
  const booth = new THREE.Group();
  box(booth, 2.7, 0.2, 2.5, 0, 0.1, 0, materials.concrete);
  box(booth, 2.5, 2.3, 2.3, 0, 1.35, 0, materials.teal);
  door(booth, 0, 1.2, materials.wood);
  windowFrame(booth, 0, 1.65, -1.22, 1.6, 0.8);
  roof(booth, 2.9, 2.8, 2.65, materials.rust, 0.06);
  booth.position.set(-5.2, 0, 0);
  booth.rotation.y = Math.PI;
  group.add(booth);
  for (const x of [-3.5, 3.5]) {
    box(group, 0.85, 0.7, 1.2, x, 0.35, 0, materials.concrete);
    box(group, 0.48, 4.8, 0.5, x, 2.5, 0, materials.wood);
    box(group, 0.65, 0.6, 0.6, x, 0.9, 0, tones.yellow);
    beam(group, [x, 3.5, 0], [x * 0.7, 4.8, 0], 0.15, tones.metal);
  }
  box(group, 8, 0.23, 0.6, 0, 4.9, 0, materials.wood);
  plaque(group, signs.gate, 5.8, 0.9, 0, 4.65, 0.4);
  for (const x of [-2.6, 2.6]) {
    box(group, 0.15, 0.55, 0.15, x, 5.3, 0, tones.metal);
    box(group, 0.48, 0.25, 0.4, x, 5.6, 0.1, tones.dark);
    box(group, 0.38, 0.15, 0.05, x, 5.58, 0.33, tones.light);
  }
}

function bus(group) {
  box(group, 2.8, 0.5, 6.8, 0, 0.65, 0, tones.dark);
  box(group, 3, 1.95, 6.8, 0, 1.85, 0, materials.teal);
  box(group, 3.08, 0.3, 6.9, 0, 2.91, 0, tones.trim);
  box(group, 3.03, 0.18, 6.85, 0, 1.28, 0, tones.yellow);
  for (const x of [-1.53, 1.53]) {
    for (let z = -2.4; z <= 2.4; z += 1.2) {
      box(group, 0.06, 0.8, 0.95, x, 2.2, z, tones.glass);
      box(group, 0.08, 0.06, 1.02, x, 1.78, z, tones.trim);
    }
    for (const z of [-2.2, 2.1])
      cylinder(group, 0.53, 0.53, 0.3, x, 0.57, z, tones.black, 12, [
        0,
        0,
        Math.PI / 2,
      ]);
  }
  box(group, 2.65, 0.85, 0.05, 0, 2.25, 3.43, tones.glass);
  box(group, 0.08, 0.85, 0.07, 0, 2.25, 3.47, tones.trim);
  for (const x of [-1, 1])
    box(group, 0.33, 0.23, 0.08, x, 1.2, 3.45, tones.light);
  box(group, 3.15, 0.17, 0.2, 0, 0.8, 3.45, tones.metal);
  box(group, 0.08, 1.85, 0.85, 1.57, 1.6, 2.15, tones.dark);
  box(group, 0.1, 1.65, 0.7, 1.62, 1.6, 2.15, materials.teal);
  box(group, 0.05, 0.6, 0.54, 1.69, 2, 2.15, tones.glass);
  box(group, 0.08, 0.07, 0.15, 1.7, 1.4, 2.4, tones.trim);
  box(group, 0.6, 0.15, 1.05, 1.75, 0.35, 2.15, tones.yellow);
  crate(group, -0.6, 3.08, -1.5, 0.9);
  crate(group, 0.6, 3.08, -1.3, 0.8);
  box(group, 2, 0.35, 1.3, 0, 3.25, 1.2, materials.canvas);
}

function generator(group) {
  box(group, 2.1, 0.2, 1.3, 0, 0.1, 0, tones.dark);
  box(group, 1.8, 1.12, 1.08, 0, 0.73, 0, materials.teal);
  box(group, 0.45, 0.75, 0.05, 0.55, 0.78, 0.56, tones.dark);
  for (let y = 0.45; y < 1.1; y += 0.1)
    box(group, 0.6, 0.04, 0.08, -0.4, y, 0.58, tones.dark);
  box(group, 0.18, 0.18, 0.07, 0.55, 0.95, 0.6, tones.light);
  box(group, 0.16, 0.16, 0.07, 0.55, 0.65, 0.6, tones.red);
  cylinder(group, 0.08, 0.08, 0.9, -0.65, 1.45, -0.25, tones.metal);
  box(group, 0.6, 0.1, 0.1, 0.2, 1.4, 0, tones.dark);
  for (const x of [-0.75, 0.75])
    cylinder(group, 0.2, 0.2, 1.3, x, 0.2, 0, tones.black, 8, [
      Math.PI / 2,
      0,
      0,
    ]);
}

function well(group) {
  cylinder(group, 1.97, 2.10, 0.25, 0, 0.125, 0, materials.concrete, 12);
  cylinder(group, 1.64, 1.64, 0.22, 0, 0.36, 0, tones.water, 12);
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6, x = Math.cos(angle) * 1.66, z = Math.sin(angle) * 1.66;
    const yaw = -angle - Math.PI / 2;
    box(group, 0.90, 0.52, 0.36, x, 0.40, z, materials.concrete, [0, yaw, 0]);
    box(group, 0.92, 0.13, 0.44, x, 0.71, z, i % 4 ? tones.trim : tones.stone, [0, yaw, 0]);
  }
  cylinder(group, 0.21, 0.32, 1.68, -0.22, 0.99, -0.85, materials.teal);
  cylinder(group, 0.22, 0.22, 0.16, -0.22, 1.86, -0.85, tones.trim);
  beam(group, [-0.22, 1.63, -0.86], [-0.22, 1.46, -0.10], 0.24, materials.teal);
  beam(group, [-0.22, 1.47, -0.10], [-0.13, 0.50, 0.04], 0.13, tones.waterLight);
  for (const [x, z, width] of [[0.16, 0.52, 0.77], [-0.54, 0.2, 0.40], [0.63, -0.41, 0.47]])
    box(group, width, 0.02, 0.10, x, 0.48, z, tones.waterLight, [0, 0.18, 0]);
  box(group, 1.54, 0.23, 0.67, 0.02, 0.11, 1.84, materials.concrete);
}

function shadeShelter(group) {
  for (const x of [-2.05, 2.05]) for (const z of [-1.49, 1.49]) {
    cylinder(group, 0.30, 0.33, 0.32, x, 0.16, z, materials.concrete, 8);
    beam(group, [x, 0.26, z], [x, z > 0 ? 2.51 : 3.12, z], 0.16, materials.wood);
  }
  const fabric = new THREE.PlaneGeometry(4.35, 3.13, 8, 4).rotateX(-Math.PI / 2);
  const p = fabric.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, 2.85 - z * 0.20 - 0.33 * Math.cos(x * Math.PI / 4.35));
  }
  fabric.computeVertexNormals();
  mesh(group, fabric, tones.awning);
  box(group, 3, 0.18, 0.57, 0, 0.67, -0.9, materials.wood);
  for (const x of [-1, 1]) box(group, 0.28, 0.59, 0.52, x, 0.30, -0.9, materials.concrete);
}

function approach(group) {
  const shape = new THREE.Shape().moveTo(-4, 10).lineTo(4, 10).lineTo(4, -7)
    .lineTo(3.1, -10).lineTo(-3.3, -10).lineTo(-4, -7).closePath();
  const paving = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  const positions = paving.attributes.position, uv = paving.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, positions.getX(i) / 4, -(positions.getZ(i) + 10) / 4);
  mesh(group, paving, materials.asphalt, 0, 0.007, 0);
  for (let z = -9; z < 8; z += 3.5) box(group, 0.25, 0.015, 1.44, 0, 0.009, z, tones.roadStripe);
}

function lamp(group) {
  box(group, 0.5, 0.2, 0.5, 0, 0.1, 0, materials.concrete);
  cylinder(group, 0.055, 0.09, 4.2, 0, 2.25, 0, tones.dark);
  beam(group, [0, 4.35, 0], [0.7, 4.55, 0], 0.09, tones.dark);
  box(group, 0.65, 0.15, 0.4, 0.75, 4.52, 0, tones.metal);
  box(group, 0.5, 0.08, 0.31, 0.75, 4.42, 0, tones.light);
  box(group, 0.15, 0.65, 0.16, 0, 1.4, 0, tones.yellow);
}

function fence(group) {
  for (const x of [-1.9, 1.9])
    box(group, 0.15, 2.1, 0.15, x, 1.05, 0, materials.wood);
  for (const y of [0.6, 1.55])
    box(group, 4, 0.13, 0.15, 0, y, -0.09, tones.dark);
  for (let i = 0; i < 6; i++)
    box(
      group,
      0.65,
      1.5 + (i % 3) * 0.16,
      0.08,
      -1.65 + i * 0.66,
      1,
      0.05,
      i % 3 ? materials.rust : materials.teal,
      [0, 0, (i % 2 ? 1 : -1) * 0.04],
    );
}

function solar(group) {
  for (const x of [-1.15, 1.15]) {
    box(group, 0.1, 0.7, 0.1, x, 0.35, 0.65, tones.metal);
    box(group, 0.1, 1.4, 0.1, x, 0.7, -0.65, tones.metal);
  }
  const panel = new THREE.Group();
  box(panel, 3.1, 0.12, 1.9, 0, 0, 0, tones.trim);
  box(panel, 2.95, 0.05, 1.75, 0, 0.09, 0, solid("#344d53"));
  for (let x = -1.4; x < 1.5; x += 0.49)
    box(panel, 0.025, 0.02, 1.75, x, 0.12, 0, solid("#82968a"));
  for (let z = -0.85; z < 0.9; z += 0.44)
    box(panel, 2.95, 0.02, 0.025, 0, 0.12, z, solid("#82968a"));
  panel.position.y = 1.03;
  panel.rotation.x = 0.39;
  group.add(panel);
}

function scrap(group) {
  box(group, 1.6, 0.12, 1.3, 0, 0.15, 0, materials.rust, [0.1, 0.3, 0.1]);
  box(group, 1.1, 0.1, 0.7, 0.2, 0.4, 0, materials.teal, [0.25, -0.7, 0.25]);
  const tire = new THREE.TorusGeometry(0.36, 0.14, 5, 10);
  mesh(group, tire, tones.black, -0.4, 0.35, 0.5, [Math.PI / 2 + 0.3, 0.1, 0]);
  cylinder(group, 0.12, 0.12, 1.1, 0.4, 0.35, 0.3, tones.metal, 6, [0, 0, 1.4]);
  box(group, 0.4, 0.35, 0.3, -0.3, 0.55, -0.3, tones.yellow);
}

function campfire(group) {
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const rock = new THREE.DodecahedronGeometry(0.24, 0);
    mesh(group, rock, tones.stone, Math.cos(angle) * 0.7, 0.17, Math.sin(angle) * 0.7);
  }
  cylinder(group, 0.12, 0.12, 1, 0, 0.2, 0, materials.wood, 6, [0, 0, 1.6]);
  cylinder(group, 0.12, 0.12, 1, 0, 0.3, 0, materials.wood, 6, [1.6, 0, 0.4]);
  mesh(group, new THREE.ConeGeometry(0.35, 0.9, 5), solid("#c38338", true), 0, 0.65, 0);
  mesh(group, new THREE.ConeGeometry(0.19, 0.65, 4), solid("#e0bc62", true), 0.1, 0.55, 0.12);
}

function sign(group) {
  box(group, 0.16, 2.6, 0.16, 0, 1.3, 0, materials.wood);
  plaque(group, signs.left, 1.7, 0.45, -0.1, 2.2, 0.08);
  plaque(group, signs.right, 1.6, 0.43, 0.2, 1.65, 0.1);
}

function rocks(group, random) {
  for (let i = 0; i < 7; i++) {
    const radius = i < 2 ? 0.85 + random() * 0.5 : 0.2 + random() * 0.45;
    const object = mesh(
      group,
      new THREE.DodecahedronGeometry(radius, 0),
      solid(["#a6a081", "#928e72", "#b4a885"][i % 3]),
      (random() - 0.5) * 2.7,
      radius * 0.45,
      (random() - 0.5) * 2.1,
    );
    object.scale.set(1.2, 0.9, 0.8);
    object.rotation.set(random() * 0.7, random() * 5, random() * 0.4);
  }
}

function cliff(group, random) {
  for (let i = 0; i < 4; i++) {
    const x = ((i % 2) - 0.5) * 2.3;
    const z = (Math.floor(i / 2) - 0.5) * 1.8;
    const height = 3.5 + random() * 1.9;
    const radius = 1.8 + random() * 0.5;
    for (let layer = 0; layer < 4; layer++) {
      const h = height / 4;
      const r = radius * (1 - layer * 0.08);
      const object = cylinder(
        group,
        r * 0.93,
        r,
        h,
        x,
        h * (layer + 0.5),
        z,
        solid(["#8b5f53", "#a06b56", "#b47c60", "#c28c6b"][layer]),
        5,
      );
      object.rotation.y = i * 0.8;
    }
  }
}

export function grassTuft(group, x, z, scale = 1, color = "#8c9564") {
  const geometry = new THREE.BufferGeometry();
  const vertices = [];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7;
    const dx = Math.cos(a) * 0.22 * scale;
    const dz = Math.sin(a) * 0.22 * scale;
    const height = (0.3 + i * 0.08) * scale;
    const left = [x - dx, 0, z - dz], right = [x + dx, 0, z + dz];
    const tip = [x + dx * 1.7, height, z + dz * 1.7];
    vertices.push(...left, ...right, ...tip, ...right, ...left, ...tip);
  }
  const uv = new Float32Array((vertices.length / 3) * 2);
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  mesh(group, geometry, solid(color));
}

function cactus(group) {
  const green = solid("#6f8055");
  cylinder(group, 0.2, 0.25, 2.4, 0, 1.2, 0, green, 6);
  mesh(group, new THREE.SphereGeometry(0.2, 6, 4), green, 0, 2.4, 0);
  beam(group, [-0.05, 1.3, 0], [-0.65, 1.3, 0], 0.23, green);
  cylinder(group, 0.12, 0.14, 0.8, -0.65, 1.7, 0, green, 6);
  beam(group, [0, 1.7, 0], [0.55, 1.7, 0], 0.21, green);
  cylinder(group, 0.1, 0.12, 0.6, 0.55, 2, 0, green, 6);
  for (let i = 0; i < 4; i++)
    grassTuft(group, Math.cos(i * 1.7) * 0.8, Math.sin(i * 1.7) * 0.8, 1.2);
}

export function mergeStatic(group) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  group.traverse((object) => {
    if (!object.isMesh) return;
    const material = object.material;
    let geometry = object.geometry.clone().applyMatrix4(object.matrixWorld);
    if (geometry.index) {
      const expanded = geometry.toNonIndexed();
      geometry.dispose();
      geometry = expanded;
    }
    for (const name of Object.keys(geometry.attributes)) {
      if (!["position", "normal", "uv"].includes(name))
        geometry.deleteAttribute(name);
    }
    if (!buckets.has(material)) buckets.set(material, []);
    buckets.get(material).push(geometry);
  });
  const result = new THREE.Group();
  for (const [material, geometries] of buckets) {
    const combined = mergeGeometries(geometries);
    mesh(result, combined, material);
    geometries.forEach((geometry) => geometry.dispose());
  }
  group.traverse((object) => {
    if (object.isMesh) object.geometry.dispose();
  });
  return result;
}

const factories = {
  shelter,
  clinic,
  garage,
  market,
  watertower: waterTower,
  watchtower,
  gate,
  bus,
  generator,
  well,
  "shade-shelter": shadeShelter,
  approach,
  lamp,
  fence,
  solar,
  scrap,
  campfire,
  sign,
  rocks,
  cliff,
  cactus,
  barrels(group) {
    barrel(group, -0.45, 0.1);
    barrel(group, 0.45, -0.35, materials.teal, 0, 0.9);
  },
  crates(group) {
    crate(group, -0.4, 0, 0.2);
    crate(group, 0.5, 0, -0.4, 0.85);
    crate(group, -0.3, 1, 0.15, 0.65);
  },
};
const assetCache = new Map();

export function createAsset(id) {
  if (!assetCache.has(id)) {
    const tile = tileMaterials[id];
    if (!tile && !Object.hasOwn(factories, id)) throw new Error(`Unknown asset: ${id}`);
    const group = new THREE.Group();
    if (tile) {
      box(group, 2, 0.25, 2, 0, -0.125, 0, materials[tile]);
      if (tile === "grass")
        for (let i = 0; i < 6; i++)
          grassTuft(
            group,
            Math.cos(i * 2.4) * 0.7,
            Math.sin(i * 2.4) * 0.7,
            0.8,
          );
    } else factories[id](group, randomSeed(44));
    const merged = mergeStatic(group);
    if (id === "approach") for (const part of merged.children) part.castShadow = false;
    merged.userData.assetId = id;
    assetCache.set(id, merged);
  }
  return assetCache.get(id).clone();
}
