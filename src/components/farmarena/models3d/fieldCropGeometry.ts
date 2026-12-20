import * as THREE from 'three';
import type { CropGrowthState, FarmItemType } from '../core/types';
import type { PlantGeometryBuilder } from './plantGeometry';

type Vec3 = [number, number, number];
type Plant = { b: PlantGeometryBuilder; x: number; z: number; index: number; state: CropGrowthState };
const grain = new THREE.IcosahedronGeometry(1, 0);
const berry = new THREE.LatheGeometry([[0, -1], [0.32, -0.8], [0.7, -0.35], [1, 0.3], [0.82, 0.75], [0, 0.88]].map(([r, y]) => new THREE.Vector2(r, y)), 10);
const pumpkin = new THREE.SphereGeometry(1, 24, 12);
const pumpkinPositions = pumpkin.getAttribute('position');
for (let i = 0; i < pumpkinPositions.count; i++) {
  const x = pumpkinPositions.getX(i), y = pumpkinPositions.getY(i), z = pumpkinPositions.getZ(i);
  const rib = 1 + Math.cos(Math.atan2(z, x) * 10) * 0.075;
  pumpkinPositions.setXYZ(i, x * rib, y * 0.76 - Math.max(0, y - 0.7) * 0.2, z * rib);
}
pumpkin.computeVertexNormals();

/** The same leaf silhouette is bent in local space, then turned around its stalk. */
function leaf(b: PlantGeometryBuilder, origin: Vec3, length: number, width: number, angle: number, lift: number, color: string, lobes = 0) {
  const points: number[] = [], indices: number[] = [];
  for (let row = 0; row <= 8; row++) {
    const t = row / 8;
    const spread = Math.sin(Math.PI * t) * width * (1 + Math.sin(t * Math.PI * 6) * lobes);
    for (const side of [-1, 0, 1]) points.push(side * spread,
      Math.sin(t * Math.PI) * length * (side === 0 ? 0.16 : 0.055) - t * t * length * 0.12, t * length);
  }
  for (let row = 0; row < 8; row++) for (let col = 0; col < 2; col++) {
    const a = row * 3 + col;
    indices.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(-lift, angle, 0, 'YXZ')));
  b.add(geometry, color, origin, [1, 1, 1], [rotation.x, rotation.y, rotation.z]);
}

function palette(state: CropGrowthState) {
  return state === 'withered' ? ['#8d7d58', '#ae976d'] : ['#557b43', '#7b9650'];
}

function carrot({ b, x, z, index, state }: Plant) {
  const [green, light] = palette(state), ripe = state === 'ripe', dry = state === 'withered';
  const height = state === 'seedling' ? 0.065 : state === 'growing' ? 0.12 : 0.19;
  if (ripe) {
    b.ball([x, 0.085, z], [0.041, 0.052, 0.041], '#d88d49');
    b.add(new THREE.TorusGeometry(0.022, 0.003, 4, 10), '#bc7138', [x, 0.127, z], [1, 0.5, 1], [Math.PI / 2, 0, 0]);
  }
  for (let frond = 0; frond < (state === 'seedling' ? 2 : 5); frond++) {
    const a = frond * 2.4 + index;
    const tip: Vec3 = [x + Math.sin(a) * height * 0.38, 0.1 + height * (dry ? 0.5 : 1), z + Math.cos(a) * height * 0.38];
    b.stem([x, 0.1, z], tip, 0.0035, green);
    for (let pair = 1; pair <= 4; pair++) {
      const t = pair / 5;
      for (const side of [-1, 1]) leaf(b, [x + (tip[0] - x) * t, 0.1 + (tip[1] - 0.1) * t, z + (tip[2] - z) * t],
        height * (0.42 - t * 0.2), 0.007, a + side * 1.05, dry ? -0.3 : 0.4, pair % 2 ? light : green, 0.22);
    }
  }
}

