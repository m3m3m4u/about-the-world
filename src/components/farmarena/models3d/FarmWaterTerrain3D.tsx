'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FarmGridCell } from '../core/types';
import { isWaterCell, terrainAtWorld } from '../core/farmWater';
import { useFarmLandscapeBounds } from './useFarmLandscapeBounds';

type WaterPoint = { x: number; z: number; value: number };
function contourTriangle(triangle: WaterPoint[], threshold: number): WaterPoint[] {
  const result: WaterPoint[] = [];
  for (let i = 0; i < triangle.length; i++) {
    const a = triangle[i], b = triangle[(i + 1) % triangle.length];
    if (a.value >= threshold) result.push(a);
    if ((a.value >= threshold) !== (b.value >= threshold)) {
      const t = (threshold - a.value) / (b.value - a.value);
      result.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, value: threshold });
    }
  }
  return result;
}

export default function FarmWaterTerrain3D({ grid, gridSize }: { grid: FarmGridCell[][]; gridSize: number }) {
  const shimmer = useRef<THREE.MeshBasicMaterial>(null);
  const ripples = useRef<THREE.Group>(null);
  const bounds = useFarmLandscapeBounds();
  const landscape = useMemo(() => {
    const positions: number[] = [], colors: number[] = [], banks: number[] = [];
    const shores: Array<{ x: number; z: number; turn: number }> = [];
    const glints: Array<{ x: number; z: number; turn: number }> = [];
    const outside = new Map<string, FarmGridCell>();
    const at = (x: number, z: number): FarmGridCell => {
      if (grid[z]?.[x]) return grid[z][x];
      const key = `${x},${z}`;
      let cell = outside.get(key);
      if (!cell) { cell = { type: null, rotation: 0, terrain: terrainAtWorld(x - gridSize / 2, z - gridSize / 2) }; outside.set(key, cell); }
      return cell;
    };
    const shallow = new THREE.Color('#4d999e'), deep = new THREE.Color('#347989');
    const field = (x: number, z: number): WaterPoint => {
      const cx = Math.floor(x - 0.5), cz = Math.floor(z - 0.5);
      const tx = x - 0.5 - cx, tz = z - 0.5 - cz;
      const sample = (dx: number, dz: number) => isWaterCell(at(cx + dx, cz + dz)) ? 1 : 0;
      return { x, z, value: sample(0, 0) * (1 - tx) * (1 - tz) + sample(1, 0) * tx * (1 - tz)
        + sample(0, 1) * (1 - tx) * tz + sample(1, 1) * tx * tz };
    };
    const append = (polygon: WaterPoint[], output: number[], height: number, withColors = false) => {
      for (let i = 1; i < polygon.length - 1; i++) for (const point of [polygon[0], polygon[i], polygon[i + 1]]) {
        output.push(point.x - gridSize / 2, height, point.z - gridSize / 2);
        if (withColors) {
          const color = shallow.clone().lerp(deep, THREE.MathUtils.smoothstep(point.value, 0.48, 1));
          colors.push(color.r, color.g, color.b);
        }
      }
    };
    for (let z = bounds.minZ + gridSize / 2; z < bounds.maxZ + gridSize / 2; z++) for (let x = bounds.minX + gridSize / 2; x < bounds.maxX + gridSize / 2; x++) {
      const cell = at(x, z);
      // Four subdivisions soften banks continuously across the building-grid boundaries.
      const nearbyWater = isWaterCell(cell) || isWaterCell(at(x - 1, z)) || isWaterCell(at(x + 1, z))
        || isWaterCell(at(x, z - 1)) || isWaterCell(at(x, z + 1));
      if (nearbyWater) for (let dz = 0; dz < 4; dz++) for (let dx = 0; dx < 4; dx++) {
        const a = field(x + dx / 4, z + dz / 4), b = field(x + (dx + 1) / 4, z + dz / 4);
        const c = field(x + (dx + 1) / 4, z + (dz + 1) / 4), d = field(x + dx / 4, z + (dz + 1) / 4);
        for (const triangle of [[a, b, c], [a, c, d]]) {
          append(contourTriangle(triangle, 0.3), banks, 0.014);
          append(contourTriangle(triangle, 0.48), positions, 0.029, true);
        }
      }
      if (!isWaterCell(cell)) continue;
      const n = isWaterCell(at(x, z - 1)), e = isWaterCell(at(x + 1, z));
      const s = isWaterCell(at(x, z + 1)), w = isWaterCell(at(x - 1, z));
      const wx = x - gridSize / 2 + 0.5, wz = z - gridSize / 2 + 0.5;
      const seed = Math.abs((x - gridSize / 2) * 17 + (z - gridSize / 2) * 31);
      if (seed % 5 === 0) glints.push({ x: wx, z: wz, turn: seed * 0.7 });
      if (seed % 3 === 0 && (!n || !e || !s || !w)) {
        const dx = !w ? -0.47 : !e ? 0.47 : 0.16;
        const dz = !n ? -0.47 : !s ? 0.47 : 0.13;
        shores.push({ x: wx + dx, z: wz + dz, turn: seed });
      }
    }
    const water = new THREE.BufferGeometry();
    water.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    water.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    water.computeVertexNormals();
    const shoreline = new THREE.BufferGeometry();
    shoreline.setAttribute('position', new THREE.Float32BufferAttribute(banks, 3));
    shoreline.computeVertexNormals();
    return { water, shoreline, shores, glints };
  }, [grid, gridSize, bounds]);
  useEffect(() => () => { landscape.water.dispose(); landscape.shoreline.dispose(); }, [landscape]);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (shimmer.current) shimmer.current.opacity = 0.18 + Math.sin(t * 1.2) * 0.07;
    if (ripples.current) ripples.current.position.z = Math.sin(t * 0.8) * 0.045;
  });
  return <group name="farm-streams-and-lakes">
    <mesh geometry={landscape.shoreline} receiveShadow><meshStandardMaterial color="#a09a73" roughness={1} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={landscape.water} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.5} metalness={0.04} side={THREE.DoubleSide} />
    </mesh>
    <group ref={ripples}>
      {landscape.glints.map((p, i) => <mesh key={i} position={[p.x, 0.033, p.z]} rotation={[-Math.PI / 2, 0, p.turn]}>
        <planeGeometry args={[0.22, 0.014]} />
        <meshBasicMaterial ref={i === 0 ? shimmer : undefined} color="#d2eee5" transparent opacity={0.2} depthWrite={false} />
      </mesh>)}
    </group>
    {landscape.shores.map((p, i) => <group key={i} position={[p.x, 0.02, p.z]} rotation={[0, p.turn, 0]}>
      {[0, 1, 2].map(j => <group key={j} position={[(j - 1) * 0.03, 0, j % 2 * 0.025]} rotation={[0, j, 0.08 * (j - 1)]}>
        <mesh position={[0, 0.1 + j * 0.02, 0]}><cylinderGeometry args={[0.006, 0.009, 0.2 + j * 0.04, 4]} /><meshStandardMaterial color="#70834b" roughness={1} /></mesh>
        <mesh position={[0, 0.21 + j * 0.04, 0]}><cylinderGeometry args={[0.013, 0.013, 0.055, 5]} /><meshStandardMaterial color="#72533b" roughness={1} /></mesh>
      </group>)}
      {i % 3 === 0 && <mesh position={[0.04, 0.025, -0.04]} scale={[1.4, 0.6, 1]}><dodecahedronGeometry args={[0.075, 0]} /><meshStandardMaterial color="#929586" roughness={1} /></mesh>}
    </group>)}
  </group>;
}
