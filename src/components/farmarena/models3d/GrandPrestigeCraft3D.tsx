'use client';

import * as THREE from 'three';
import { CraftBatch, CraftPiece, RoofTiles } from './FarmCraftDetails3D';

type Vec3 = [number, number, number];
type Parts = { boxes: CraftPiece[]; round: CraftPiece[]; columns: CraftPiece[]; cones: CraftPiece[]; roofs: CraftPiece[]; glass: CraftPiece[]; glassRoofs: CraftPiece[] };
const ivory = '#e5d8bd', trim = '#f3ead7', stone = '#b6ad99', gold = '#bd9654';
const slate = '#354f67', green = '#426c57', glassColor = '#b7e0da';
const cone = new THREE.ConeGeometry(1, 1, 12);
const glassFinish = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.23, metalness: 0.12, transparent: true, opacity: 0.32, depthWrite: false });
const roof = new THREE.BufferGeometry();
roof.setAttribute('position', new THREE.Float32BufferAttribute([
  -0.5, 0, -0.5, 0.5, 0, -0.5, 0, 1, -0.5,
  -0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5,
], 3));
roof.setIndex([0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4, 0, 1, 4, 0, 4, 3]);
roof.computeVertexNormals();

function parts(): Parts { return { boxes: [], round: [], columns: [], cones: [], roofs: [], glass: [], glassRoofs: [] }; }
function add(list: CraftPiece[], position: Vec3, scale: Vec3, color: string, rotation?: Vec3) { list.push({ position, scale, color, rotation }); }
function box(p: Parts, x: number, y: number, z: number, w: number, h: number, d: number, color = ivory) { add(p.boxes, [x, y, z], [w, h, d], color); }
function ball(p: Parts, x: number, y: number, z: number, r: number, color: string) { add(p.round, [x, y, z], [r, r, r], color); }
function column(p: Parts, x: number, y: number, z: number, r: number, h: number, color = trim) { add(p.columns, [x, y, z], [r, h, r], color); }
function window(p: Parts, x: number, y: number, z: number, w = 0.17, h = 0.27) {
  box(p, x, y, z, w + 0.045, h + 0.045, 0.035, trim);
  box(p, x, y, z + 0.023, w, h, 0.012, '#426571');
  box(p, x, y, z + 0.034, 0.014, h, 0.012, gold);
  box(p, x, y, z + 0.034, w, 0.014, 0.012, gold);
  box(p, x, y - h / 2 - 0.035, z + 0.025, w + 0.09, 0.045, 0.09, trim);
}
function planter(p: Parts, x: number, z: number, flowers = false) {
  box(p, x, 0.14, z, 0.32, 0.19, 0.32, stone);
  ball(p, x, 0.32, z, 0.21, green);
  if (flowers) for (const [dx, dz] of [[-0.1, 0.05], [0.08, 0.1], [0.04, -0.08]]) ball(p, x + dx, 0.43, z + dz, 0.055, '#b6566d');
}

/** Shared instanced batches keep even the largest landmarks inexpensive to draw. */
function Batches({ data, name }: { data: Parts; name: string }) {
  return <group name={name}>
    <CraftBatch pieces={data.boxes} />
    {!!data.round.length && <CraftBatch pieces={data.round} shape="round" />}
    {!!data.columns.length && <CraftBatch pieces={data.columns} shape="cylinder" />}
    {!!data.cones.length && <CraftBatch pieces={data.cones} geometry={cone} />}
    {!!data.roofs.length && <CraftBatch pieces={data.roofs} geometry={roof} />}
    {!!data.glass.length && <CraftBatch pieces={data.glass} material={glassFinish} />}
    {!!data.glassRoofs.length && <CraftBatch pieces={data.glassRoofs} geometry={roof} material={glassFinish} />}
  </group>;
}

