import { MAP_SIZE } from "./land.js";
import { randomSeed } from "../theme/materials.js";

export function createDefaultMap() {
  const random = randomSeed(6701);
  const tiles = Array.from({ length: MAP_SIZE * MAP_SIZE }, (_, index) => {
    const x = (index % MAP_SIZE) * 2 - 23;
    const z = Math.floor(index / MAP_SIZE) * 2 - 23;
    if (Math.abs(x) <= 2 && z > -17 && z < 23) return 2;
    if (Math.abs(z + 3) < 2 && x > -15 && x < 17) return 2;
    if (Math.abs(x) < 5 && Math.abs(z - 1) < 5) return 3;
    if (x > 5 && x < 15 && z > -11 && z < -5) return 3;
    if (x < -6 && x > -14 && z > 3 && z < 9) return 3;
    if ((x < -15 || x > 15 || z < -17) && random() > 0.42) return 1;
    return random() > 0.94 ? 1 : 0;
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
  add("clinic", -10, 2, 0, "clinic");
  add("shelter", -11, -9);
  add("shelter", 9, -18);
  add("garage", 9, -9, 0, "garage");
  add("market", 10, 4, 0, "market");
  add("watertower", -3, -14, 0, "tower");
  add("watchtower", 15, 14);
  add("bus", -11, 12, 90);
  add("well", -1, 0, 0, "water");
  add("campfire", 5, 7);
  add("generator", 14, -5, 0, "generator");
  add("solar", 15, -13, 0);
  add("solar", -6, -10, 0);
  add("crates", 13, -8);
  add("crates", 7, 7, 180);
  add("crates", -14, -5, 90);
  add("barrels", -6, -14);
  add("barrels", 13, 6);
  add("barrels", -14, 6);
  add("barrels", 11, -13);
  add("scrap", -6, 10, 0, "scrap-a");
  add("scrap", 9, 11, 60, "scrap-b");
  add("scrap", 15, 0, 120, "scrap-c");
  add("sign", 3, 10);
  add("sign", -4, -4, 20);
  add("lamp", 3, 15);
  add("lamp", -4, 7);
  add("lamp", 4, -3);
  add("lamp", -5, -12);
  add("lamp", 14, 9);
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
  add("cactus", 14, 19);
  add("cactus", -8, 19);
  return { version: 1, name: "尘港 · 07 号聚落", tiles, objects };
}
