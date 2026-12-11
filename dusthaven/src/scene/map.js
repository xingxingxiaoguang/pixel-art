import { MAP_SIZE } from "./land.js";
import { randomSeed } from "../theme/materials.js";

export const utilityPoles = [[-15, -10], [-6, -11], [6, -13], [15, -4]];
export const utilityWireRadius = 0.045;
export const campBench = [-6.5, 9.3];

export function outlyingRocks() {
  const random = randomSeed(771);
  return Array.from({ length: 60 }, () => {
    const angle = random() * Math.PI * 2, distance = 29 + random() * 12;
    const x = Math.cos(angle) * distance, z = Math.sin(angle) * distance;
    return { x, z, radius: 0.3 + random() * 0.9, yaw: random() * 7 };
  }).filter(({ x, z, radius }) => Math.abs(x) > 4 + radius || z < 24 - radius || z > 44 + radius);
}

export function createDefaultMap() {
  const random = randomSeed(6701);
  const tiles = Array.from({ length: MAP_SIZE * MAP_SIZE }, (_, index) => {
    const x = (index % MAP_SIZE) * 2 - 23;
    const z = Math.floor(index / MAP_SIZE) * 2 - 23;
    if (Math.abs(x) <= 3 && z >= 13) return 2;
    const square = Math.abs(x + 0.5) * 0.76 + Math.abs(z + 1) < 8.2;
    const approach = z >= 4 && z < 13 && Math.abs(x) <= 3;
    const clinicPath = x >= -13 && x <= -5 && z >= 0 && z <= 4;
    const garagePath = x >= 3 && x <= 13 && z >= -9 && z <= -3;
    const marketPath = x >= 5 && x <= 15 && z >= 1 && z <= 7;
    if (square || approach || clinicPath || garagePath || marketPath) return 4;
    if ((x < -15 || x > 15 || z < -17) && random() > 0.57) return 1;
    return 0;
  });
  const objects = [];
  let nextId = 1;
  const add = (asset, x, z, rotation = 0, role = undefined) => {
    objects.push({
      uid: `object-${nextId++}`,
      asset,
      x,
      z,
      rotation,
      ...(role ? { role } : {}),
    });
  };
  add("gate", 0, 17, 0, "gate");
  add("clinic", -11, -1, 0, "clinic");
  add("shelter", -12, 6.6);
  add("shelter", 11, 13.1, 90);
  add("garage", 10, -9, 0, "garage");
  add("market", 11, 3, 0, "market");
  add("watertower", -2, -6, 0, "tower");
  add("watchtower", 16, -15);
  add("bus", -11.7, 13, 90);
  add("well", -1.4, -0.65, 0, "water");
  add("campfire", -6.1, 7.6);
  add("generator", 15.2, -7, 0, "generator");
  add("solar", 14, -15, 0);
  add("solar", -7, -12, 0);
  add("crates", 14.8, -9);
  add("crates", 7.5, 1.2, 180);
  add("crates", -14, -5, 90);
  add("barrels", -5.4, -6.8);
  add("barrels", 14.6, 0.8);
  add("barrels", -14.7, 3.45);
  add("barrels", 11, -13);
  add("scrap", -6, 10, 0, "scrap-a");
  add("scrap", 15.2, 13.4, 60, "scrap-b");
  add("scrap", 15, -11.3, 120, "scrap-c");
  add("sign", 3, 10);
  add("sign", 2, -5.2, 20);
  add("lamp", 3, 15);
  add("lamp", -5.8, 4.6);
  add("lamp", 5.8, -5.6);
  add("lamp", -5, -12);
  add("lamp", 8.3, 9.6);
  for (let x = -14; x <= 14; x += 4) {
    if (Math.abs(x) > 4) add("fence", x, 17);
    add("fence", x, -20);
  }
  for (let z = -16; z <= 16; z += 4) {
    add("fence", -18, z, 90);
    add("fence", 18, z, 90);
  }
  add("cliff", -21, -15, 20);
  add("cliff", -16, -22, 0);
  add("cliff", -8, -23, 30);
  add("cliff", 1, -24, 70);
  add("cliff", 16, -22, 10);
  add("cliff", 22, -15, 40);
  add("rocks", -21, -5);
  add("rocks", 22, 1, 60);
  add("rocks", -20, 10, 70);
  add("rocks", 19, 12);
  add("rocks", -15, 21, 20);
  add("rocks", 11, 22, 45);
  add("cactus", -16, 9);
  add("cactus", -20, 3);
  add("cactus", 21, -7);
  add("cactus", 1.1, -7.5);
  add("cactus", -5.5, -8.8);
  add("shelter", -11.9, -11.7, 90);
  add("shade-shelter", -5.7, -3.9);
  add("approach", 0, 34);
  return { version: 1, name: "尘港 · 07 号聚落", tiles, objects };
}