function createCastle(): Parts {
  const p = parts();
  box(p, 0, 0.055, 0, 3.92, 0.11, 3.92, stone);
  box(p, 0, 0.12, 0, 3.75, 0.04, 3.75, '#cebea0');
  box(p, 0, 0.144, 1.37, 1.17, 0.014, 0.96, '#c2b9a5');
  // Broad central palace, two floors, slate roof and cornices.
  box(p, 0, 1.0, -0.2, 2.55, 1.72, 1.7);
  for (const y of [0.24, 1.02, 1.84]) box(p, 0, y, -0.2, 2.7, 0.085, 1.83, trim);
  add(p.roofs, [0, 1.88, -0.2], [2.83, 0.61, 1.98], slate);
  box(p, 0, 2.49, -0.2, 0.07, 0.055, 2.04, gold);
  for (const x of [-1.01, -0.66, -0.32, 0.32, 0.66, 1.01]) for (const y of [0.65, 1.43]) {
    window(p, x, y, 0.66);
    // Rear windows have their own frames, so the castle works from either camera side.
    box(p, x, y, -1.065, 0.2, 0.3, 0.035, trim);
    box(p, x, y, -1.09, 0.15, 0.25, 0.018, '#426571');
  }
  // Return the two storeys of framed windows along the side walls between the towers.
  for (const side of [-1, 1]) for (const z of [-0.59, -0.2, 0.19]) for (const y of [0.65, 1.43]) {
    box(p, side * 1.282, y, z, 0.041, 0.325, 0.21, trim);
    box(p, side * 1.308, y, z, 0.018, 0.253, 0.154, '#476776');
    box(p, side * 1.32, y, z, 0.015, 0.254, 0.014, '#a78d64');
    box(p, side * 1.32, y, z, 0.015, 0.014, 0.155, '#a78d64');
    box(p, side * 1.316, y - 0.15, z, 0.087, 0.043, 0.248, trim);
  }
  // Four towers with dressed masonry at the base, conical roofs and gilt finials.
  for (const x of [-1.35, 1.35]) for (const z of [-1.15, 1.15]) {
    column(p, x, 1.33, z, 0.33, 2.4, '#dfd1b3');
    for (const y of [0.27, 1.2, 2.43]) column(p, x, y, z, 0.375, 0.1, trim);
    for (let row = 0; row < 3; row++) {
      for (let segment = 0; segment < 10; segment++) {
        const angle = (segment + row * 0.5) * Math.PI / 5;
        add(p.boxes, [x + Math.sin(angle) * 0.318, 0.35 + row * 0.106, z + Math.cos(angle) * 0.318],
          [0.192, 0.096, 0.039], (segment * 3 + row) % 4 === 0 ? '#bcb09a' : '#cec1a8', [0, angle, 0]);
      }
    }
    add(p.cones, [x, 2.98, z], [0.46, 1.05, 0.46], slate);
    column(p, x, 2.48, z, 0.445, 0.068, '#293d51');
    column(p, x, 3.6, z, 0.017, 0.29, gold);
    ball(p, x, 3.5, z, 0.055, gold);
    box(p, x + 0.095, 3.67, z, 0.19, 0.1, 0.014, '#9b4b5a');
    window(p, x, 1.8, z + 0.325, 0.12, 0.28);
    window(p, x, 0.7, z + 0.325, 0.12, 0.24);
  }
  // Marble entrance, open balcony, double doors and a wide garden stair.
  box(p, 0, 0.62, 0.69, 0.37, 0.92, 0.035, '#624832');
  box(p, 0, 0.62, 0.72, 0.018, 0.9, 0.025, gold);
  for (const x of [-0.116, 0.116]) {
    box(p, x, 0.64, 0.715, 0.148, 0.72, 0.018, '#72533d');
    for (const y of [0.4, 0.83]) box(p, x, y, 0.728, 0.14, 0.03, 0.017, '#503e33');
  }
  for (const x of [-0.36, 0.36]) column(p, x, 0.7, 0.99, 0.055, 1.12);
  box(p, 0, 1.29, 0.91, 0.94, 0.12, 0.66, trim);
  for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) box(p, x, 1.44, 1.2, 0.025, 0.23, 0.025, gold);
  box(p, 0, 1.56, 1.2, 0.88, 0.025, 0.025, gold);
  window(p, 0, 1.6, 0.67, 0.23, 0.36);
  for (let i = 0; i < 4; i++) box(p, 0, 0.15 + i * 0.038, 1.74 - i * 0.18, 0.85, 0.075, 0.31, trim);
  for (const x of [-0.91, 0.91]) {
    box(p, x, 0.165, 1.3, 0.59, 0.047, 1, '#a39277');
    box(p, x, 0.193, 1.3, 0.47, 0.021, 0.865, '#6d7950');
    for (const z of [1.56, 0.83]) planter(p, x, z, true);
  }
  for (const x of [-1.75, 1.75]) box(p, x, 0.26, 0, 0.17, 0.25, 1.4, green);
  return p;
}

