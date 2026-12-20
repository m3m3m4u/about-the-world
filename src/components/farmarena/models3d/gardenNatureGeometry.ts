import * as THREE from 'three';
import { PlantGeometryBuilder } from './plantGeometry';

type Vec3 = [number, number, number];
export type GardenTreeSpecies = 'oak' | 'fir';

function lobedLeaf() {
  const positions: number[] = [], indices: number[] = [];
  for (let row = 0; row <= 16; row++) {
    const t = row / 16;
    const width = Math.sin(Math.PI * t) * (0.68 + 0.32 * Math.cos(t * Math.PI * 8));
    for (const side of [-1, 0, 1]) positions.push(side * width, Math.sin(t * Math.PI) * (side === 0 ? 0.22 : 0.05), t);
  }
  for (let row = 0; row < 16; row++) for (let col = 0; col < 2; col++) {
    const a = row * 3 + col;
    indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

const oakLeaf = lobedLeaf();
const firNeedle = new THREE.BufferGeometry();
firNeedle.setAttribute('position', new THREE.Float32BufferAttribute([
  0, 0, 0, -0.2, 0.02, 0.4, 0, 0.1, 0.5, 0.2, 0.02, 0.4, 0, 0.02, 1,
], 3));
firNeedle.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]);
firNeedle.computeVertexNormals();
const firFan = new THREE.BufferGeometry();
const fanVertices: number[] = [], fanIndices: number[] = [];
for (let row = 0; row <= 8; row++) {
  const t = row / 8, width = Math.sin(Math.PI * t) * (row % 2 ? 0.32 : 0.25);
  for (const side of [-1, 0, 1]) fanVertices.push(side * width, side === 0 ? 0.045 : 0, t);
}
for (let row = 0; row < 8; row++) for (let col = 0; col < 2; col++) {
  const a = row * 3 + col;
  fanIndices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
}
firFan.setAttribute('position', new THREE.Float32BufferAttribute(fanVertices, 3));
firFan.setIndex(fanIndices); firFan.computeVertexNormals();

/** Flat, forked sprays give the fir gaps between its branches and a soft silhouette. */
function firSpray(b: PlantGeometryBuilder, start: Vec3, angle: number, length: number, dark: string, light: string) {
  const tip: Vec3 = [start[0] + Math.sin(angle) * length, start[1] + length * 0.12, start[2] + Math.cos(angle) * length];
  b.add(firFan.clone(), dark, start, [length, length, length], [-0.12, angle, 0]);
  b.stem(start, tip, 0.0025, '#677453');
  for (let i = 0; i < 7; i++) {
    const t = 0.1 + i * 0.12;
    const origin: Vec3 = [start[0] + (tip[0] - start[0]) * t, start[1] + (tip[1] - start[1]) * t, start[2] + (tip[2] - start[2]) * t];
    for (const side of [-1, 1]) {
      const a = angle + side * 0.78, needleLength = length * (0.34 - t * 0.21);
      b.add(firNeedle.clone(), (i + (side + 1)) % 3 ? dark : light, origin, [needleLength, needleLength, needleLength], [-0.12, a, 0]);
    }
  }
  b.add(firNeedle.clone(), light, tip, [length * 0.17, length * 0.17, length * 0.17], [-0.3, angle, 0]);
}

