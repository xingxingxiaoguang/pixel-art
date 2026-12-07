import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { materials, tones, solid, randomSeed } from "../theme/materials.js";

const tileMaterials = {
  "sand-tile": "sand",
  "grass-tile": "grass",
  "road-tile": "asphalt",
  "concrete-tile": "concrete",
};

export function mesh(
  group,
  geometry,
  material,
  x = 0,
  y = 0,
  z = 0,
  rotation = null,
) {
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
    uv.setXY(
      i,
      (uv.getX(i) * surfaceWidth) / 3,
      (uv.getY(i) * (verticalFace ? height : depth)) / 3,
    );
  }
  return mesh(group, geometry, material, x, y, z, rotation);
}

export function cylinder(
  group,
  radiusTop,
  radiusBottom,
  height,
  x,
  y,
  z,
  material,
  sides = 8,
  rotation,
) {
  return mesh(
    group,
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, sides),
    material,
    x,
    y,
    z,
    rotation,
  );
}

export function beam(group, start, end, thickness, material) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const object = box(
    group,
    thickness,
    a.distanceTo(b),
    thickness,
    0,
    0,
    0,
    material,
  );
  object.position.copy(a).add(b).multiplyScalar(0.5);
  object.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    b.sub(a).normalize(),
  );
  return object;
}

export function signTexture(
  text,
  background = "#d2c49c",
  color = "#46513b",
  width = 128,
  height = 32,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  context.strokeStyle = color;
  context.strokeRect(2, 2, width - 4, height - 4);
  context.fillStyle = color;
  context.font = `bold ${Math.floor(height * 0.53)}px monospace`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, width / 2, height / 2 + 1, width - 12);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapNearestFilter;
  return new THREE.MeshToonMaterial({
    map: texture,
    gradientMap: materials.sand.gradientMap,
  });
}

const signs = {
  home: signTexture("SHELTER 07"),
  garage: signTexture("SALVAGE & REPAIR", "#d0b16b", "#47513a", 192),
  clinic: signTexture("+ CLINIC", "#c2c7ad", "#875c45"),
  gate: signTexture("D U S T H A V E N", "#577768", "#e2d7a8", 256, 40),
  market: signTexture("SUPPLIES", "#b2aa79", "#47523c"),
  water: signTexture("WATER 07", "#668678", "#ddd6ad"),
  left: signTexture("← WATER", "#ab9b70", "#48543d"),
  right: signTexture("REPAIR →", "#8c9d77", "#384e3d"),
};

function plaque(group, material, width, height, x, y, z) {
  box(group, width + 0.12, height + 0.12, 0.14, x, y, z - 0.02, tones.dark);
  mesh(group, new THREE.PlaneGeometry(width, height), material, x, y, z + 0.06);
}

function windowFrame(group, x, y, z, width = 1.1, height = 1) {
  box(group, width + 0.18, height + 0.18, 0.12, x, y, z, tones.dark);
  box(group, width, height, 0.14, x, y, z + 0.02, tones.glass);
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
  box(
    group,
    width + 0.1,
    0.19,
    0.14,
    0,
    y + (Math.sin(slope) * depth) / 2,
    -depth / 2,
    tones.dark,
  );
  box(
    group,
    width + 0.1,
    0.16,
    0.14,
    0,
    y - (Math.sin(slope) * depth) / 2,
    depth / 2,
    tones.dark,
  );
}

export function barrel(group, x, z, color = materials.rust, y = 0, scale = 1) {
  cylinder(
    group,
    0.43 * scale,
    0.43 * scale,
    1.15 * scale,
    x,
    y + 0.575 * scale,
    z,
    color,
    12,
  );
  for (const offset of [0.1, 0.36, 0.85, 1.08])
    cylinder(
      group,
      0.445 * scale,
      0.445 * scale,
      0.055 * scale,
      x,
      y + offset * scale,
      z,
      tones.dark,
      12,
    );
  cylinder(
    group,
    0.07 * scale,
    0.07 * scale,
    0.03,
    x + 0.21 * scale,
    y + 1.16 * scale,
    z,
    tones.metal,
    6,
  );
}

