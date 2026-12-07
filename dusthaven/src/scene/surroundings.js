import * as THREE from "three";
import { beam, box, createCharacter, cylinder, mergeStatic, mesh } from "./assets.js";
import { createGroundDetails, createGroundSurface, groundShape } from "./land.js";
import { materials, randomSeed, solid, tones } from "../theme/materials.js";

export class Surroundings {
  constructor(map) {
    this.map = map;
    this.root = new THREE.Group();
    this.createGround();
    this.createLandscape();
    this.createDetails();
    this.createResidents();
    this.updateAnchors();
  }

  createGround() {
    const shape = groundShape();
    for (let i = 0; i < 3; i++) {
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: 0.65,
        bevelEnabled: false,
      });
      const base = mesh(
        this.root,
        geometry,
        solid(["#6e7156", "#8c8764", "#a99c75"][i]),
        0,
        -2 + i * 0.65,
        0,
        [-Math.PI / 2, 0, 0],
      );
      base.scale.setScalar(1 + (2 - i) * 0.009);
    }
    const surface = createGroundSurface(this.map);
    this.root.add(surface.mesh);
  }

  createLandscape() {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(800, 800),
      solid("#a1aa8b"),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2.15;
    ground.receiveShadow = true;
    this.root.add(ground);
    const random = randomSeed(771);
    const landscape = new THREE.Group();
    for (let i = 0; i < 60; i++) {
      const angle = random() * Math.PI * 2;
      const distance = 29 + random() * 12;
      const x = Math.cos(angle) * distance;
      const z = Math.sin(angle) * distance;
      const radius = 0.3 + random() * 0.9;
      const rock = mesh(
        landscape,
        new THREE.DodecahedronGeometry(radius, 0),
        tones.stone,
        x,
        -2.05 + radius * 0.3,
        z,
      );
      rock.scale.set(1.4, 0.8, 1);
      rock.rotation.y = random() * 7;
    }
    this.root.add(mergeStatic(landscape));
  }

  createDetails() {
    const random = randomSeed(414);
    const details = createGroundDetails(this.map, random);
    // Salvaged utility poles and sagging wires connect the occupied buildings.
    const poles = [
      [-6, -6],
      [4, -6],
      [14, 0],
      [5, 11],
    ];
    for (const [x, z] of poles) {
      box(details, 0.15, 5, 0.15, x, 2.5, z, materials.wood);
      box(details, 1.15, 0.12, 0.14, x, 4.8, z, tones.dark);
      for (const dx of [-0.4, 0.4])
        cylinder(details, 0.1, 0.1, 0.15, x + dx, 4.92, z, tones.trim);
    }
    for (let i = 0; i < poles.length - 1; i++) {
      const start = new THREE.Vector3(poles[i][0], 4.95, poles[i][1]);
      const end = new THREE.Vector3(poles[i + 1][0], 4.95, poles[i + 1][1]);
      const middle = start.clone().lerp(end, 0.5);
      middle.y -= 0.8;
      const curve = new THREE.QuadraticBezierCurve3(start, middle, end);
      mesh(
        details,
        new THREE.TubeGeometry(curve, 16, 0.025, 3, false),
        tones.dark,
      );
    }
    // An improvised radio mast rises behind the shelter.
    beam(details, [-13, 0, -13], [-13, 9.4, -13], 0.08, tones.dark);
    beam(details, [-13, 0.1, -13], [-15.2, 0.1, -11.2], 0.05, tones.metal);
    for (let y = 6; y < 9.4; y += 1) {
      const width = (9.8 - y) * 0.45;
      beam(
        details,
        [-13 - width, y, -13],
        [-13 + width, y, -13],
        0.06,
        tones.metal,
      );
    }
    // Low seats leave the campfire's approach open.
    box(details, 2.3, 0.2, 0.5, 4.6, 0.65, 9, materials.wood);
    for (const x of [3.8, 5.4])
      box(details, 0.2, 0.6, 0.4, x, 0.3, 9, tones.dark);
    this.root.add(mergeStatic(details));
    this.flag = new THREE.Group();
    box(this.flag, 0.07, 5.5, 0.07, 4.1, 2.75, -1.5, tones.dark);
    const cloth = new THREE.PlaneGeometry(1.6, 0.8, 8, 2);
    const flagMaterial = new THREE.MeshToonMaterial({
      color: "#9d6e4c",
      side: THREE.DoubleSide,
      gradientMap: materials.sand.gradientMap,
    });
    this.flagCloth = mesh(this.flag, cloth, flagMaterial, 4.9, 4.7, -1.5);
    this.flagBase = Float32Array.from(cloth.attributes.position.array);
    this.root.add(this.flag);
    const dustGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(90 * 3);
    for (let i = 0; i < positions.length; i += 3) {
      positions[i] = random() * 46 - 23;
      positions[i + 1] = 0.7 + random() * 5;
      positions[i + 2] = random() * 46 - 23;
    }
    dustGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3),
    );
    this.dust = new THREE.Points(
      dustGeometry,
      new THREE.PointsMaterial({
        color: "#dfd0a0",
        size: 0.065,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
    );
    this.dustStart = positions.slice();
    this.root.add(this.dust);
    this.smoke = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const puff = mesh(
        this.smoke,
        new THREE.IcosahedronGeometry(0.18, 0),
        new THREE.MeshBasicMaterial({
          color: "#c5c4a7",
          transparent: true,
          opacity: 0.3 - i * 0.03,
          depthWrite: false,
        }),
        5 + i * 0.1,
        1.1 + i * 0.5,
        7,
      );
      puff.castShadow = false;
    }
    this.root.add(this.smoke);
  }

  createResidents() {
    this.residents = new THREE.Group();
    this.root.add(this.residents);
    const definitions = [
      {
        id: "guard",
        name: "守门人 · 老赫",
        position: [2.4, 14.5],
        color: "#6b7e5b",
        hat: true,
      },
      {
        id: "mechanic",
        name: "修理工 · 阿岚",
        position: [8, -5.2],
        color: "#ad8353",
      },
      {
        id: "medic",
        name: "医师 · 伊芙",
        position: [-8, 5.4],
        color: "#b7b69a",
      },
      {
        id: "trader",
        name: "商人 · 米娅",
        position: [9, 7.3],
        color: "#8d9170",
      },
    ];
    this.npcs = definitions.map((definition) => {
      const character = createCharacter(definition.color, definition.hat);
      character.position.set(definition.position[0], 0, definition.position[1]);
      character.rotation.y = 0.4;
      this.residents.add(character);
      return { ...definition, character };
    });
  }

  updateAnchors() {
    const roleRecord = (role) =>
      this.map.objects.find((record) => record.role === role);
    const gate = roleRecord("gate");
    this.flag.visible = Boolean(gate);
    if (gate) {
      this.flag.position.set(gate.x, 0, gate.z);
      this.flag.rotation.y = THREE.MathUtils.degToRad(gate.rotation);
    }
    this.campfire = this.map.objects.find(
      (record) => record.asset === "campfire",
    );
    this.smoke.visible = Boolean(this.campfire);
    for (const [npcId, role, offset] of [
      ["guard", "gate", [2.4, -2.5]],
      ["mechanic", "garage", [-1, 3.8]],
      ["medic", "clinic", [2, 3.4]],
      ["trader", "market", [-1, 3.3]],
    ]) {
      const npc = this.npcs.find((item) => item.id === npcId);
      const record = roleRecord(role);
      npc.character.visible = Boolean(record);
      if (!record) continue;
      const angle = THREE.MathUtils.degToRad(record.rotation);
      npc.character.position.set(
        record.x + offset[0] * Math.cos(angle) + offset[1] * Math.sin(angle),
        0,
        record.z - offset[0] * Math.sin(angle) + offset[1] * Math.cos(angle),
      );
    }
  }

  animate(time) {
    const cycle = time * 2 * Math.PI / 5;
    const position = this.flagCloth.geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = this.flagBase[i * 3];
      position.setZ(i, Math.sin(x * 4 - cycle * 2) * 0.13 * (x + 0.8));
    }
    position.needsUpdate = true;
    const dustPositions = this.dust.geometry.attributes.position;
    for (let i = 0; i < dustPositions.count; i++) {
      const x = this.dustStart[i * 3] + 0.32 * Math.sin(cycle + i);
      dustPositions.setX(i, x);
    }
    dustPositions.needsUpdate = true;
    this.smoke.children.forEach((puff, index) => {
      const phase = (time * 0.2 + index / 6) % 1;
      puff.position.set(
        (this.campfire?.x || 0) + phase * 0.8,
        1 + phase * 3,
        this.campfire?.z || 0,
      );
      puff.scale.setScalar(0.6 + phase * 1.5);
      puff.material.opacity = 0.3 * (1 - phase);
    });
    this.npcs.forEach((npc, index) => {
      npc.character.rotation.y = Math.sin(cycle + index) * 0.18;
    });
  }
}
