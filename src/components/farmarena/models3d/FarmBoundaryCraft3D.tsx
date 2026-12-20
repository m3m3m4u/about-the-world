'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { PathNeighbors } from './PathModels3D';
import { CraftBatch, CraftPiece } from './FarmCraftDetails3D';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';

type Vec3 = [number, number, number];
const wood = '#92704b', iron = '#5e6855';
function beam(a: Vec3, b: Vec3, width: number, color = wood): CraftPiece {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
  const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize()));
  return { position: start.add(end).multiplyScalar(0.5).toArray() as Vec3, scale: [width, delta.length(), width], rotation: [rotation.x, rotation.y, rotation.z], color };
}
const postCap = new THREE.ConeGeometry(0.072, 0.055, 4); postCap.rotateY(Math.PI / 4);
export function WoodFenceCraft({ neighbors }: { neighbors: PathNeighbors }) {
  const isolated = !Object.values(neighbors).some(Boolean);
  const posts = isolated ? [-0.42, 0, 0.42] : [0];
  const details = useMemo(() => {
    const rails: CraftPiece[] = [], bolts: CraftPiece[] = [], caps: CraftPiece[] = [];
    const directions: Vec3[] = isolated ? [[-0.42, 0, 0], [0.42, 0, 0]] : [neighbors.north && [0, 0, -0.5], neighbors.south && [0, 0, 0.5], neighbors.east && [0.5, 0, 0], neighbors.west && [-0.5, 0, 0]].filter(Boolean) as Vec3[];
    for (const [x, , z] of directions) {
      for (const y of [0.16, 0.32]) rails.push({ position: [x / 2, y, z / 2], scale: [x ? Math.abs(x) : 0.04, 0.055, z ? Math.abs(z) : 0.04], color: wood });
      const offsetX = x ? 0 : 0.029, offsetZ = x ? 0.029 : 0;
      rails.push(beam([offsetX, 0.18, offsetZ], [x + offsetX, 0.3, z + offsetZ], 0.022, '#806242'));
    }
    for (const x of (isolated ? [-0.42, 0, 0.42] : [0])) {
      caps.push({ position: [x, 0.46, 0], scale: [1, 1, 1], color: '#795c3d' });
      rails.push({ position: [x, 0.055, 0], scale: [0.105, 0.035, 0.105], color: '#8c967f' });
      for (const side of [-1, 1]) for (const y of [0.16, 0.32]) {
        bolts.push({ position: [x, y, side * 0.05], rotation: [Math.PI / 2, 0, 0], scale: [0.008, 0.009, 0.008], color: iron });
        bolts.push({ position: [x + side * 0.05, y, 0], rotation: [0, 0, Math.PI / 2], scale: [0.008, 0.009, 0.008], color: iron });
        rails.push({ position: [x, y, side * 0.046], scale: [0.025, 0.045, 0.005], color: '#8b9380' });
      }
    }
    return { rails, bolts, caps };
  }, [isolated, neighbors.north, neighbors.south, neighbors.east, neighbors.west]);
  return <group name="wood-fence-craft"><CraftBatch pieces={details.rails} /><CraftBatch pieces={details.bolts} shape="cylinder" /><CraftBatch pieces={details.caps} geometry={postCap} />
    {posts.map(x => <mesh key={x} position={[x, 0.22, 0]} castShadow><boxGeometry args={[0.09, 0.44, 0.09]} /><FarmSurfaceMaterial surface="wood" color="#795b3d" roughness={0.9} /></mesh>)}
  </group>;
}

const gravel = new THREE.DodecahedronGeometry(1, 0);
const grassBlade = new THREE.ConeGeometry(1, 1, 4);
function hash(seed: number, i: number) { const value = Math.sin(seed * 113 + i * 73.7) * 12345.678; return value - Math.floor(value); }
export function DirtRoadCraftDetails({ neighbors, seed, foliage }: { neighbors: PathNeighbors; seed: number; foliage: string }) {
  const stones = useMemo<CraftPiece[]>(() => Array.from({ length: 24 }, (_, i) => {
    const along = hash(seed, i) * 0.88 - 0.44, edge = (i % 2 ? -1 : 1) * (0.34 + hash(seed, i + 37) * 0.1), size = 0.012 + hash(seed, i + 17) * 0.012;
    return { position: [i % 3 ? edge : along, 0.033, i % 3 ? along : edge], rotation: [0.1, hash(seed, i + 31) * 3, 0.2], scale: [size, size * 0.32, size * 0.77], color: i % 3 ? '#acaa91' : '#918e76' };
  }), [seed]);
  const grass = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [];
    const edges = [[!neighbors.north, 0, -1], [!neighbors.south, 0, 1], [!neighbors.west, -1, 0], [!neighbors.east, 1, 0]] as const;
    edges.forEach(([free, x, z], i) => {
      if (!free) return;
      for (let clump = 0; clump < 3; clump++) for (let blade = 0; blade < 3; blade++) {
        const along = -0.3 + clump * 0.3 + (hash(seed, i * 12 + clump) - 0.5) * 0.04, height = 0.028 + blade * 0.01;
        pieces.push({ position: [x * 0.465 + (z ? along + blade * 0.006 : 0), 0.028 + height / 2, z * 0.465 + (x ? along + blade * 0.006 : 0)], rotation: [0.18 * (blade - 1), i, 0.12], scale: [0.005, height, 0.008], color: foliage });
      }
    });
    const isolated = !neighbors.north && !neighbors.south && !neighbors.east && !neighbors.west, ns = (neighbors.north || neighbors.south || isolated) && !neighbors.east && !neighbors.west, ew = (neighbors.east || neighbors.west) && !neighbors.north && !neighbors.south;
    if (ns || ew) for (let i = 0; i < 9; i++) {
      const along = -0.36 + i * 0.09;
      pieces.push({ position: [ns ? (hash(seed, i + 91) - 0.5) * 0.07 : along, 0.042, ns ? along : (hash(seed, i + 91) - 0.5) * 0.07], rotation: [0.2, i, -0.15], scale: [0.004, 0.022, 0.008], color: '#8b9067' });
    }
    return pieces;
  }, [neighbors.north, neighbors.south, neighbors.east, neighbors.west, seed, foliage]);
  const treads = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [], isolated = !neighbors.north && !neighbors.south && !neighbors.east && !neighbors.west;
    for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
      const v = -0.42 + i * 0.12;
      if ((v < 0 ? neighbors.north : neighbors.south) || isolated && Math.abs(v) < 0.35) pieces.push({ position: [side * 0.22, 0.0325, v], rotation: [0, side * 0.23, 0], scale: [0.07, 0.002, 0.007], color: '#8b795d' });
      if (v < 0 ? neighbors.west : neighbors.east) pieces.push({ position: [v, 0.0345, side * 0.22], rotation: [0, side * -0.23, 0], scale: [0.007, 0.002, 0.07], color: '#8b795d' });
    }
    return pieces;
  }, [neighbors.north, neighbors.south, neighbors.east, neighbors.west]);
  return <group name="dirt-road-craft"><CraftBatch pieces={stones} geometry={gravel} /><CraftBatch pieces={grass} geometry={grassBlade} /><CraftBatch pieces={treads} /></group>;
}