export function createGardenTreeGeometry(species: GardenTreeSpecies, primary: string, secondary: string) {
  const b = new PlantGeometryBuilder();
  const bark = species === 'oak' ? '#705541' : '#756b59';
  // Buttress roots sit on the soil rather than crossing below the tile.
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    b.stem([Math.sin(a) * 0.025, 0.18, Math.cos(a) * 0.025], [Math.sin(a) * 0.25, 0.075, Math.cos(a) * 0.25], 0.032, bark);
  }
  if (species === 'oak') {
    const joints: Vec3[] = [[0, 0.075, 0], [-0.025, 0.34, 0.01], [0.028, 0.65, -0.018], [0, 1.05, 0]];
    for (let i = 0; i < joints.length - 1; i++) b.stem(joints[i], joints[i + 1], 0.112 - i * 0.021, bark);
    // Short, offset ridges follow the bent trunk; no moving or transparent surfaces.
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, y = 0.13 + i % 4 * 0.09;
      b.stem([Math.sin(a) * 0.074, y, Math.cos(a) * 0.074], [Math.sin(a + 0.1) * 0.058, y + 0.17, Math.cos(a + 0.1) * 0.058], 0.006, i % 2 ? '#8a7054' : '#594838');
    }
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4, reach = 0.21 + i % 3 * 0.035;
      const fork: Vec3 = [Math.sin(a) * reach * 0.55, 0.67 + i % 3 * 0.07, Math.cos(a) * reach * 0.55];
      const end: Vec3 = [Math.sin(a) * reach, 0.95 + i % 4 * 0.085, Math.cos(a) * reach];
      b.stem([0, 0.48 + i % 3 * 0.06, 0], fork, 0.045, bark);
      b.stem(fork, end, 0.025, bark);
      b.ball(end, [0.18 + i % 2 * 0.025, 0.16, 0.18], i % 3 ? primary : secondary);
      for (let j = 0; j < 8; j++) {
        const turn = a + j * 2.4;
        const origin: Vec3 = [end[0] + Math.sin(turn) * 0.12, end[1] + (j % 3 - 1) * 0.085, end[2] + Math.cos(turn) * 0.12];
        b.stem(end, origin, 0.004, bark);
        b.add(oakLeaf.clone(), j % 3 ? primary : secondary, origin, [0.025, 0.07, 0.095], [-0.15 - j % 3 * 0.22, turn, 0.16]);
        if (j === 3 && i % 2 === 0) {
          const nut: Vec3 = [origin[0], origin[1] - 0.029, origin[2]];
          b.stem(origin, nut, 0.0025, '#6e583b');
          b.ball([nut[0], nut[1] - 0.018, nut[2]], [0.013, 0.023, 0.013], '#a48a51');
          b.ball(nut, [0.016, 0.009, 0.016], '#796843');
        }
      }
    }
  } else {
    b.add(new THREE.CylinderGeometry(0.003, 0.065, 1.425, 9), bark, [0, 0.7875, 0]);
    for (let tier = 0; tier < 7; tier++) {
      const y = 0.33 + tier * 0.16, reach = 0.37 - tier * 0.044;
      for (let arm = 0; arm < 6; arm++) {
        const angle = arm * Math.PI / 3 + tier * 0.48;
        const tip: Vec3 = [Math.sin(angle) * reach, y - 0.035, Math.cos(angle) * reach];
        b.stem([0, y, 0], tip, 0.008 - tier * 0.0006, bark);
        firSpray(b, [Math.sin(angle) * reach * 0.25, y, Math.cos(angle) * reach * 0.25], angle, reach * 0.8, primary, secondary);
        for (const side of [-1, 1]) {
          firSpray(b, [tip[0] * 0.55, y - 0.015, tip[2] * 0.55], angle + side * 0.68, reach * 0.46, primary, secondary);
        }
        if (tier === 4 && arm % 2 === 0) {
          const x = tip[0] * 0.65, z = tip[2] * 0.65;
          // Fir cones grow upright on the upper branches.
          b.ball([x, y + 0.043, z], [0.018, 0.048, 0.018], '#806649');
          for (let ring = 0; ring < 4; ring++) for (let scale = 0; scale < 5; scale++) {
            const a = scale * Math.PI * 2 / 5 + ring * 0.6;
            b.ball([x + Math.sin(a) * 0.014, y + 0.016 + ring * 0.017, z + Math.cos(a) * 0.014], [0.008, 0.006, 0.008], '#978062');
          }
        }
      }
    }
    for (let arm = 0; arm < 5; arm++) firSpray(b, [0, 1.43, 0], arm * 2.4, 0.065, primary, secondary);
    b.add(new THREE.ConeGeometry(0.025, 0.13, 7), secondary, [0, 1.48, 0]);
  }
  const geometry = b.finish();
  geometry.computeBoundingBox();
  geometry.userData = { species, botanicalDetail: true };
  return geometry;
}

