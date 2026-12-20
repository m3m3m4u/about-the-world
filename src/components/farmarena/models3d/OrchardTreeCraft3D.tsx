'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { CropGrowthState } from '../core/types';
import { PlantGeometryBuilder } from './plantGeometry';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';
import { createLateOrchardGeometry } from './LateOrchardGeometry';

export type OrchardSpecies = 'apple' | 'cherry' | 'pear' | 'plum' | 'walnut';
type Vec3 = [number, number, number];
const appleShape = new THREE.SphereGeometry(1, 14, 10);
const appleVertices = appleShape.getAttribute('position');
for (let i = 0; i < appleVertices.count; i++) {
  const x = appleVertices.getX(i), y = appleVertices.getY(i), z = appleVertices.getZ(i), angle = Math.atan2(z, x), rib = 1 + Math.cos(angle * 5) * 0.025;
  const poleIndent = y > 0.65 ? (y - 0.65) * 0.35 : y < -0.8 ? (y + 0.8) * 0.2 : 0;
  appleVertices.setXYZ(i, x * rib, y * 0.9 - poleIndent, z * rib);
}
appleShape.computeVertexNormals();
const pearShape = new THREE.LatheGeometry([[0, -1], [0.42, -0.96], [0.8, -0.73], [1, -0.3], [0.93, 0.08], [0.61, 0.45], [0.38, 0.8], [0.31, 1], [0, 1.04]].map(([r, y]) => new THREE.Vector2(r, y)), 14);

