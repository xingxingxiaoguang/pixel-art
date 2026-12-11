import { Group, MathUtils } from 'three';
import { createAsset } from '../src/scene/assets.js';
import { CELL_SIZE, MAP_LIMIT, MAP_SIZE, tileIndex, tileMaterials } from '../src/scene/land.js';
import { createDefaultMap } from '../src/scene/map.js';
import { createCharacter } from '../src/scene/residents.js';
import { Surroundings } from '../src/scene/surroundings.js';
import { materials } from '../src/theme/materials.js';
import { fenceModule, fencePaths, surroundingsModels, terrainBoundary } from './architecture.js';

class ResidentAnchors extends Surroundings {
  createGround() {}
  createLandscape() {}
  createDetails() {
    this.flag = new Group();
    this.smoke = new Group();
  }
}

export default function openScene({ rotations }) {
  const source = createDefaultMap();
  const details = surroundingsModels(source.objects);
  const residents = new ResidentAnchors(source);
  const custom = new Map(details.models);
  for (const id of ['fence-panel', 'fence-post']) custom.set(id, () => fenceModule(id));

  const residentObjects = residents.npcs.filter(({ character }) => character.visible).map((npc) => {
    const uid = `resident-${npc.id}`;
    const { x, y, z } = npc.character.position;
    custom.set(uid, () => createCharacter(npc.id));
    return { uid, asset: uid, x, y, z, rotation: MathUtils.radToDeg(npc.character.rotation.y), role: npc.id };
  });
  const layout = source.objects.filter(({ asset }) => asset !== 'fence')
    .map((object) => object.asset === 'approach' ? { ...object, castsShadow: false } : object);
  const objects = [...details.objects, ...layout, ...residentObjects];
  const headings = new Map([['fence-panel', new Set([0, 90])], ['fence-post', new Set([0])]]);
  for (const { asset, rotation } of objects) {
    if (!headings.has(asset)) {
      const fixed = asset.startsWith('wire-') || asset.startsWith('resident-');
      headings.set(asset, new Set(fixed ? [] : rotations));
    }
    headings.get(asset).add(rotation);
  }
  const decals = [];
  for (let z = -15; z < 23; z += 3.5) {
    if (tileMaterials[source.tiles[tileIndex(0, z)]] === 'asphalt') decals.push(
      { rect: [-0.125, z, 0.25, 1.4375], material: 'asphalt', color: '#c6b476' },
      { rect: [-0.125, z + 0.5625, 0.125, 0.1875], material: 'asphalt', color: '#73775f' },
    );
  }
  return {
    assets: Array.from(headings, ([id, angles]) => ({
      id, name: id, rotations: [...new Set([...angles].map((angle) => ((angle % 360) + 360) % 360))],
    })),
    map: {
      version: 2, name: source.name, spawn: [0, 14], objects, fences: fencePaths(source.objects),
      terrain: {
        origin: [-MAP_LIMIT, -MAP_LIMIT], width: MAP_SIZE, height: MAP_SIZE, cellSize: CELL_SIZE,
        seed: 8673, tiles: source.tiles, palette: tileMaterials, boundary: terrainBoundary(), decals,
      },
    },
    createAsset: (id) => custom.has(id) ? custom.get(id)() : createAsset(id),
    terrainTexture: (name) => materials[name]?.map?.image,
    omissions: ['风沙、旗布、篝火烟雾和地面细碎装饰由原作表现。', '外围散石用三种可复用的尺寸重建。'],
  };
}