function petalGeometry() {
  const vertices: number[] = [], indices: number[] = [];
  for (let row = 0; row <= 6; row++) {
    const t = row / 6;
    for (const side of [-1, 0, 1]) vertices.push(side * Math.sin(t * Math.PI) * 0.37, Math.sin(t * Math.PI) * 0.13 + t * t * 0.2 + Math.abs(side) * 0.08, t);
  }
  for (let row = 0; row < 6; row++) for (let col = 0; col < 2; col++) {
    const a = row * 3 + col; indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals(); return geometry;
}
const petal = petalGeometry();

export function createFlowerPatchGeometry(wild: boolean, foliage: string) {
  const b = new PlantGeometryBuilder();
  if (!wild) {
    b.add(new THREE.BoxGeometry(0.82, 0.065, 0.82), '#654c39', [0, 0.038, 0]);
    for (let side = 0; side < 4; side++) for (let stone = 0; stone < 6; stone++) {
      const along = -0.375 + stone * 0.15, across = side % 2 ? 0.435 : -0.435;
      b.add(new THREE.BoxGeometry(0.144, 0.06 + stone % 2 * 0.006, 0.065), stone % 3 ? '#999180' : '#aaa18e',
        side < 2 ? [along, 0.033, across] : [across, 0.033, along], [1, 1, 1], [0, side < 2 ? 0 : Math.PI / 2, 0]);
    }
    for (let i = 0; i < 19; i++) b.ball([Math.sin(i * 2.4) * 0.34, 0.073, Math.cos(i * 3.1) * 0.34], [0.012, 0.005, 0.009], '#846950');
  }
  const count = wild ? 5 : 15;
  for (let i = 0; i < count; i++) {
    const x = wild ? -0.32 + i * 0.16 : -0.29 + i % 5 * 0.145 + Math.sin(i * 2.4) * 0.015;
    const z = wild ? 0.27 + Math.sin(i * 2) * 0.035 : -0.26 + Math.floor(i / 5) * 0.25 + Math.cos(i * 2.4) * 0.02;
    const height = 0.2 + i % 3 * 0.047, turn = i * 2.4;
    const head: Vec3 = [x + Math.sin(turn) * 0.014, height, z + Math.cos(turn) * 0.014];
    b.stem([x, 0.072, z], [x, height * 0.65, z], 0.004, foliage);
    b.stem([x, height * 0.65, z], head, 0.003, foliage);
    for (let j = 0; j < 4; j++) {
      const a = turn + j * 2.4, y = 0.092 + j * 0.023;
      const origin: Vec3 = [x + Math.sin(a) * 0.014, y + 0.008, z + Math.cos(a) * 0.014];
      b.stem([x, y, z], origin, 0.0018, foliage);
      b.leaf(origin, 0.055 - j * 0.005, 0.019, a, foliage, 0.22);
    }
    if (i % 3 === 2) {
      // A short flowering spike breaks up the round daisy and rosette heads.
      b.stem(head, [head[0], head[1] + 0.071, head[2]], 0.002, foliage);
      for (let ring = 0; ring < 4; ring++) for (let flower = 0; flower < 4; flower++) {
        const a = flower * Math.PI / 2 + ring * 0.7, r = 0.019 - ring * 0.002;
        b.ball([head[0] + Math.sin(a) * r, head[1] + ring * 0.019, head[2] + Math.cos(a) * r], [0.012, 0.009, 0.012], ring % 2 ? '#a48fb1' : '#bca8c6');
      }
    } else {
      const daisy = i % 3 === 0, petals = daisy ? 11 : 7;
      for (let layer = 0; layer < (daisy ? 1 : 2); layer++) for (let p = 0; p < petals; p++) {
        const a = p * Math.PI * 2 / petals + layer * 0.43;
        const length = (daisy ? 0.047 : 0.039) * (1 - layer * 0.25);
        b.add(petal.clone(), daisy ? '#eee5cd' : layer ? '#d3a0a1' : '#bf878c', [head[0], head[1] + layer * 0.006, head[2]], [length, length, length], [layer * -0.5, a, 0]);
      }
      b.ball([head[0], head[1] + 0.007, head[2]], [0.012, 0.009, 0.012], '#c3a359');
      for (let seed = 0; seed < 7; seed++) {
        const a = seed * 2.4;
        b.ball([head[0] + Math.sin(a) * 0.007, head[1] + 0.014, head[2] + Math.cos(a) * 0.007], [0.0025, 0.0025, 0.0025], '#947a43');
      }
    }
    if (i % 5 === 1) {
      const bud: Vec3 = [x + 0.027, height - 0.035, z - 0.019];
      b.stem([x, height * 0.7, z], bud, 0.002, foliage);
      b.ball(bud, [0.011, 0.018, 0.011], '#bf878c');
      for (let s = 0; s < 3; s++) b.leaf([bud[0], bud[1] - 0.012, bud[2]], 0.018, 0.005, s * 2.1, foliage, 0.9);
    }
  }
  const geometry = b.finish(); geometry.computeBoundingBox();
  geometry.userData = { species: 'flowerbed', wild, botanicalDetail: true };
  return geometry;
}
