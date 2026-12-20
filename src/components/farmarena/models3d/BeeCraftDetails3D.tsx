'use client';

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CraftBatch, CraftPiece } from './FarmCraftDetails3D';

export function HiveJoinery({ smoker = false }: { smoker?: boolean }) {
  const pieces = useMemo<CraftPiece[]>(() => {
    const details: CraftPiece[] = [];
    for (const y of [0.17, 0.27]) details.push({ position: [0, y, 0], scale: [0.265, 0.01, 0.265], color: '#9e8b5e' });
    details.push({ position: [0, 0.111, 0.135], scale: [0.13, 0.016, 0.008], color: '#4d5338' });
    for (const side of [-1, 1]) {
      for (const y of [0.22, 0.32]) {
        details.push({ position: [0, y, side * 0.132], scale: [0.085, 0.014, 0.007], color: '#8c794f' });
        details.push({ position: [0, y + 0.011, side * 0.138], scale: [0.095, 0.009, 0.013], color: '#d0bd89' });
      }
      details.push({ position: [side * 0.095, 0.375, 0.139], scale: [0.014, 0.065, 0.012], color: '#727e67' });
      for (let i = 0; i < 3; i++) details.push({ position: [side * 0.132, 0.365, -0.05 + i * 0.05], scale: [0.008, 0.006, 0.023], color: '#697357' });
    }
    if (smoker) details.push({ position: [0.008, 0.462, -0.045], scale: [0.012, 0.05, 0.04], color: '#7d674c' });
    return details;
  }, [smoker]);
  return <group name="hive-joinery"><CraftBatch pieces={pieces} />
    {smoker && <group position={[0.045, 0.465, -0.045]}>
      <mesh castShadow><cylinderGeometry args={[0.025, 0.025, 0.07, 12]} /><meshStandardMaterial color="#929c85" roughness={0.7} metalness={0.3} /></mesh>
      <mesh position={[0, 0.048, 0]}><coneGeometry args={[0.024, 0.035, 12]} /><meshStandardMaterial color="#7e8974" roughness={0.7} /></mesh>
    </group>}
  </group>;
}

function FlyingBee({ index, isPreview }: { index: number; isPreview: boolean }) {
  const body = useRef<THREE.Group>(null), left = useRef<THREE.Group>(null), right = useRef<THREE.Group>(null);
  const phase = index * 1.3, rx = 0.13 + index * 0.024, rz = 0.08 + index * 0.01;
  const pose = (t: number) => ({ x: Math.sin(t) * rx, y: 0.28 + index * 0.035 + Math.sin(t * 2 + index) * 0.025, z: 0.22 + Math.cos(t) * rz, heading: Math.atan2(Math.cos(t) * rx, -Math.sin(t) * rz) });
  const initial = pose(phase);
  useFrame(({ clock }) => {
    if (isPreview) return;
    const time = clock.getElapsedTime(), t = time * (0.6 + index * 0.07) + phase, p = pose(t);
    if (body.current) { body.current.position.set(p.x, p.y, p.z); body.current.rotation.y = p.heading; }
    const flap = Math.sin(time * 35 + phase) * 0.4;
    if (left.current) left.current.rotation.z = flap;
    if (right.current) right.current.rotation.z = flap;
  });
  const parts = useMemo<CraftPiece[]>(() => [
    { position: [0, 0, 0], scale: [0.012, 0.01, 0.02], color: '#beaa69' },
    { position: [0, 0.002, 0.018], scale: [0.008, 0.008, 0.008], color: '#666c49' },
  ], []);
  const stripes = useMemo<CraftPiece[]>(() => [-0.007, 0.004].map<CraftPiece>(z => ({ position: [0, 0, z], scale: [0.011, 0.009, 0.011], color: '#686c47' })), []);
  const wings = useMemo<CraftPiece[]>(() => [{ position: [0.012, 0, 0], scale: [0.018, 0.003, 0.008], color: '#d7ddc6' }], []);
  return <group ref={body} position={[initial.x, initial.y, initial.z]} rotation={[0, initial.heading, 0]}>
    <CraftBatch pieces={parts} shape="round" /><CraftBatch pieces={stripes} shape="torus" />
    <group ref={left} position={[-0.009, 0.012, 0]} rotation={[0, Math.PI, 0]}><CraftBatch pieces={wings} shape="round" /></group>
    <group ref={right} position={[0.009, 0.012, 0]}><CraftBatch pieces={wings} shape="round" /></group>
  </group>;
}
export function HiveBees({ isPreview }: { isPreview: boolean }) {
  return <group name="hive-foraging-bees">{Array.from({ length: 5 }, (_, i) => <FlyingBee key={i} index={i} isPreview={isPreview} />)}</group>;
}
