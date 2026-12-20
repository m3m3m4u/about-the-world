'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { PathNeighbors } from './PathModels3D';
import type { SeasonTheme } from '../core/farmThemes';

type Point = [number, number];
function noise(seed: number, i: number) {
  const n = Math.sin(seed * 931 + i * 127.1) * 43758.5453;
  return n - Math.floor(n);
}

/** Clip a polygon against a Voronoi bisector, making tightly fitted irregular flagstones. */
function clip(polygon: Point[], a: number, b: number, c: number): Point[] {
  const result: Point[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i], q = polygon[(i + 1) % polygon.length];
    const dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c;
    if (dp <= 0) result.push(p);
    if ((dp <= 0) !== (dq <= 0)) {
      const t = dp / (dp - dq);
      result.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return result;
}

function makeFlagstones(seed: number) {
  const sites: Point[] = Array.from({ length: 12 }, (_, i) => [
    -0.5 + (i % 3 + 0.5) / 3 + (noise(seed, i * 2) - 0.5) * 0.17,
    -0.5 + (Math.floor(i / 3) + 0.5) / 4 + (noise(seed, i * 2 + 1) - 0.5) * 0.12,
  ]);
  return sites.map((site, i) => {
    let polygon: Point[] = [[-0.496, -0.496], [0.496, -0.496], [0.496, 0.496], [-0.496, 0.496]];
    sites.forEach((other, j) => {
      if (i === j) return;
      polygon = clip(polygon, other[0] - site[0], other[1] - site[1],
        (other[0] ** 2 + other[1] ** 2 - site[0] ** 2 - site[1] ** 2) / 2);
    });
    const inset = polygon.map(([x, z]): Point => [site[0] + (x - site[0]) * 0.94, site[1] + (z - site[1]) * 0.94]);
    // Small chipped corners rather than perfectly sharp polygon vertices.
    const outline = inset.flatMap((point, j) => {
      const before = inset[(j + inset.length - 1) % inset.length], after = inset[(j + 1) % inset.length];
      return [
        new THREE.Vector2(point[0] * 0.94 + before[0] * 0.06, -(point[1] * 0.94 + before[1] * 0.06)),
        new THREE.Vector2(point[0] * 0.94 + after[0] * 0.06, -(point[1] * 0.94 + after[1] * 0.06)),
      ];
    });
    return new THREE.ExtrudeGeometry(new THREE.Shape(outline), {
      depth: 0.017 + noise(seed, i + 90) * 0.007,
      bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.004, bevelSegments: 1, steps: 1,
    });
  });
}

// A shared mineral grain texture, without a brick pattern or external image downloads.
const mineralTexture = (() => {
  const data = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) {
    const value = 205 + noise(0.73, i) * 48;
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = value;
    data[i * 4 + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, 64, 64);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
})();
const colors = ['#b4aa96', '#a59f90', '#c2b8a3', '#9d9d92', '#b5b1a4', '#aa9f8b'];

export default function StoneRoad3D({ neighbors, seed, seasonTheme }: {
  neighbors: PathNeighbors; seed: number; seasonTheme: SeasonTheme;
}) {
  const stones = useMemo(() => makeFlagstones(seed), [seed]);
  const edges = [
    { connected: neighbors.north, x: 0, z: -0.482, rotation: 0 },
    { connected: neighbors.south, x: 0, z: 0.482, rotation: 0 },
    { connected: neighbors.east, x: 0.482, z: 0, rotation: Math.PI / 2 },
    { connected: neighbors.west, x: -0.482, z: 0, rotation: Math.PI / 2 },
  ];
  return <group name="natural-flagstone-path">
    <mesh receiveShadow position={[0, 0.009, 0]}>
      <boxGeometry args={[1, 0.018, 1]} />
      <meshStandardMaterial color="#8b806b" roughness={1} />
    </mesh>
    {stones.map((geometry, i) => <mesh key={i} geometry={geometry} rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.023, 0]} receiveShadow castShadow>
      <meshStandardMaterial color={colors[Math.floor(noise(seed, i + 60) * colors.length)]}
        map={mineralTexture} bumpMap={mineralTexture} bumpScale={0.0025} roughness={0.96} />
    </mesh>)}
    {edges.filter(edge => !edge.connected).map((edge, i) => <group key={i}
      position={[edge.x, 0.021, edge.z]} rotation={[0, edge.rotation, 0]}>
      {/* Broken, low edging and sparse moss blend into the grass without a heavy curb. */}
      {Array.from({ length: 5 }, (_, j) => <group key={j} position={[-0.4 + j * 0.2, 0, 0]}>
        <mesh receiveShadow rotation={[0, (noise(seed, j + i * 9) - 0.5) * 0.12, 0]}>
          <boxGeometry args={[0.17 + noise(seed, j) * 0.02, 0.027, 0.032]} />
          <meshStandardMaterial color="#a29c8b" roughness={0.97} />
        </mesh>
        {j % 2 === 0 && <mesh position={[0.06, -0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.014, 5]} />
          <meshStandardMaterial color={seasonTheme.season === 'winter' ? '#8d8a72' : '#737c4c'} roughness={1} />
        </mesh>}
      </group>)}
    </group>)}
  </group>;
}
