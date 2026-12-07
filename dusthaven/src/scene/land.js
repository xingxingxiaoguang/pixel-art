import * as THREE from "three";
import { grassTuft, mesh } from "./assets.js";
import { materials, tones, randomSeed } from "../theme/materials.js";

// Shared by the live world and offline baking. Resolve the whole map before
// cutting render chunks, so neighbors and seeded scatter never reset at seams.
export const MAP_SIZE = 24;
export const CELL_SIZE = 2;
export const MAP_LIMIT = 24;
export const tileMaterials = ["sand", "grass", "asphalt", "concrete"];

export function insideMap(x, z, margin = 0) {
  return (
    Math.abs(x) <= 24 - margin &&
    Math.abs(z) <= 24 - margin &&
    Math.abs(x) + Math.abs(z) <= 40 - margin
  );
}

export function tileIndex(x, z) {
  const column = Math.floor((x + MAP_LIMIT) / CELL_SIZE);
  const row = Math.floor((z + MAP_LIMIT) / CELL_SIZE);
  if (column < 0 || column >= MAP_SIZE || row < 0 || row >= MAP_SIZE) return -1;
  return row * MAP_SIZE + column;
}

export function groundShape() {
  const vertices = [
    [-24, -16],
    [-16, -24],
    [16, -24],
    [24, -16],
    [24, 16],
    [16, 24],
    [-16, 24],
    [-24, 16],
  ];
  const shape = new THREE.Shape();
  vertices.forEach(([x, z], index) =>
    index ? shape.lineTo(x, z) : shape.moveTo(x, z),
  );
  shape.closePath();
  return shape;
}

export function createGroundSurface(map) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = MAP_SIZE * 32;
  paintGroundTexture(canvas, map);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapNearestFilter;
  const material = new THREE.MeshToonMaterial({
    map: texture, gradientMap: materials.sand.gradientMap, side: THREE.DoubleSide,
  });
  const geometry = new THREE.ShapeGeometry(groundShape());
  const positions = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < positions.count; i++)
    uv.setXY(i, (positions.getX(i) + MAP_LIMIT) / (MAP_LIMIT * 2), (positions.getY(i) + MAP_LIMIT) / (MAP_LIMIT * 2));
  const ground = new THREE.Mesh(geometry, material);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.01;
  ground.receiveShadow = true;
  ground.castShadow = false;
  return { mesh: ground, canvas, texture };
}

export function paintGroundTexture(canvas, map) {
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const random = randomSeed(8673);
  for (let row = 0; row < MAP_SIZE; row++) {
    for (let column = 0; column < MAP_SIZE; column++) {
      const index = row * MAP_SIZE + column;
      const type = map.tiles[index];
      const source = materials[tileMaterials[type]].map.image;
      const px = column * 32;
      const py = row * 32;
      ctx.drawImage(
        source,
        (column % 2) * 32,
        (row % 2) * 32,
        32,
        32,
        px,
        py,
        32,
        32,
      );
      if (type !== 0) {
        const neighbors = [
          column > 0 ? map.tiles[index - 1] : 0,
          column < MAP_SIZE - 1 ? map.tiles[index + 1] : 0,
          row > 0 ? map.tiles[index - MAP_SIZE] : 0,
          row < MAP_SIZE - 1 ? map.tiles[index + MAP_SIZE] : 0,
        ];
        ctx.fillStyle = "#b6a57d";
        for (let step = 0; step < 32; step += 2) {
          const roughness = 1 + Math.floor(random() * (type === 1 ? 5 : 3));
          if (neighbors[0] === 0) ctx.fillRect(px, py + step, roughness, 2);
          if (neighbors[1] === 0)
            ctx.fillRect(px + 32 - roughness, py + step, roughness, 2);
          if (neighbors[2] === 0) ctx.fillRect(px + step, py, 2, roughness);
          if (neighbors[3] === 0)
            ctx.fillRect(px + step, py + 32 - roughness, 2, roughness);
        }
      }
    }
  }
  for (let z = -15; z < 23; z += 3.5) {
    if (map.tiles[tileIndex(0, z)] !== 2) continue;
    ctx.fillStyle = "#c6b476";
    ctx.fillRect(382, (z + 24) * 16, 4, 23);
    ctx.fillStyle = "#73775f";
    ctx.fillRect(382, (z + 24) * 16 + 9, 2, 3);
  }
}

export function createGroundDetails(map, random = randomSeed(414)) {
  const details = new THREE.Group();
  for (let i = 0; i < 330; i++) {
    const x = random() * 46 - 23;
    const z = random() * 46 - 23;
    if (!insideMap(x, z, 0.5)) continue;
    const type = map.tiles[tileIndex(x, z)];
    if (type === 2 || type === 3 || (Math.abs(x) < 5 && Math.abs(z) < 6))
      continue;
    if (i % 3)
      grassTuft(
        details,
        x,
        z,
        0.5 + random() * 0.7,
        ["#8e9566", "#9a9c68", "#797f54"][i % 3],
      );
    else {
      const rock = mesh(
        details,
        new THREE.DodecahedronGeometry(0.12 + random() * 0.13),
        tones.stone,
        x,
        0.1,
        z,
      );
      rock.scale.y = 0.5;
    }
  }
  return details;
}