function cereal({ b, x, z, index, state }: Plant, corn: boolean) {
  const dry = state === 'withered', ripe = state === 'ripe', small = state === 'seedling';
  const [green, light] = !corn && ripe ? ['#bea063', '#dcc187'] : palette(state);
  const height = (small ? 0.09 : state === 'growing' ? 0.31 : corn ? 0.57 : 0.46)
    * (0.94 + index % 3 * 0.035) * (dry ? 0.82 : 1);
  const tip: Vec3 = [x + (dry ? 0.025 : 0.008), 0.08 + height, z];
  b.stem([x, 0.08, z], tip, small ? 0.004 : corn ? 0.012 : 0.0045, green);
  for (let i = 0; i < (small ? 2 : corn ? 6 : 3); i++) {
    const y = 0.08 + height * (0.18 + i * (corn ? 0.12 : 0.21));
    const a = index * 0.3 + i * 2.45;
    const length = small ? 0.07 : corn ? 0.17 : 0.12;
    leaf(b, [x, y, z], length, corn ? 0.022 : 0.008, a, dry ? -0.55 : 0.35, i % 2 ? light : green);
    if (corn && !small) b.add(new THREE.TorusGeometry(0.012, 0.002, 3, 8), light, [x, y, z], [1, 1, 1], [Math.PI / 2, 0, 0]);
  }
  if (small || state === 'growing') return;
  if (!corn) {
    const head = new THREE.Vector3(...tip);
    for (let i = 0; i < 6; i++) for (const side of [-1, 1]) {
      const y = head.y + i * 0.014;
      b.add(grain.clone(), dry ? '#a68d63' : i % 2 ? '#d0ad66' : '#e4c487', [head.x + side * 0.012, y, z], [0.01, 0.017, 0.009], [0, index, -side * 0.45]);
      b.stem([head.x + side * 0.018, y, z], [head.x + side * 0.035, y + 0.045, z], 0.0011, light);
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4;
      b.stem(tip, [tip[0] + Math.sin(a) * 0.04, tip[1] + 0.06, z + Math.cos(a) * 0.04], 0.002, dry ? '#ac956a' : '#b9a477');
    }
    const cx = x + 0.031, cy = 0.08 + height * 0.6;
    b.ball([cx, cy, z], [0.027, 0.079, 0.027], dry ? '#9c885a' : '#d1b365');
    // Four visible kernel rows, enclosed by two pointed husk leaves.
    for (let row = 0; row < 6; row++) for (let column = 0; column < 4; column++) {
      const a = column * Math.PI / 2;
      b.add(grain.clone(), dry ? '#baa271' : row % 2 ? '#e0c381' : '#d5b363',
        [cx + Math.sin(a) * 0.026, cy - 0.055 + row * 0.021, z + Math.cos(a) * 0.026], [0.008, 0.008, 0.007]);
    }
    for (const side of [-1, 1]) leaf(b, [cx, cy - 0.075, z], 0.14, 0.021, side * 1.2, 1.0, green);
    for (let i = 0; i < 3; i++) b.stem([cx, cy + 0.07, z], [cx + 0.012 + i * 0.004, cy + 0.09, z + i * 0.005], 0.0013, '#99794b');
  }
}

function strawberry({ b, x, z, index, state }: Plant) {
  const [green, light] = palette(state), small = state === 'seedling', dry = state === 'withered';
  for (let i = 0; i < (small ? 2 : 4); i++) {
    const a = index + i * 2.4, length = small ? 0.025 : 0.06;
    const origin: Vec3 = [x + Math.sin(a) * length, small ? 0.11 : 0.155, z + Math.cos(a) * length];
    b.stem([x, 0.08, z], origin, 0.003, green);
    for (let l = -1; l <= 1; l++) leaf(b, origin, small ? 0.035 : 0.062, small ? 0.012 : 0.025, a + l * 1.1, dry ? -0.55 : 0.2, i % 2 ? green : light, 0.16);
  }
  if (small || dry) return;
  if (state === 'growing') {
    b.flower([x + 0.045, 0.17, z], 0.022, '#eee6ce');
    return;
  }
  for (const side of [-1, 1]) {
    const fx = x + side * 0.065, fz = z + 0.035;
    b.stem([x, 0.14, z], [fx, 0.125, fz], 0.0025, green);
    b.add(berry.clone(), side > 0 ? '#c6574b' : '#ab443f', [fx, 0.1, fz], [0.026, 0.034, 0.026]);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, y = 0.09 + i % 3 * 0.011, r = y < 0.095 ? 0.018 : 0.025;
      b.add(grain.clone(), '#e7c38d', [fx + Math.sin(a) * r, y, fz + Math.cos(a) * r], [0.002, 0.003, 0.002]);
    }
    for (let i = 0; i < 5; i++) leaf(b, [fx, 0.129, fz], 0.022, 0.007, i * Math.PI * 0.4, 0.1, green);
  }
  b.flower([x - 0.03, 0.18, z - 0.04], 0.02, '#eee6ce');
}

