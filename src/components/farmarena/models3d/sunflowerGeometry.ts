import * as THREE from 'three';
import { CropGrowthState } from '../core/types';
import type { PlantGeometryBuilder } from './plantGeometry';

const petal = new THREE.BufferGeometry(), petalVertices: number[] = [], petalIndices: number[] = [];
for (let row = 0; row <= 6; row++) {
  const t = row / 6, width = Math.sin(t * Math.PI) * 0.015;
  for (const side of [-1, 0, 1]) petalVertices.push(side * width, 0.045 + t * 0.071, 0.006 + Math.sin(t * Math.PI) * (side === 0 ? 0.012 : 0.006));
}
for (let row = 0; row < 6; row++) for (let col = 0; col < 2; col++) { const a = row * 3 + col; petalIndices.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
petal.setAttribute('position', new THREE.Float32BufferAttribute(petalVertices, 3)); petal.setIndex(petalIndices); petal.computeVertexNormals();
const seed = new THREE.IcosahedronGeometry(1, 0);

/** Upright flower heads have a green back, cupped petals and a spiral seed disc. */
export function addSunflowers(b: PlantGeometryBuilder, state: CropGrowthState) {
  const dry = state === 'withered', small = state === 'seedling', ripe = state === 'ripe';
  const green = dry ? '#8b7b54' : '#66824b', light = dry ? '#a18d61' : '#879b58';
  let openHeads = 0;
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    const x = (col - 1) * 0.27, z = (row - 1) * 0.27, index = row * 3 + col;
    const base = 0.076, variation = 0.94 + index % 4 * 0.035;
    if (small) {
      b.stem([x, base, z], [x, base + 0.07, z], 0.007, green);
      for (const side of [-1, 1]) b.leaf([x, base + 0.05, z], 0.075, 0.026, side * Math.PI / 2, light, 0.25);
      b.leaf([x, base + 0.07, z], 0.045, 0.016, index, green, 0.8);
      continue;
    }
    const height = (ripe ? 0.47 : dry ? 0.4 : 0.31) * variation, lean = (col - 1) * 0.012;
    const tip = new THREE.Vector3(x + lean, base + height, z + (dry ? 0.035 : 0));
    b.stem([x, base, z], [x, base + height * 0.6, z], 0.013, green);
    b.stem([x, base + height * 0.6, z], tip.toArray() as [number, number, number], 0.01, green);
    for (let leaf = 0; leaf < 5; leaf++) {
      const angle = index * 0.4 + leaf * 2.4;
      const y = base + height * (0.18 + leaf * 0.13), origin: [number, number, number] = [x + Math.sin(angle) * 0.024, y + 0.012, z + Math.cos(angle) * 0.024];
      b.stem([x, y, z], origin, 0.004, green);
      b.leaf(origin, (ripe ? 0.15 : 0.12) * variation, 0.041, angle, leaf % 2 ? green : light, dry ? -0.65 : 0.3);
    }
    if (!ripe && !dry) {
      b.ball([tip.x, tip.y + 0.016, tip.z], [0.031, 0.039, 0.029], green);
      for (let i = 0; i < 5; i++) b.leaf([tip.x, tip.y, tip.z], 0.047, 0.012, i * Math.PI * 2 / 5, light, 1.1);
      continue;
    }
    const rotation = new THREE.Euler(dry ? 0.75 : -0.16 + index % 3 * 0.08, -0.3 + col * 0.24, 0), turn = new THREE.Quaternion().setFromEuler(rotation);
    const orient = (x: number, y: number, z: number): [number, number, number] => new THREE.Vector3(x, y, z).applyQuaternion(turn).add(tip).toArray() as [number, number, number];
    b.ball(orient(0, 0, -0.015), [0.061, 0.061, 0.018], green, [rotation.x, rotation.y, 0]);
    b.ball(orient(0, 0, 0.004), [0.056, 0.056, 0.014], dry ? '#70674e' : '#65563b', [rotation.x, rotation.y, 0]);
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i < (dry ? 9 : 14); i++) {
      const angle = i * Math.PI * 2 / (dry ? 9 : 14) + layer * 0.22;
      const localRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), angle);
      const euler = new THREE.Euler().setFromQuaternion(turn.clone().multiply(localRotation));
      b.add(petal.clone(), dry ? '#9b885a' : layer ? '#c8ad61' : '#d9bd6e', orient(0, 0, layer ? -0.008 : 0), [dry ? 0.62 : 1, dry ? 0.75 : layer ? 0.92 : 1, 1], [euler.x, euler.y, euler.z]);
    }
    for (let i = 0; i < 37; i++) {
      const radius = Math.sqrt(i / 37) * 0.049, angle = i * 2.399963;
      const surface = 0.004 + 0.014 * Math.sqrt(1 - (radius / 0.056) ** 2);
      b.add(seed.clone(), i % 3 ? '#9b8a5c' : '#b3a272', orient(Math.cos(angle) * radius, Math.sin(angle) * radius, surface + 0.0015), [0.0035, 0.0045, 0.0025], [rotation.x, rotation.y, angle]);
    }
    // Sepals remain visible behind the flower instead of a bare floating disc.
    for (let i = 0; i < 7; i++) {
      const angle = i * Math.PI * 2 / 7;
      b.ball(orient(Math.cos(angle) * 0.052, Math.sin(angle) * 0.052, -0.019), [0.013, 0.024, 0.006], light, [rotation.x, rotation.y, angle]);
    }
    if (ripe) openHeads++;
  }
  return openHeads;
}