export function crate(group, x, y, z, scale = 1) {
  box(group, scale, scale, scale, x, y + scale / 2, z, materials.wood);
  for (const offset of [-0.39, 0.39]) {
    box(
      group,
      scale * 1.05,
      0.09,
      0.09,
      x,
      y + scale * (0.5 + offset),
      z + scale * 0.51,
      tones.trim,
    );
    box(
      group,
      0.09,
      scale * 1.04,
      0.09,
      x + offset * scale,
      y + scale / 2,
      z + scale * 0.52,
      tones.trim,
    );
    box(
      group,
      0.1,
      0.08,
      scale,
      x + offset * scale,
      y + scale + 0.03,
      z,
      tones.trim,
    );
  }
  beam(
    group,
    [x - scale * 0.4, y + scale * 0.12, z + scale * 0.55],
    [x + scale * 0.4, y + scale * 0.88, z + scale * 0.55],
    0.08,
    tones.trim,
  );
}

function shelter(group) {
  box(group, 6.1, 0.3, 5.1, 0, 0.15, 0, materials.concrete);
  box(group, 5.7, 2.8, 4.6, 0, 1.7, 0, materials.concrete);
  box(group, 1.95, 2.6, 0.06, -1.7, 1.65, 2.34, materials.teal);
  box(group, 0.08, 2.8, 4.5, 2.9, 1.65, 0, materials.teal);
  for (const x of [-2.9, 0.2, 2.9])
    box(group, 0.13, 2.9, 0.13, x, 1.65, 2.4, materials.wood);
  door(group, 0.7, 2.37);
  windowFrame(group, -1.6, 1.8, 2.4, 1.25, 0.9);
  roof(group, 6.3, 5.3, 3.25, materials.rust);
  plaque(group, signs.home, 1.75, 0.4, 0.65, 2.8, 2.5);
  box(group, 1.9, 0.12, 1.25, 0.7, 2.55, 3.05, materials.teal, [0.1, 0, 0]);
  box(group, 0.4, 1.1, 0.4, -1.7, 3.65, -1, tones.metal);
  cylinder(group, 0.27, 0.27, 0.12, -1.7, 4.2, -1, tones.dark);
  crate(group, 2.2, 0.3, 2.75, 0.65);
}

function clinic(group) {
  box(group, 6.2, 0.35, 5, 0, 0.175, 0, materials.concrete);
  box(group, 5.9, 2.85, 4.7, 0, 1.76, 0, solid("#bbb99c"));
  box(group, 6, 0.65, 4.75, 0, 0.68, 0, materials.teal);
  roof(group, 6.4, 5.25, 3.35, materials.teal, 0.08);
  door(group, -0.45, 2.42, materials.teal);
  windowFrame(group, 1.8, 1.9, 2.42, 1.5, 1);
  box(group, 0.25, 1, 0.1, -2.1, 1.85, 2.47, tones.red);
  box(group, 0.8, 0.25, 0.1, -2.1, 1.85, 2.49, tones.red);
  plaque(group, signs.clinic, 2.2, 0.5, -0.5, 2.87, 2.51);
  box(group, 3.4, 0.12, 1.75, -0.5, 2.7, 3.15, materials.canvas, [0.12, 0, 0]);
  for (const x of [-2.05, 1.05])
    box(group, 0.08, 2.6, 0.08, x, 1.3, 3.9, tones.metal);
  box(group, 1.3, 0.42, 0.8, 1.75, 3.7, -0.7, tones.metal);
  for (let i = 0; i < 4; i++)
    box(group, 1.1, 0.04, 0.04, 1.75, 3.6 + i * 0.08, -0.27, tones.dark);
}

function garage(group) {
  box(group, 7.4, 0.3, 5.4, 0, 0.15, 0, materials.concrete);
  box(group, 7, 3.4, 4.7, 0, 1.95, -0.15, materials.teal);
  box(group, 3.3, 2.7, 0.12, -0.55, 1.65, 2.23, tones.dark);
  for (let y = 2.7; y < 3.4; y += 0.13)
    box(group, 3.35, 0.08, 0.2, -0.55, y, 2.33, materials.rust);
  for (const x of [-2.3, 1.22])
    box(group, 0.18, 3, 0.25, x, 1.75, 2.3, tones.trim);
  box(group, 2.8, 0.45, 0.9, -0.55, 0.5, 2.44, materials.wood);
  box(group, 1.8, 0.3, 0.6, -0.6, 1, 2.5, tones.metal);
  windowFrame(group, 2.3, 1.9, 2.23, 1.1, 1);
  roof(group, 7.6, 5.4, 3.85, materials.rust, 0.15);
  plaque(group, signs.garage, 4, 0.65, 0, 3.7, 2.85);
  box(group, 1.7, 0.15, 1.3, 1.8, 4.25, -1, tones.dark, [-0.2, 0, 0]);
  for (let i = 0; i < 4; i++)
    box(
      group,
      0.025,
      0.03,
      1.2,
      1.15 + i * 0.43,
      4.35,
      -1,
      tones.trim,
      [-0.2, 0, 0],
    );
  cylinder(group, 0.12, 0.12, 1.6, -2.4, 4.2, -1.3, tones.dark);
  barrel(group, 2.6, 2.95, materials.rust, 0.15, 0.8);
  box(group, 0.65, 0.65, 0.1, -3, 2, 2.29, tones.yellow);
}

