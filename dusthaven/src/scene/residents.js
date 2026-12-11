import * as THREE from "three";
import { beam, box, cylinder, mergeStatic, mesh, spannerGeometry } from "./assets.js";
import { residentColors, tones } from "../theme/materials.js";

export const residents = [
  { id: "guard", name: "守门人 · 老赫", role: "gate", offset: [2.7, -4.4], heading: 0.42,
    height: 1.10, stride: 0.14, reach: [0.23, 0.04] },
  { id: "mechanic", name: "修理工 · 阿岚", role: "garage", offset: [-1.35, 4.85], heading: 0.48,
    height: 1.06, stride: -0.12, reach: [0.13, 0.29] },
  { id: "medic", name: "医师 · 伊芙", role: "clinic", offset: [2.4, 4.3], heading: 0.23,
    height: 1.03, stride: 0.06, reach: [0.19, 0.22] },
  { id: "trader", name: "商人 · 米娅", role: "market", offset: [3.2, 4.85], heading: 0.60,
    height: 1.02, stride: -0.08, reach: [0.05, 0.32] },
];

function jacket(group, shoulder, hem, length, y, coat) {
  cylinder(group, shoulder, hem, length, 0, y, 0, coat, 8).scale.z = 0.65;
}

const outfits = {
  guard(group, head, { coat, accent, gear }) {
    jacket(group, 0.261, 0.34, 0.39, 0.86, coat);
    cylinder(head, 0.39, 0.42, 0.088, 0, 0.187, 0.034, coat, 8).scale.z = 0.81;
    cylinder(head, 0.20, 0.245, 0.16, 0, 0.28, -0.018, coat, 8).scale.z = 0.84;
    box(head, 0.32, 0.16, 0.11, 0, -0.09, 0.168, accent, [0, 0, 0.13]);
    box(group, 0.155, 0.28, 0.075, 0.04, 1.30, 0.186, accent, [0, 0, -0.27]);
    box(group, 0.14, 0.26, 0.13, 0.19, 1.25, 0.162, gear);
    beam(group, [0.18, 1.32, 0.194], [0.17, 1.51, 0.194], 0.045, gear);
  },
  mechanic(group, head, { coat, accent, gear }) {
    box(group, 0.37, 0.43, 0.12, 0, 1.11, 0.175, gear);
    for (const x of [-0.16, 0.16]) beam(group, [x, 1.15, 0.235], [x, 1.43, 0.14], 0.075, gear);
    box(group, 0.25, 0.14, 0.045, 0, 1.08, 0.244, tones.metal);
    cylinder(head, 0.18, 0.22, 0.17, 0, 0.193, -0.025, gear, 8);
    box(head, 0.38, 0.11, 0.095, 0, 0.13, 0.183, accent, [0, 0, -0.12]);
    box(head, 0.29, 0.064, 0.08, 0, 0.164, 0.233, tones.dark);
    mesh(group, spannerGeometry(0.36), tones.trim, 0.49, 0.82, 0.29, [-0.26, -0.22, -1.13]);
  },
  medic(group, head, { coat, accent, gear }) {
    jacket(group, 0.26, 0.32, 0.49, 0.84, coat);
    box(group, 0.106, 0.65, 0.056, 0, 1.05, 0.187, gear);
    cylinder(head, 0.176, 0.235, 0.26, 0, 0.16, -0.038, coat, 8);
    box(head, 0.31, 0.135, 0.20, 0, -0.04, 0.066, accent, [0, 0, -0.13]);
    beam(group, [-0.22, 1.38, 0.183], [0.41, 0.88, 0.225], 0.093, gear);
    box(group, 0.43, 0.34, 0.25, 0.43, 0.83, 0.14, accent, [0, -0.14, 0.12]);
    box(group, 0.255, 0.078, 0.045, 0.42, 0.84, 0.278, coat);
    box(group, 0.086, 0.24, 0.045, 0.42, 0.84, 0.281, coat);
  },
  trader(group, head, { accent, gear }) {
    cylinder(head, 0.151, 0.246, 0.25, 0, 0.17, -0.021, accent, 8);
    box(head, 0.39, 0.085, 0.36, 0, 0.087, 0.016, accent, [0.22, 0, -0.2]);
    box(head, 0.158, 0.39, 0.15, 0.16, -0.12, -0.126, accent, [0.22, 0, 0.23]);
    box(group, 0.55, 0.63, 0.33, -0.04, 1.14, -0.25, gear, [0, 0, 0.13]);
    cylinder(group, 0.16, 0.16, 0.61, -0.07, 1.50, -0.26, tones.trim, 8, [0, 0, Math.PI / 2]);
    box(group, 0.54, 0.54, 0.12, 0.01, 0.83, 0.176, gear, [-0.14, 0, -0.09]);
    box(group, 0.45, 0.28, 0.29, 0.42, 1.035, 0.37, tones.trim, [0, 0.18, -0.11]);
    box(group, 0.092, 0.29, 0.30, 0.42, 1.035, 0.37, accent, [0, 0.18, -0.11]);
  },
};

export function createCharacter(id) {
  const { height, stride, reach } = residents.find((resident) => resident.id === id);
  const colors = residentColors[id];
  const { coat, sleeves, skin, trousers, gear } = colors;
  const group = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  jacket(body, 0.32, 0.247, 0.54, 1.16, coat);
  cylinder(body, 0.248, 0.27, 0.14, 0, 0.91, 0, gear, 8).scale.z = 0.67;
  cylinder(body, 0.102, 0.113, 0.18, 0, 1.43, 0.046, skin);
  cylinder(head, 0.2, 0.152, 0.31, 0, 0.03, 0.015, skin, 8).scale.z = 0.88;
  box(head, 0.12, 0.096, 0.083, 0, 0.015, 0.181, skin);
  for (const side of [-1, 1]) {
    const z = side * stride, armReach = reach[(side + 1) / 2];
    beam(body, [side * 0.136, 0.91, 0], [side * 0.177, 0.21, z], 0.211, trousers);
    box(body, 0.245, 0.183, 0.35, side * 0.18, 0.092, z + 0.06, tones.black, [0, side * 0.12, 0]);
    beam(body, [side * 0.245, 1.35, 0], [side * 0.343, 1.085, 0.018], 0.194, sleeves);
    beam(body, [side * 0.343, 1.087, 0.018], [side * 0.365, 0.89 + armReach * 0.3, armReach], 0.143, sleeves);
    box(body, 0.147, 0.144, 0.16, side * 0.371, 0.865 + armReach * 0.34, armReach + 0.034, skin);
  }
  outfits[id](body, head, colors);
  const mergedHead = mergeStatic(head);
  mergedHead.name = "head";
  mergedHead.position.set(0, 1.59, 0.04);
  group.add(mergeStatic(body), mergedHead);
  group.scale.setScalar(height);
  return group;
}