function createOrangerie(): Parts {
  const p = parts();
  box(p, 0, 0.055, 0, 2.9, 0.11, 2.9, stone);
  box(p, 0, 0.15, 0, 2.57, 0.12, 2.38, ivory);
  box(p, 0, 0.23, 0, 2.42, 0.06, 2.22, '#d8ccad');
  // Transparent walls with many narrow, cream-framed glass bays.
  for (const side of [-1, 1]) {
    for (const x of [-1.1, -0.73, -0.36, 0, 0.36, 0.73, 1.1]) {
      if (side < 0 || x !== 0) box(p, x, 0.84, side * 1.08, 0.035, 1.2, 0.04, trim);
      if (x < 1 && (side < 0 || x < -0.36 || x >= 0.36)) {
        add(p.glass, [x + 0.175, 0.86, side * 1.08], [0.31, 1.1, 0.012], glassColor);
      }
    }
    for (const z of [-1.08, -0.72, -0.36, 0, 0.36, 0.72, 1.08]) {
      box(p, side * 1.1, 0.84, z, 0.04, 1.2, 0.035, trim);
      if (z < 1) add(p.glass, [side * 1.1, 0.86, z + 0.175], [0.012, 1.1, 0.31], glassColor);
    }
    for (const y of [0.3, 0.88, 1.42]) {
      if (side < 0 || y === 1.42) box(p, 0, y, side * 1.08, 2.28, 0.035, 0.035, green);
      else for (const x of [-0.738, 0.738]) box(p, x, y, side * 1.08, 0.77, 0.035, 0.035, green);
      box(p, side * 1.1, y, 0, 0.035, 0.035, 2.22, green);
    }
  }
  add(p.glassRoofs, [0, 1.44, 0], [2.38, 0.58, 2.38], glassColor);
  // Sloping roof ribs and a gilded ridge.
  const slope = Math.atan2(0.58, 1.19);
  for (const z of [-1.16, -0.78, -0.39, 0, 0.39, 0.78, 1.16]) for (const side of [-1, 1]) {
    add(p.boxes, [side * 0.59, 1.73, z], [1.34, 0.03, 0.025], trim, [0, 0, -side * slope]);
  }
  box(p, 0, 2.04, 0, 0.045, 0.055, 2.43, gold);
  // A raised central lantern, entrance portico and orange trees inside the glass.
  for (const y of [2.043, 2.205]) column(p, 0, y, 0, 0.456, 0.052, trim);
  for (let segment = 0; segment < 8; segment++) {
    const angle = segment * Math.PI / 4;
    column(p, Math.sin(angle) * 0.422, 2.128, Math.cos(angle) * 0.422, 0.018, 0.163, gold);
    const center = angle + Math.PI / 8;
    add(p.glass, [Math.sin(center) * 0.389, 2.128, Math.cos(center) * 0.389],
      [0.309, 0.143, 0.012], glassColor, [0, center, 0]);
  }
  ball(p, 0, 2.64, 0, 0.065, gold);
  column(p, 0, 2.75, 0, 0.014, 0.18, gold);
  for (const x of [-0.35, 0.35]) column(p, x, 0.8, 1.26, 0.045, 1.15);
  box(p, 0, 1.4, 1.22, 0.91, 0.1, 0.43, trim);
  add(p.roofs, [0, 1.45, 1.22], [1.0, 0.23, 0.44], green);
  box(p, 0, 0.15, 1.32, 0.93, 0.1, 0.3, trim);
  box(p, 0, 0.23, 1.13, 0.77, 0.05, 0.29, '#c2b295');
  for (let row = 0; row < 8; row++) for (const side of [-1, 1]) {
    box(p, side * 0.147, 0.266, -0.957 + row * 0.274, 0.285, 0.012, 0.265,
      (row + (side > 0 ? 1 : 0)) % 2 === 0 ? '#eadcc0' : '#aba289');
  }
  for (const x of [-0.67, 0.67]) for (const z of [-0.62, 0.42]) {
    box(p, x, 0.34, z, 0.28, 0.2, 0.28, '#a16a46');
    column(p, x, 0.63, z, 0.023, 0.46, '#775b3e');
    ball(p, x, 0.93, z, 0.265, '#577a43');
    for (const [dx, dy, dz] of [[0.14, 0.08, 0.13], [-0.15, 0.14, 0.1], [0.03, 0.17, -0.14]]) {
      ball(p, x + dx, 0.93 + dy, z + dz, 0.142, '#688b4e');
      ball(p, x + dx * 1.57, 0.9 + dy, z + dz * 1.63, 0.056, '#d88939');
    }
  }
  for (const x of [-1.26, 1.26]) for (const z of [-1.22, 1.22]) planter(p, x, z);
  return p;
}

