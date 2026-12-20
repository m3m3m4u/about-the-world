'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { FarmGridCell } from '../core/types';
import { isRockCell, terrainAtWorld } from '../core/farmWater';
import { landscapeNoise } from '../core/farmLandscape';
import { useFarmLandscapeBounds } from './useFarmLandscapeBounds';

const rockGeometry = Array.from({ length: 4 }, (_, variant) => {
  const geometry = new THREE.DodecahedronGeometry(1, 1);
  const vertices = geometry.attributes.position;
  const colors: number[] = [];
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const weathering = landscapeNoise(x * 31 + variant, z * 19 + y, 42);
    const radius = 0.9 + weathering * 0.16;
    vertices.setXYZ(i, x * radius, y * (0.85 + weathering * 0.15), z * radius);
    const color = new THREE.Color(variant % 2 ? '#91978c' : '#9a988b');
    color.multiplyScalar(0.84 + weathering * 0.28 + Math.max(0, y) * 0.12);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
});
const groundGeometry = new THREE.CircleGeometry(0.47, 12);
const mossGeometry = new THREE.SphereGeometry(1, 8, 5);
const grassGeometry = new THREE.ConeGeometry(0.02, 0.1, 3);
const materials = {
  main: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 }),
  ground: new THREE.MeshStandardMaterial({ color: '#7d8169', roughness: 1 }),
  light: new THREE.MeshStandardMaterial({ color: '#a6a293', roughness: 1 }),
  dark: new THREE.MeshStandardMaterial({ color: '#797e73', roughness: 1 }),
  moss: new THREE.MeshStandardMaterial({ color: '#647b48', roughness: 1 }),
  grass: new THREE.MeshStandardMaterial({ color: '#6e854e', roughness: 1 }),
};

/** Permanent terrain boulders share geometry and stay within their blocked building tile. */
export default function FarmRockTerrain3D({ grid, gridSize, onRockClick, onRockPointerDown, onRockHover }: {
  grid: FarmGridCell[][];
  gridSize: number;
  onRockClick?: (x: number, z: number, event: ThreeEvent<MouseEvent>) => void;
  onRockPointerDown?: (event: ThreeEvent<PointerEvent>) => void;
  onRockHover?: (x: number, z: number) => void;
}) {
  const bounds = useFarmLandscapeBounds();
  const rocks = useMemo(() => {
    const result: Array<{ x: number; z: number; seed: number }> = [];
    for (let z = bounds.minZ + gridSize / 2; z < bounds.maxZ + gridSize / 2; z++) for (let x = bounds.minX + gridSize / 2; x < bounds.maxX + gridSize / 2; x++) {
      const wx = x - gridSize / 2, wz = z - gridSize / 2;
      if (isRockCell(grid[z]?.[x] ?? { terrain: terrainAtWorld(wx, wz) } as FarmGridCell)) {
        result.push({ x: wx + 0.5, z: wz + 0.5, seed: landscapeNoise(wx, wz, 24) });
      }
    }
    return result;
  }, [grid, gridSize, bounds]);
  return <group name="unbuildable-natural-rocks" dispose={null}>
    {rocks.map(rock => <group key={`${rock.x},${rock.z}`} position={[rock.x, 0, rock.z]} rotation={[0, rock.seed * Math.PI * 2, 0]}
      onPointerDown={onRockPointerDown}
      onPointerMove={event => { event.stopPropagation(); onRockHover?.(Math.floor(rock.x + gridSize / 2), Math.floor(rock.z + gridSize / 2)); }}
      onClick={event => { event.stopPropagation(); onRockClick?.(Math.floor(rock.x + gridSize / 2), Math.floor(rock.z + gridSize / 2), event); }}>
      <mesh receiveShadow position={[0, 0.009, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={groundGeometry} material={materials.ground} />
      <mesh geometry={rockGeometry[Math.floor(rock.seed * 4)]} castShadow receiveShadow
        position={[-0.04, 0.32 + rock.seed * 0.13, -0.025]} scale={[0.36, 0.52 + rock.seed * 0.2, 0.35]} material={materials.main} />
      <mesh geometry={rockGeometry[2]} castShadow receiveShadow position={[0.23, 0.12, 0.12]} scale={[0.15, 0.23, 0.2]} rotation={[0.2, rock.seed * 4, 0.3]} material={materials.light} />
      <mesh geometry={rockGeometry[1]} castShadow receiveShadow position={[-0.21, 0.05, 0.25]} scale={[0.11, 0.09, 0.1]} material={materials.dark} />
      <mesh position={[-0.15, 0.12, 0.26]} rotation={[0.25, 0.4, 0]} scale={[0.15, 0.024, 0.085]} geometry={mossGeometry} material={materials.moss} />
      {[-1, 0, 1].map(i => <mesh key={i} position={[-0.29 + i * 0.035, 0.055, -0.25 + Math.abs(i) * 0.03]} rotation={[0, i, i * 0.25]} geometry={grassGeometry} material={materials.grass} />)}
    </group>)}
  </group>;
}