function potato({ b, x, z, index, state }: Plant) {
  const [green, light] = palette(state), small = state === 'seedling', dry = state === 'withered';
  for (let branch = 0; branch < (small ? 1 : 3); branch++) {
    const a = index + branch * 2.094, height = small ? 0.07 : state === 'growing' ? 0.135 : 0.2;
    const top: Vec3 = [x + Math.sin(a) * 0.04, 0.08 + height * (dry ? 0.6 : 1), z + Math.cos(a) * 0.04];
    b.stem([x, 0.08, z], top, 0.004, green);
    for (let i = 1; i <= (small ? 1 : 3); i++) for (const side of [-1, 1]) {
      const t = i / 4;
      leaf(b, [x + (top[0] - x) * t, 0.08 + height * t, z + (top[2] - z) * t], small ? 0.04 : 0.075, 0.023, a + side * 1.1, dry ? -0.45 : 0.35, i % 2 ? light : green);
    }
    leaf(b, top, 0.055, 0.024, a, dry ? -0.5 : 0.4, light);
    if (state === 'ripe' && branch < 2) b.flower([top[0], top[1] + 0.015, top[2]], 0.025, '#c6b5ce');
  }
}

function pumpkinVine({ b, x, z, index, state }: Plant) {
  const [green, light] = palette(state), small = state === 'seedling', ripe = state === 'ripe', dry = state === 'withered';
  const a = index * 1.6, length = small ? 0.07 : 0.2;
  for (let i = 0; i < 3; i++) {
    const origin: Vec3 = [x + Math.sin(a) * length * i / 3, 0.085, z + Math.cos(a) * length * i / 3];
    const next: Vec3 = [x + Math.sin(a) * length * (i + 1) / 3, 0.088, z + Math.cos(a) * length * (i + 1) / 3];
    b.stem(origin, next, 0.005, green);
    const leafOrigin: Vec3 = [origin[0], small ? 0.12 : 0.16, origin[2]];
    b.stem(origin, leafOrigin, 0.004, green);
    leaf(b, leafOrigin, small ? 0.05 : 0.105, small ? 0.022 : 0.047, a + i * 2.4, dry ? -0.5 : 0.15, i % 2 ? green : light, 0.25);
  }
  if (small || dry) return;
  for (let i = 0; i < 10; i++) {
    const t = i * 0.65;
    b.stem([x - 0.075 + Math.sin(t) * 0.016, 0.1 + i * 0.003, z + 0.07 + Math.cos(t) * 0.016],
      [x - 0.075 + Math.sin(t + 0.65) * 0.016, 0.103 + i * 0.003, z + 0.07 + Math.cos(t + 0.65) * 0.016], 0.0015, light);
  }
  if (!ripe) { b.flower([x - 0.045, 0.14, z - 0.03], 0.025, '#d9b368'); return; }
  const r = 0.115 + index % 2 * 0.015;
  b.add(pumpkin.clone(), index % 2 ? '#c58b4a' : '#ce974d', [x, 0.08 + r * 0.76, z], [r, r, r], [0, index * 0.3, 0]);
  b.stem([x, 0.08 + r * 1.35, z], [x + 0.013, 0.08 + r * 1.8, z], 0.012, '#697149');
}