function createRidingHall(): Parts {
  const p = parts();
  const brick = '#9b6650';
  box(p, 0, 0.055, 0, 3.92, 0.11, 2.92, stone);
  box(p, 0, 0.77, -0.12, 3.1, 1.35, 2.22, brick);
  for (const y of [0.23, 0.8, 1.45]) box(p, 0, y, -0.12, 3.18, 0.075, 2.3, trim);
  const tile = '#8d5440';
  add(p.roofs, [0, 1.49, -0.12], [3.4, 0.78, 2.55], tile);
  box(p, 0, 2.27, -0.12, 0.075, 0.065, 2.65, '#ac7657');
  for (let course = 0; course < 7; course++) {
    const y = 1.531 + course * 0.103;
    const width = 3.4 * (1 - (y + 0.049 - 1.49) / 0.78);
    box(p, 0, y, 1.164, width, 0.099, 0.029, course % 2 ? '#9a7652' : '#a98961');
  }
  // Brick piers and tall arena windows, including the side facades.
  for (const x of [-1.45, -0.96, -0.49, 0.49, 0.96, 1.45]) {
    box(p, x, 0.83, 1.02, 0.065, 1.27, 0.075, trim);
    if (Math.abs(x) > 0.6) window(p, x + (x < 0 ? 0.2 : -0.2), 0.87, 1.015, 0.24, 0.57);
  }
  for (const side of [-1, 1]) for (const z of [-0.85, -0.32, 0.23, 0.75]) {
    box(p, side * 1.57, 0.86, z, 0.045, 0.65, 0.29, trim);
    box(p, side * 1.6, 0.86, z, 0.02, 0.56, 0.22, '#426571');
  }
  box(p, 0, 0.68, 1.04, 0.85, 1.07, 0.04, '#5a4435');
  for (const x of [-0.49, 0.49]) column(p, x, 0.75, 1.12, 0.055, 1.15);
  box(p, 0, 1.36, 1.12, 1.12, 0.11, 0.18, trim);
  box(p, 0, 0.65, 1.08, 0.025, 1.05, 0.025, gold);
  for (const side of [-1, 1]) {
    for (let plank = 0; plank < 4; plank++) box(p, side * (0.058 + plank * 0.103), 0.68, 1.069, 0.009, 1.04, 0.013, '#70543c');
    add(p.boxes, [side * 0.225, 0.65, 1.089], [0.048, 0.895, 0.018], '#8f6c4a', [0, 0, side * 0.4]);
  }
  // A separate clock tower and a bronze horse over the main gate.
  box(p, -1.21, 1.52, -0.9, 0.55, 2.78, 0.55, ivory);
  box(p, -1.21, 2.71, -0.9, 0.68, 0.12, 0.68, trim);
  add(p.roofs, [-1.21, 2.8, -0.9], [0.83, 0.43, 0.84], tile);
  ball(p, -1.21, 2.35, -0.604, 0.185, '#f1e8d2');
  box(p, -1.21, 2.39, -0.412, 0.022, 0.13, 0.018, '#4e5148');
  box(p, -1.15, 2.35, -0.412, 0.14, 0.018, 0.018, '#4e5148');
  // Horse silhouette: body, raised neck, head, muzzle, four legs and flowing tail.
  const horseBoxes = p.boxes.length, horseRounds = p.round.length;
  add(p.round, [0, 1.66, 1.1], [0.22, 0.105, 0.065], gold);
  add(p.round, [0.16, 1.79, 1.1], [0.06, 0.19, 0.06], gold, [0, 0, -0.3]);
  add(p.round, [0.22, 1.94, 1.1], [0.085, 0.055, 0.055], gold);
  box(p, 0.29, 1.92, 1.1, 0.1, 0.055, 0.06, gold);
  for (const x of [-0.13, 0.12]) for (const z of [1.06, 1.14]) add(p.boxes, [x, 1.47, z], [0.023, 0.27, 0.023], gold, [0, 0, x > 0 ? -0.2 : 0.2]);
  add(p.boxes, [-0.26, 1.6, 1.1], [0.035, 0.23, 0.035], gold, [0, 0, -0.45]);
  box(p, 0.21, 2.0, 1.1, 0.022, 0.09, 0.025, gold);
  // Mount the horse relief against the gable, with its feet on the gate lintel.
  for (const part of [...p.boxes.slice(horseBoxes), ...p.round.slice(horseRounds)]) part.position[2] += 0.12;
  for (const x of [-1.74, 1.74]) for (const z of [-0.8, 0.05, 0.9]) column(p, x, 0.32, z, 0.025, 0.4, '#6a5945');
  for (const x of [-1.74, 1.74]) for (const y of [0.3, 0.47]) box(p, x, y, 0.05, 0.025, 0.025, 1.8, trim);
  for (const x of [-1.65, 1.65]) planter(p, x, 1.22, true);
  // A low striped training jump beside the door reads clearly from an elevated camera.
  for (const x of [0.68, 1.38]) {
    box(p, x, 0.18, 1.28, 0.12, 0.13, 0.21, trim);
    box(p, x, 0.36, 1.28, 0.052, 0.44, 0.052, trim);
  }
  for (const y of [0.34, 0.51]) {
    for (let stripe = 0; stripe < 7; stripe++) {
      add(p.columns, [0.73 + stripe * 0.1, y, 1.28], [0.024, 0.102, 0.024], stripe % 2 ? '#9d4c43' : trim, [0, 0, Math.PI / 2]);
    }
  }
  return p;
}

