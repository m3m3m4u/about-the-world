import * as THREE from 'three';
import { CropGrowthState } from '../core/types';
import { PlantGeometryBuilder } from './plantGeometry';

export type LateOrchardSpecies = 'plum' | 'walnut';
type Vec3 = [number, number, number];
const plumCrease = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.05, 0.022), new THREE.Vector3(0, 0, 0.042), new THREE.Vector3(0, 0.054, 0.022)]), 10, 0.0014, 3, false);

export function createLateOrchardGeometry(species: LateOrchardSpecies, state: CropGrowthState, primary?: string, secondary?: string) {
  const b = new PlantGeometryBuilder(), walnut = species === 'walnut', small = state === 'seedling', dry = state === 'withered';
  const dark = dry ? '#827455' : primary ?? (walnut ? '#61784d' : '#56734d');
  const light = dry ? '#a18d69' : secondary ?? (walnut ? '#87945e' : '#7f925d');
  const bark = walnut ? '#80705a' : '#7d5e48', top = walnut ? 1.59 : 1.58;
  b.stem([0, 0.055, 0], [-0.018, 0.51, 0.014], walnut ? 0.105 : 0.072, bark);
  b.stem([-0.018, 0.51, 0.014], [0.025, 1.04, -0.012], walnut ? 0.071 : 0.045, bark);
  b.stem([0.025, 1.04, -0.012], [0, top, 0], 0.029, bark);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + 0.2;
    b.stem([Math.sin(a) * (walnut ? 0.25 : 0.17), 0.055, Math.cos(a) * (walnut ? 0.25 : 0.17)], [0, 0.23, 0], walnut ? 0.033 : 0.022, bark);
    b.stem([Math.sin(a) * (walnut ? 0.087 : 0.06), 0.19, Math.cos(a) * (walnut ? 0.087 : 0.06)], [Math.sin(a + 0.09) * (walnut ? 0.058 : 0.035), 0.64, Math.cos(a + 0.09) * (walnut ? 0.058 : 0.035)], 0.005, '#a18b69');
  }
  const count = small ? 5 : 10;
  let fruitBodies = 0;
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + 0.25, r = walnut ? 0.4 + i % 3 * 0.045 : 0.29 + i % 3 * 0.035;
    const y = walnut ? 1.12 + i % 3 * 0.13 : 1.12 + i % 4 * 0.12;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    const fork: Vec3 = [x * 0.57, y - 0.16, z * 0.57];
    b.stem([0.01, 0.56 + i % 3 * 0.1, 0], fork, walnut ? 0.043 : 0.027, bark);
    b.stem(fork, [x, y, z], walnut ? 0.028 : 0.017, bark);
    if (!dry || i % 3 === 0) b.ball([x, y + 0.04, z], [walnut ? 0.24 : 0.18, walnut ? 0.2 : 0.19, walnut ? 0.225 : 0.17], i % 3 ? dark : light);
    const sprays = small ? 2 : walnut ? 4 : 6;
    for (let j = 0; j < sprays; j++) {
      const turn = a + j * 2.1;
      const origin: Vec3 = [x + Math.sin(turn) * 0.07, y + 0.1 + j % 2 * 0.025, z + Math.cos(turn) * 0.07];
      b.stem([x, y, z], origin, 0.003, bark);
      if (walnut) {
        const end: Vec3 = [origin[0] + Math.sin(turn) * 0.2, origin[1] + 0.045, origin[2] + Math.cos(turn) * 0.2];
        b.stem(origin, end, 0.0025, dry ? '#8b7955' : '#7f8a55');
        for (let node = 1; node <= 3; node++) for (const side of [-1, 1]) {
          if (dry && (node + j) % 3) continue;
          b.leaf([origin[0] + Math.sin(turn) * node * 0.05, origin[1] + node * 0.01, origin[2] + Math.cos(turn) * node * 0.05], 0.08, 0.024, turn + side * 1.05, node % 2 ? dark : light, dry ? -0.2 : 0.3);
        }
        if (!dry) b.leaf(end, 0.095, 0.028, turn, light, 0.3);
      } else if (!dry || j % 3 === 0) b.leaf(origin, 0.12, 0.029, turn, j % 2 ? dark : light, 0.3);
    }
    if (state === 'growing' && !walnut && i % 2 === 0) b.flower([x + Math.sin(a) * 0.16, y + 0.02, z + Math.cos(a) * 0.16], 0.025, '#ded8c6');
    if (state !== 'ripe') continue;
    for (let cluster = 0; cluster < 2; cluster++) {
      const turn = a + (cluster ? 0.5 : -0.3), reach = walnut ? 0.23 : 0.18;
      const tie: Vec3 = [x + Math.sin(turn) * reach, y + 0.04, z + Math.cos(turn) * reach];
      const fruit: Vec3 = [tie[0], y - 0.08, tie[2]];
      b.stem([x, y, z], tie, 0.004, bark);
      b.stem(tie, [fruit[0], fruit[1] + (walnut ? 0.052 : 0.059), fruit[2]], 0.0035, '#7d784a');
      if (walnut) {
        b.ball(fruit, [0.053, 0.056, 0.05], '#9ba174');
        if ((i + cluster) % 3 === 0) {
          b.ball([fruit[0], fruit[1], fruit[2] + 0.026], [0.035, 0.045, 0.027], '#a58a66');
          b.stem([fruit[0], fruit[1] - 0.035, fruit[2] + 0.046], [fruit[0], fruit[1] + 0.035, fruit[2] + 0.046], 0.0016, '#7f6d50');
        }
      } else {
        b.ball(fruit, [0.044, 0.063, 0.041], (i + cluster) % 3 ? '#77758e' : '#69677f', [0, turn, 0.1]);
        b.add(plumCrease.clone(), '#5d6075', fruit, [1, 1, 1], [0, turn, 0.1]);
      }
      b.leaf(tie, walnut ? 0.085 : 0.065, 0.022, turn + 0.9, light, 0.25);
      fruitBodies++;
    }
  }
  if (!dry) {
    b.ball([0, top, 0], [walnut ? 0.24 : 0.15, 0.17, walnut ? 0.22 : 0.15], dark);
    for (let i = 0; i < 6; i++) b.leaf([Math.sin(i * 2.4) * 0.1, top + 0.09, Math.cos(i * 2.4) * 0.1], 0.1, 0.027, i * 2.4, light, 0.3);
  }
  const geometry = b.finish(), size = small ? 0.43 : state === 'growing' ? 0.72 : 1;
  geometry.scale(size, size, size); geometry.translate(0, 0.0725 - 0.055 * size, 0);
  geometry.computeBoundingBox(); geometry.computeBoundingSphere(); geometry.userData = { species, state, fruitBodies };
  return geometry;
}