/** Species-specific branch structures and fruit are baked into one coloured mesh. */
export function createOrchardGeometry(species: OrchardSpecies, state: CropGrowthState, primary?: string, secondary?: string, isMature = false) {
  if (species === 'plum' || species === 'walnut') return createLateOrchardGeometry(species, state, primary, secondary);
  const b = new PlantGeometryBuilder();
  const matureApple = species === 'apple' && isMature;
  const seedling = state === 'seedling' && !matureApple, withered = state === 'withered';
  const dark = withered ? '#837454' : primary ?? (species === 'cherry' ? '#4b744c' : species === 'pear' ? '#617d4c' : '#567a49');
  const light = withered ? '#a18c67' : secondary ?? (species === 'cherry' ? '#71904f' : species === 'pear' ? '#8b9f63' : '#819956');
  const bark = species === 'cherry' ? '#866650' : '#7c6046';
  const size = matureApple ? 1 : seedling ? 0.43 : state === 'growing' ? 0.72 : 1;
  const height = species === 'pear' ? 1.72 : species === 'cherry' ? 1.5 : 1.39;
  b.stem([0, 0.055, 0], [-0.018, 0.48, 0.012], 0.085, bark);
  b.stem([-0.018, 0.48, 0.012], [0.023, 0.94, -0.014], 0.058, bark);
  b.stem([0.023, 0.94, -0.014], [0.01, height, 0], 0.032, bark);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5 + 0.3;
    b.stem([Math.sin(a) * 0.2, 0.055, Math.cos(a) * 0.2], [0, 0.2, 0], 0.025, bark);
    b.stem([Math.sin(a) * 0.069, 0.21, Math.cos(a) * 0.069], [Math.sin(a) * 0.043, 0.56, Math.cos(a) * 0.043], 0.004, '#9a7a58');
  }
  // Horizontal lenticels make cherry bark distinct from the other trunks.
  if (species === 'cherry') for (let i = 0; i < 8; i++) {
    const a = i * 2.4, y = 0.24 + i * 0.055;
    b.stem([Math.sin(a) * 0.058, y, Math.cos(a) * 0.058], [Math.sin(a + 0.6) * 0.058, y + 0.002, Math.cos(a + 0.6) * 0.058], 0.003, '#b49b7a');
  }
  const branches = seedling ? 5 : species === 'apple' ? 8 : 10;
  let fruitBodies = 0;
  for (let i = 0; i < branches; i++) {
    const a = i * 2.4 + (species === 'cherry' ? 0.45 : 0), tier = Math.floor(i / 3);
    const radius = species === 'pear' ? 0.34 - tier * 0.075 : (species === 'cherry' ? 0.38 : 0.33) + i % 3 * 0.04;
    const y = species === 'pear' ? 1.03 + tier * 0.2 + i % 2 * 0.025 : (species === 'cherry' ? 1.18 : 1.07) + i % 3 * 0.105;
    const x = Math.sin(a) * radius, z = Math.cos(a) * radius;
    const start: Vec3 = [0, 0.56 + (species === 'pear' ? tier * 0.13 : i % 3 * 0.07), 0];
    const fork: Vec3 = [x * 0.58, y - 0.14, z * 0.58];
    b.stem(start, fork, 0.032, bark); b.stem(fork, [x, y, z], 0.021, bark);
    if (!withered || i % 3 === 0) {
      const leafy = withered ? 0.6 : 1;
      b.ball([x, y + 0.04, z], [(species === 'pear' ? 0.175 : 0.195) * leafy, (species === 'cherry' ? 0.17 : 0.185) * leafy, 0.18 * leafy], i % 3 ? dark : light);
    }
    const leafCount = seedling ? 4 : species === 'cherry' ? 8 : 7;
    for (let leaf = 0; leaf < leafCount; leaf++) {
      const turn = a + leaf * 2.4;
      const origin: Vec3 = [x + Math.sin(turn) * 0.11, y + 0.09 + leaf % 3 * 0.025, z + Math.cos(turn) * 0.11];
      b.stem([x, y, z], origin, 0.003, bark);
      if (!withered || leaf % 3 === 0) b.leaf(origin, species === 'cherry' ? 0.14 : 0.12, species === 'cherry' ? 0.024 : 0.035, turn, leaf % 2 ? light : dark, 0.2 + leaf % 3 * 0.12);
    }
    if (state === 'growing' && i % 2 === 0) {
      b.flower([x + Math.sin(a) * 0.17, y + 0.015, z + Math.cos(a) * 0.17], 0.027, species === 'cherry' ? '#d8c1bb' : '#e2d8c3');
    }
    if (state !== 'ripe') continue;
    for (let cluster = 0; cluster < 2; cluster++) {
      const turn = a + (cluster ? 0.65 : -0.35), reach = species === 'pear' ? 0.18 : 0.2;
      const tie: Vec3 = [x + Math.sin(turn) * reach, y + 0.035, z + Math.cos(turn) * reach];
      b.stem([x, y, z], tie, 0.004, bark);
      if (species === 'cherry') {
        for (const side of [-1, 1]) {
          const fruit: Vec3 = [tie[0] + side * 0.027, y - 0.085 - cluster * 0.018, tie[2] + side * 0.014];
          b.stem(tie, [fruit[0], fruit[1] + 0.03, fruit[2]], 0.0025, '#7b7c48');
          b.ball(fruit, [0.034, 0.033, 0.034], (i + cluster) % 3 ? '#a65a54' : '#874a4b');
          fruitBodies++;
        }
      } else {
        const fruit: Vec3 = [tie[0], y - 0.08, tie[2]];
        if (species === 'pear') {
          b.add(pearShape.clone(), (i + cluster) % 3 ? '#b6b16b' : '#c4b67a', fruit, [0.052, 0.074, 0.052], [0, turn, cluster ? 0.12 : -0.12]);
          b.stem([fruit[0], fruit[1] + 0.073, fruit[2]], tie, 0.004, '#7c6845');
        } else {
          b.add(appleShape.clone(), (i + cluster) % 4 ? '#b57156' : '#a4ac67', fruit, [0.06, 0.06, 0.06], [0, turn, 0]);
          b.stem([fruit[0], fruit[1] + 0.046, fruit[2]], tie, 0.004, '#7b6746');
          b.ball([fruit[0], fruit[1] + 0.044, fruit[2]], [0.009, 0.003, 0.009], '#8c754e');
        }
        fruitBodies++;
      }
      b.leaf(tie, 0.062, 0.018, turn + 0.9, light, 0.15);
    }
  }
  if (!withered) {
    b.ball([0.01, height + 0.015, 0], [species === 'pear' ? 0.145 : 0.215, 0.17, species === 'pear' ? 0.14 : 0.2], dark);
    for (let i = 0; i < 5; i++) b.leaf([Math.sin(i * 2.4) * 0.09, height + 0.1, Math.cos(i * 2.4) * 0.09], 0.1, 0.028, i * 2.4, light, 0.3);
  }
  const geometry = b.finish();
  // Keep the root collar on the soil surface as the sapling grows.
  geometry.scale(size, size, size); geometry.translate(0, (species === 'apple' ? 0.005 : 0.0725) - 0.055 * size, 0);
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  geometry.userData = { species, state, fruitBodies };
  return geometry;
}

export default function OrchardTreeCraft({ species, cropState, primary, secondary, isMature = false }: { species: OrchardSpecies; cropState: CropGrowthState; primary?: string; secondary?: string; isMature?: boolean }) {
  const geometry = useMemo(() => createOrchardGeometry(species, cropState, primary, secondary, isMature), [species, cropState, primary, secondary, isMature]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <group name={`orchard-${species}-${cropState}`}>
    {species !== 'apple' && <mesh receiveShadow position={[0, 0.04, 0]}><cylinderGeometry args={[0.55, 0.6, 0.065, 24]} /><FarmSurfaceMaterial surface="soil" color="#817052" roughness={1} /></mesh>}
    <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.88} side={THREE.DoubleSide} /></mesh>
  </group>;
}