const castle = createCastle(), orangerie = createOrangerie(), ridingHall = createRidingHall();
function TiledRoof({ position: [x, y, z], width, height, depth, color = slate }: {
  position: Vec3; width: number; height: number; depth: number; color?: string;
}) {
  const slope = Math.atan2(height, width / 2);
  return <>{[-1, 1].map(side => <RoofTiles key={side} width={Math.hypot(width / 2, height)} depth={depth}
    color={color} position={[x + side * (width / 4 + 0.006), y + height / 2 + 0.01, z]} rotation={[0, 0, -side * slope]} />)}</>;
}
export function FarmCastleCraft() {
  return <group>
    <Batches data={castle} name="farm-prestige-castle" />
    <TiledRoof position={[0, 1.88, -0.2]} width={2.83} height={0.61} depth={1.98} />
  </group>;
}
export function GrandOrangerieCraft() { return <group>
  <Batches data={orangerie} name="farm-prestige-orangerie" />
  <mesh position={[0, 2.221, 0]} castShadow>
    <sphereGeometry args={[0.447, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
    <meshStandardMaterial color="#568f80" metalness={0.45} roughness={0.4} />
  </mesh>
  {[0, 1, 2, 3].map(i => <mesh key={i} position={[0, 2.221, 0]} rotation={[0, i * Math.PI / 4, 0]}>
    <torusGeometry args={[0.451, 0.008, 4, 20, Math.PI]} />
    <meshStandardMaterial color={gold} metalness={0.55} roughness={0.4} />
  </mesh>)}
</group>; }
export function RidingHallCraft() {
  return <group>
    <Batches data={ridingHall} name="farm-prestige-riding-hall" />
    <TiledRoof position={[0, 1.49, -0.12]} width={3.4} height={0.78} depth={2.55} color="#a3654e" />
    <TiledRoof position={[-1.21, 2.8, -0.9]} width={0.83} height={0.43} depth={0.84} color="#a3654e" />
  </group>;
}
