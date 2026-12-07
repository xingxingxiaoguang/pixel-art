// These are isolated experiments. Only this entry chooses a specimen, backdrop,
// framing and light. New projects never import a study.
import * as THREE from 'three';
import { CAM_DIR, SCREEN_R, SCREEN_U } from '../src/config.js';
import { createWorld } from '../src/core/world.js';
import { Kit } from '../src/core/kit.js';
import { placeModel } from '../src/core/placement.js';
import { tiledBox } from '../src/core/texture.js';
import { M, palette } from '../src/theme/palette.js';
import { makeMaterials } from '../src/theme/materials.js';
import { lightHarbour } from '../src/theme/lighting.js';
import { beacon } from '../src/scene/buildings.js';
import { dockhand, cutter } from '../src/scene/props.js';
import { addWinch } from '../src/scene/winch.js';
import { paving } from '../src/scene/quay.js';
import { buildShore, plantBank } from '../src/scene/terrain.js';

import { nativeBuilding, thinMembers, edgeGroups, edgeTypes, flatGround } from './foundations.js';

function boards(world, materials, neutral = false) {
  const geo = tiledBox(11, 7, 3.8, 4);
  for (const [i, name] of ['wood', 'metal', 'cloth', 'stone'].entries()) {
    const x = (i - 1.5) * 38;
    const board = new THREE.Mesh(geo, materials[name]);
    world.addModel(placeModel(board, [x, 0, -x], { unitsPerUnit: 5 }), {
      id: i + 1,
      ramp: neutral ? M.gravel : [M.timber, M.tile, M.canvas, M.cliff][i],
    });
  }
}

function sizes(world) {
  // The middle and right columns occupy the SAME target footprint. Only the
  // right one gets an authored reduction. Zooming a PNG would hide the difference.
  const kinds = ['beacon', 'person', 'boat'];
  for (const [row, kind] of kinds.entries()) {
    for (const [column, scale] of [1, 0.37, 0.37].entries()) {
      const k = new Kit(),
        simple = column === 2;
      if (kind === 'beacon') beacon(k, 0, 0, 0, 1, !simple);
      if (kind === 'person') dockhand(k, 0, 0, 0, 3.4, simple);
      if (kind === 'boat' && !simple) cutter(k, 0, 0);
      if (kind === 'boat' && simple) {
        k.shed(-15, -3, 29, 6, 0, 4, 4, 4, 4, M.navy);
        k.m(M.canvas).tri([-11, 7, 0], [2, 31, 0], [2, 7, 0], [0, 5, -2]);
        k.m(M.paper).tri([5, 24, 0], [14, 6, 0], [5, 6, 0], [0, 4, -2]);
      }
      const mesh = world.addMesh(k, false);
      mesh.scale.setScalar(scale);
      // Translate each baseline along the actual screen basis. Units here are native pixels.
      const x = (column - 1) * 66,
        y = 37 - row * 58;
      mesh.position
        .fromArray(SCREEN_R)
        .multiplyScalar(x)
        .addScaledVector(new THREE.Vector3(...SCREEN_U), y);
    }
  }
}

async function mixed(world) {
  const k = new Kit();
  k.box(-33, -33, 66, 66, -4, 4, M.sand);
  // Common datum: a 2.4 m mounting shoe at 8 world units/m is 13.58 Kit ground units.
  // Around each mount, the same timber strip and center mark reveal floating feet and scale errors.
  for (const x of [-11, 11]) {
    k.box(x - 8, -x - 6, 16, 12, 0, 2, M.timber);
    k.box(x - 8, -x + 5, 16, 1, 2, 0.65, M.paper);
  }
  // Left: an edited Kit silhouette. Right: unmodified glTF geometry about its measured foot.
  k.group(() => {
    const x = -11,
      z = 11;
    k.box(x - 6.8, z - 4.7, 13.6, 9.4, 2, 1.8, M.navy);
    for (const dx of [-4.6, 4.6]) k.box(x + dx - 1, z - 3.3, 2, 6.6, 3.8, 6.8, M.navy);
    k.cylX(x - 5, x + 5, 10.5, z, 3.4, 10, M.timber);
    for (const dx of [-4.3, 3.8]) k.cylX(x + dx, x + dx + 1, 10.5, z, 4.5, 10, M.paint);
    k.box(x + 5.8, z - 0.5, 1, 1, 10.5, 6.3, M.paint);
    k.box(x + 5.8, z - 0.65, 2.8, 1.3, 16.5, 1.3, M.timber);
  });
  world.addMesh(k);
  await addWinch(world, [11, 2, -11], 8, 110);
}

function bank(world, stage) {
  const k = new Kit();
  buildShore(k);
  if (stage === 'bank-planted') plantBank(k);
  world.addMesh(k);
  // Use the same crop for both stages, including identical shadow fit.
}

function transparency(world) {
  const p = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 40),
    new THREE.MeshBasicMaterial({
      color: 0xd45135,
      opacity: 0.5,
      transparent: true,
      depthWrite: false,
    })
  );
  p.lookAt(new THREE.Vector3(...CAM_DIR));
  world.addModel(p);
}
function stipple(world) {
  const k = new Kit();
  k.vq(-12, 12, 48, -20, 40, M.navy, 0.5, 0.5);
  world.addMesh(k, false);
}

export async function buildStudy(name) {
  if (name === 'native-kit') return nativeBuilding();
  if (name === 'thin-members') return thinMembers();
  if (name === 'edge-types') return edgeTypes();
  if (name === 'outlines') return edgeGroups();
  if (name === 'flat-ground') return flatGround();
  const world = createWorld({ palette });
  lightHarbour(world);
  world.bounds = [-95, -20, -80, 95, 82, 82];
  if (name === 'materials') boards(world, makeMaterials());
  else if (name === 'materials-neutral') {
    // 同一个颜料表也用于边线，各板只改变笔触排列。
    const values = {
      base: '#aaa9a0',
      joint: '#787873',
      shade: '#989890',
      raised: '#bab9ad',
      wear: '#989890',
      highlight: '#d1cfc4',
    };
    const paints = Object.fromEntries(['wood', 'metal', 'cloth', 'stone'].map((name) => [name, values]));
    boards(world, makeMaterials(paints), true);
  } else if (name === 'silhouettes') sizes(world);
  else if (name === 'mixed') await mixed(world);
  else if (name.startsWith('bank-')) bank(world, name);
  else if (name === 'paving') paving(world, makeMaterials().stone, -16, -4.5, 0);
  else if (name === 'alpha') transparency(world);
  else if (name === 'coverage') stipple(world);
  else throw new Error(`Unknown study: ${name}`);
  return world;
}