function market(group) {
  box(group, 5, 0.2, 4, 0, 0.1, 0, materials.wood);
  box(group, 4.8, 2.5, 0.14, 0, 1.4, -1.85, materials.rust);
  for (const x of [-2.3, 2.3])
    for (const z of [-1.75, 1.75])
      box(group, 0.13, 3, 0.13, x, 1.6, z, materials.wood);
  roof(group, 5.5, 4.8, 3.2, materials.canvas, 0.11);
  box(group, 5.5, 0.35, 0.07, 0, 2.8, 2.35, materials.canvas);
  box(group, 4.5, 0.9, 0.9, 0, 0.65, 1.5, materials.wood);
  box(group, 4.7, 0.12, 1.2, 0, 1.16, 1.5, tones.trim);
  plaque(group, signs.market, 2.1, 0.5, 0, 2.65, 2.35);
  for (let i = 0; i < 5; i++) {
    box(
      group,
      0.45,
      0.28 + (i % 2) * 0.15,
      0.4,
      -1.7 + i * 0.73,
      1.4,
      1.5,
      [materials.teal, tones.yellow, materials.rust][i % 3],
    );
  }
  crate(group, -1.5, 0.2, -1, 0.9);
  crate(group, 0, 0.2, -1, 0.85);
  barrel(group, 1.7, -0.9, materials.teal, 0.2, 0.85);
}

function waterTower(group) {
  for (const x of [-1.35, 1.35])
    for (const z of [-1.35, 1.35]) {
      box(group, 0.8, 0.25, 0.8, x, 0.125, z, materials.concrete);
      beam(group, [x, 0.2, z], [x * 0.78, 5.8, z * 0.78], 0.19, tones.dark);
    }
  for (const z of [-1.28, 1.28]) {
    beam(group, [-1.25, 0.7, z], [1.12, 3.2, z * 0.9], 0.09, tones.metal);
    beam(group, [1.25, 0.7, z], [-1.12, 3.2, z * 0.9], 0.09, tones.metal);
    beam(
      group,
      [-1.12, 3.2, z * 0.9],
      [1.06, 5.6, z * 0.83],
      0.09,
      tones.metal,
    );
  }
  cylinder(group, 2, 2, 0.2, 0, 5.7, 0, materials.wood, 12);
  cylinder(group, 1.65, 1.65, 2.5, 0, 7, 0, materials.teal, 16);
  for (const y of [5.85, 6.45, 7.6, 8.2])
    cylinder(group, 1.69, 1.69, 0.12, 0, y, 0, tones.trim, 16);
  cylinder(group, 0.3, 1.73, 0.45, 0, 8.5, 0, materials.rust, 16);
  cylinder(group, 0.17, 0.17, 0.4, 0, 8.9, 0, tones.dark);
  for (const x of [1.7, 2.2]) box(group, 0.07, 6, 0.07, x, 3.1, 0, tones.metal);
  for (let y = 0.4; y < 6; y += 0.35)
    box(group, 0.5, 0.06, 0.06, 1.95, y, 0, tones.trim);
  plaque(group, signs.water, 1.8, 0.65, 0, 7.05, 1.65);
  cylinder(group, 0.13, 0.13, 5.8, -0.65, 3, 0.55, materials.rust);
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
  cylinder(group, 1.3, 1.4, 0.25, 0, 0.125, 0, materials.concrete, 12);
  cylinder(group, 1.05, 1.05, 0.6, 0, 0.5, 0, tones.stone, 12);
  cylinder(group, 0.77, 0.77, 0.04, 0, 0.82, 0, tones.dark, 12);
  cylinder(group, 0.19, 0.25, 1.55, 0.1, 1.2, 0.1, materials.teal, 8);
  box(group, 0.45, 0.32, 0.35, 0.1, 2.02, 0.1, materials.teal);
  beam(group, [0.1, 2.14, 0.1], [0.9, 2.5, 0.1], 0.1, tones.dark);
  beam(group, [0.9, 2.5, 0.1], [1.15, 1.9, 0.1], 0.09, tones.dark);
  beam(group, [0, 1.75, 0.1], [-0.7, 1.75, 0.1], 0.15, materials.teal);
  beam(group, [-0.7, 1.75, 0.1], [-0.7, 1.55, 0.1], 0.15, materials.teal);
  cylinder(group, 0.32, 0.25, 0.45, -0.7, 1.06, 0.1, tones.metal);
  barrel(group, 0.8, -0.9, materials.teal, 0, 0.65);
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
  mesh(
    group,
    new THREE.TorusGeometry(0.36, 0.14, 5, 10),
    tones.black,
    -0.4,
    0.35,
    0.5,
    [Math.PI / 2 + 0.3, 0.1, 0],
  );
  cylinder(group, 0.12, 0.12, 1.1, 0.4, 0.35, 0.3, tones.metal, 6, [0, 0, 1.4]);
  box(group, 0.4, 0.35, 0.3, -0.3, 0.55, -0.3, tones.yellow);
}

