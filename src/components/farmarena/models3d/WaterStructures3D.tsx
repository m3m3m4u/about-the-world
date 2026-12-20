'use client';

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';
import { CraftBatch, CraftPiece } from './FarmCraftDetails3D';
import { BridgeEnd, getBridgeDeckHeight } from '../core/farmWater';
import { FishFarmCraftDetails, PondFishAnatomy, PondFishTail } from './WaterCraftDetails3D';

export function FarmBridge3D({ isPreview = false, start = 'bank', end = 'bank' }: { isPreview?: boolean; start?: BridgeEnd; end?: BridgeEnd }) {
  const pieces = useMemo(() => {
    const result: CraftPiece[] = [];
    const height = (z: number) => getBridgeDeckHeight(z, start, end);
    const beam = (a: [number, number, number], b: [number, number, number], width: number, color: string) => {
      const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), delta = to.clone().sub(from);
      const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize()));
      result.push({ position: from.add(to).multiplyScalar(0.5).toArray() as [number, number, number],
        scale: [width, delta.length(), width], rotation: [rotation.x, rotation.y, rotation.z], color });
    };
    // Full-width planks join exactly at cell edges; only shore ends slope down.
    for (let i = 0; i < 12; i++) {
      const z0 = -0.5 + i / 12 + 0.001, z1 = -0.5 + (i + 1) / 12 - 0.001;
      const y0 = height(z0), y1 = height(z1), angle = -Math.atan2(y1 - y0, z1 - z0);
      result.push({ position: [0, (y0 + y1) / 2 - 0.0175, (z0 + z1) / 2],
        scale: [0.84, 0.035, Math.hypot(z1 - z0, y1 - y0)], rotation: [angle, 0, 0], color: i % 3 ? '#947850' : '#aa8d63' });
      for (const x of [-0.3, 0.3]) result.push({ position: [x, height((z0 + z1) / 2) + 0.002, (z0 + z1) / 2], scale: [0.012, 0.004, 0.012], color: '#5a5241' });
    }
    for (const side of [-1, 1]) {
      // One shared post per seam, rather than two overlapping posts.
      for (const z of [-0.5, 0, 0.5]) {
        if (z === -0.5 && start === 'bridge') continue;
        result.push({ position: [side * 0.38, height(z) + 0.15, z], scale: [0.055, 0.36, 0.055], color: '#806344' });
        result.push({ position: [side * 0.38, height(z) + 0.34, z], scale: [0.078, 0.028, 0.078], color: '#af9167' });
      }
      for (const [z0, z1] of [[-0.5, -0.18], [-0.18, 0.18], [0.18, 0.5]]) {
        beam([side * 0.29, height(z0) - 0.07, z0], [side * 0.29, height(z1) - 0.07, z1], 0.055, '#6b5337');
        for (const offset of [0.19, 0.32]) beam([side * 0.38, height(z0) + offset, z0], [side * 0.38, height(z1) + offset, z1], 0.035, '#9a7b52');
      }
    }
    return result;
  }, [start, end]);
  return <group name="timber-water-bridge" userData={{ start, end }}>
    <CraftBatch pieces={pieces} />
    {isPreview && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}><planeGeometry args={[1, 1]} /><meshStandardMaterial color="#60858a" roughness={0.55} /></mesh>}
  </group>;
}

function PondFish({ phase, isPreview }: { phase: number; isPreview: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (isPreview) return;
    const t = clock.getElapsedTime() * 0.45 + phase;
    if (ref.current) { ref.current.position.set(Math.sin(t) * 0.22, 0.039, Math.cos(t) * 0.18); ref.current.rotation.y = Math.atan2(Math.cos(t) * 0.22, -Math.sin(t) * 0.18); }
    if (tail.current) tail.current.rotation.y = Math.sin(t * 14) * 0.35;
  });
  return <group ref={ref} position={[Math.sin(phase) * 0.22, 0.039, Math.cos(phase) * 0.18]} rotation={[0, Math.atan2(Math.cos(phase) * 0.22, -Math.sin(phase) * 0.18), 0]}>
    <PondFishAnatomy />
    <mesh scale={[0.027, 0.012, 0.069]}><sphereGeometry args={[1, 9, 6]} /><meshStandardMaterial color={phase > 2 ? '#769d93' : '#b4b0a0'} roughness={0.4} /></mesh>
    <group ref={tail} position={[0, 0, -0.067]}><PondFishTail /></group>
  </group>;
}

export function FishFarm3D({ isPreview = false }: { isPreview?: boolean }) {
  const float = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (!isPreview && float.current) float.current.position.y = Math.sin(clock.getElapsedTime() * 1.3) * 0.005; });
  return <group name="floating-fish-farm">
    {isPreview && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.028, 0]}><planeGeometry args={[1, 1]} /><meshStandardMaterial color="#60858a" roughness={0.55} /></mesh>}
    <PondFish phase={0} isPreview={isPreview} /><PondFish phase={2.4} isPreview={isPreview} /><PondFish phase={4.1} isPreview={isPreview} />
    <group ref={float}>
      <FishFarmCraftDetails />
      {[-1, 1].map(side => <group key={side}>
        <mesh castShadow receiveShadow position={[side * 0.38, 0.11, 0]}><boxGeometry args={[0.105, 0.075, 0.86]} /><FarmSurfaceMaterial surface="wood" color="#9d8059" roughness={0.95} /></mesh>
        <mesh castShadow receiveShadow position={[0, 0.11, side * 0.38]}><boxGeometry args={[0.66, 0.075, 0.105]} /><FarmSurfaceMaterial surface="wood" color="#8c704d" roughness={0.95} /></mesh>
        {[-1, 1].map(end => <group key={end} position={[side * 0.35, 0, end * 0.35]}>
          <mesh castShadow position={[0, 0.16, 0]}><cylinderGeometry args={[0.025, 0.028, 0.29, 8]} /><FarmSurfaceMaterial surface="wood" color="#6f563a" roughness={0.9} /></mesh>
          <mesh position={[0, 0.31, 0]}><sphereGeometry args={[0.034, 8, 6]} /><meshStandardMaterial color="#b4a178" roughness={0.85} /></mesh>
        </group>)}
      </group>)}
    </group>
  </group>;
}