function beet({ b, x, z, index, state }: Plant) {
  const [green, light] = palette(state), small = state === 'seedling', dry = state === 'withered';
  if (state === 'ripe') {
    b.ball([x, 0.095, z], [0.066, 0.057, 0.066], '#a96c6c');
    b.add(new THREE.TorusGeometry(0.03, 0.004, 4, 12), '#b69b7a', [x, 0.143, z], [1, 1, 1], [Math.PI / 2, 0, 0]);
  }
  for (let i = 0; i < (small ? 2 : 7); i++) {
    const a = i * 2.4 + index, y = small ? 0.12 : 0.16;
    const end: Vec3 = [x + Math.sin(a) * 0.03, y, z + Math.cos(a) * 0.03];
    b.stem([x, 0.09, z], end, 0.003, dry ? '#99846a' : '#a47168');
    leaf(b, end, small ? 0.05 : state === 'growing' ? 0.105 : 0.15, small ? 0.018 : 0.038, a, dry ? -0.6 : 0.4, i % 2 ? green : light, 0.12);
  }
}

function clover({ b, x, z, index, state }: Plant) {
  const [green, light] = palette(state), small = state === 'seedling', dry = state === 'withered';
  for (let i = 0; i < (small ? 1 : 4); i++) {
    const a = i * 2.4 + index;
    const top: Vec3 = [x + Math.sin(a) * 0.05, small ? 0.12 : 0.15 + i % 2 * 0.025, z + Math.cos(a) * 0.05];
    b.stem([x, 0.08, z], top, 0.0025, green);
    for (let l = 0; l < 3; l++) {
      const turn = a + l * Math.PI * 2 / 3;
      leaf(b, top, small ? 0.025 : 0.043, small ? 0.013 : 0.023, turn, dry ? -0.3 : 0.08, i % 2 ? green : light);
      if (!small && !dry) b.ball([top[0] + Math.sin(turn) * 0.024, top[1] + 0.003, top[2] + Math.cos(turn) * 0.024], [0.009, 0.0015, 0.009], '#a8b981');
    }
  }
  if (state !== 'ripe') return;
  const head: Vec3 = [x, 0.22, z];
  b.stem([x, 0.08, z], head, 0.003, green);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4, y = -0.018 + i / 14 * 0.036, radius = Math.sqrt(Math.max(0, 0.022 ** 2 - y ** 2));
    b.add(grain.clone(), index % 2 ? '#bd94b1' : '#e4dcc4', [x + Math.sin(a) * radius, head[1] + y, z + Math.cos(a) * radius], [0.009, 0.008, 0.009]);
  }
}

/** Eight field species, all with their own young, mature and dry silhouette. */
export function addFieldCrops(b: PlantGeometryBuilder, type: FarmItemType, state: CropGrowthState) {
  const broad = type === 'crop-pumpkin' || type === 'crop-beet';
  const rows = broad ? [-0.22, 0.22] : [-0.27, 0, 0.27];
  rows.forEach((z, row) => rows.forEach((x, col) => {
    const plant = { b, x, z, state, index: row * rows.length + col };
    switch (type) {
      case 'crop-carrot': carrot(plant); break;
      case 'crop-wheat':
        // Wheat tillers form a small clump instead of a single isolated stalk.
        for (let tiller = 0; tiller < 3; tiller++) cereal({ ...plant,
          x: x + Math.sin(tiller * 2.094 + plant.index) * 0.035,
          z: z + Math.cos(tiller * 2.094 + plant.index) * 0.035,
          index: plant.index + tiller,
        }, false);
        break;
      case 'crop-corn': cereal(plant, true); break;
      case 'crop-strawberry': strawberry(plant); break;
      case 'crop-potato': potato(plant); break;
      case 'crop-pumpkin': pumpkinVine(plant); break;
      case 'crop-beet': beet(plant); break;
      case 'crop-clover': clover(plant); break;
    }
  }));
}