function campfire(group) {
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    mesh(
      group,
      new THREE.DodecahedronGeometry(0.24, 0),
      tones.stone,
      Math.cos(angle) * 0.7,
      0.17,
      Math.sin(angle) * 0.7,
    );
  }
  cylinder(group, 0.12, 0.12, 1, 0, 0.2, 0, materials.wood, 6, [0, 0, 1.6]);
  cylinder(group, 0.12, 0.12, 1, 0, 0.3, 0, materials.wood, 6, [1.6, 0, 0.4]);
  mesh(
    group,
    new THREE.ConeGeometry(0.35, 0.9, 5),
    solid("#c38338", true),
    0,
    0.65,
    0,
  );
  mesh(
    group,
    new THREE.ConeGeometry(0.19, 0.65, 4),
    solid("#e0bc62", true),
    0.1,
    0.55,
    0.12,
  );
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
        solid(["#877d60", "#a49774", "#b1a07b", "#bdac83"][layer]),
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
    vertices.push(
      x - dx,
      0,
      z - dz,
      x + dx,
      0,
      z + dz,
      x + dx * 1.7,
      height,
      z + dz * 1.7,
    );
    vertices.push(
      x + dx,
      0,
      z + dz,
      x - dx,
      0,
      z - dz,
      x + dx * 1.7,
      height,
      z + dz * 1.7,
    );
  }
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );
  geometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(
      new Float32Array((vertices.length / 3) * 2),
      2,
    ),
  );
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
    merged.userData.assetId = id;
    assetCache.set(id, merged);
  }
  return assetCache.get(id).clone();
}

export function createCharacter(color = "#bf9b60", hat = false) {
  const group = new THREE.Group();
  const coat = solid(color);
  box(group, 0.45, 0.6, 0.29, 0, 0.86, 0, coat);
  box(group, 0.32, 0.32, 0.29, 0, 1.3, 0, solid("#bbac80"));
  box(group, 0.35, 0.12, 0.31, 0, 1.47, 0, hat ? tones.dark : solid("#5d6351"));
  if (hat) box(group, 0.5, 0.06, 0.45, 0, 1.42, 0.02, tones.dark);
  box(group, 0.35, 0.15, 0.1, 0, 1.1, 0.17, materials.rust);
  box(group, 0.32, 0.42, 0.17, 0, 0.9, -0.2, tones.dark);
  box(group, 0.16, 0.48, 0.18, -0.13, 0.3, 0, tones.dark);
  box(group, 0.16, 0.48, 0.18, 0.13, 0.3, 0, tones.dark);
  box(group, 0.14, 0.5, 0.16, -0.31, 0.85, 0, coat);
  box(group, 0.14, 0.5, 0.16, 0.31, 0.85, 0, coat);
  box(group, 0.18, 0.12, 0.28, -0.13, 0.08, 0.06, tones.black);
  box(group, 0.18, 0.12, 0.28, 0.13, 0.08, 0.06, tones.black);
  return group;
}
