'use client';

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CraftBatch, CraftPiece } from './FarmCraftDetails3D';

const rock = new THREE.DodecahedronGeometry(1, 0);
const shore = new THREE.LatheGeometry([[0.68, 0.02], [0.94, 0.02], [0.9, 0.06], [0.73, 0.09], [0.68, 0.035], [0.68, 0.02]].map(([r, y]) => new THREE.Vector2(r, y)), 48);
const shorePositions = shore.getAttribute('position');
for (let i = 0; i < shorePositions.count; i++) {
  const x = shorePositions.getX(i), z = shorePositions.getZ(i), a = Math.atan2(z, x), factor = 1 + Math.sin(a * 3) * 0.025 + Math.cos(a * 5) * 0.018;
  shorePositions.setXYZ(i, x * factor, shorePositions.getY(i), z * factor);
}
shore.computeVertexNormals();
const shoreFinish = new THREE.MeshStandardMaterial({ color: '#7c8561', roughness: 1 });
const padShape = new THREE.Shape();
padShape.moveTo(0, 0); padShape.absarc(0, 0, 1, 0.16, Math.PI * 2 - 0.16, false); padShape.closePath();
const lilyPad = new THREE.ShapeGeometry(padShape, 20); lilyPad.rotateX(-Math.PI / 2);
const reedLeaf = new THREE.ConeGeometry(1, 1, 5);

function PondDuck({ female, isPreview }: { female: boolean; isPreview: boolean }) {
  const body = useRef<THREE.Group>(null);
  const centerX = female ? -0.29 : 0.32, radius = female ? 0.12 : 0.13, phase = female ? 2.1 : 0.4;
  const speed = female ? 0.21 : 0.18;
  const pose = (t: number) => ({ x: centerX + Math.sin(t) * radius + Math.sin(t * 2) * 0.012, z: Math.cos(t) * 0.23, heading: Math.atan2(Math.cos(t) * radius + Math.cos(t * 2) * 0.024, -Math.sin(t) * 0.23) });
  const initial = pose(phase);
  useFrame(({ clock }) => {
    if (isPreview || !body.current) return;
    const p = pose(clock.getElapsedTime() * speed + phase);
    body.current.position.set(p.x, 0.063, p.z); body.current.rotation.y = p.heading;
  });
  const feathers = useMemo<CraftPiece[]>(() => [
    { position: [0, 0.039, 0], scale: [0.056, 0.041, 0.092], color: female ? '#907656' : '#9a9b85' },
    { position: [0, 0.065, 0.058], scale: [0.039, 0.038, 0.044], color: female ? '#816b4e' : '#76604a' },
    { position: [0, 0.126, 0.09], scale: [0.033, 0.035, 0.034], color: female ? '#8a7354' : '#496a50' },
    { position: [0, 0.1, 0.081], scale: [0.027, 0.018, 0.027], color: female ? '#978261' : '#d4d2b9' },
    { position: [-0.043, 0.045, -0.012], scale: [0.02, 0.028, 0.065], color: female ? '#7e674b' : '#7e8876' },
    { position: [0.043, 0.045, -0.012], scale: [0.02, 0.028, 0.065], color: female ? '#7e674b' : '#7e8876' },
    { position: [0, 0.054, -0.096], scale: [0.025, 0.015, 0.043], rotation: [0.25, 0, 0], color: female ? '#746348' : '#596353' },
    { position: [-0.026, 0.136, 0.107], scale: [0.004, 0.004, 0.004], color: '#343e2e' },
    { position: [0.026, 0.136, 0.107], scale: [0.004, 0.004, 0.004], color: '#343e2e' },
  ], [female]);
  const bill = useMemo<CraftPiece[]>(() => [{ position: [0, 0.111, 0.14], scale: [0.043, 0.014, 0.057], color: '#b59b5a' }], []);
  return <group ref={body} name={female ? 'pond-duck-female' : 'pond-duck-male'} position={[initial.x, 0.063, initial.z]} rotation={[0, initial.heading, 0]}><CraftBatch pieces={feathers} shape="round" /><CraftBatch pieces={bill} /></group>;
}

export default function DuckPondCraft({ isPreview = false, foliage }: { isPreview?: boolean; foliage: string }) {
  const stones = useMemo<CraftPiece[]>(() => Array.from({ length: 18 }, (_, i) => {
    const a = i * Math.PI / 9, r = 0.8 + Math.sin(i * 3.2) * 0.035;
    return { position: [Math.cos(a) * r, 0.085, Math.sin(a) * r], rotation: [0.1, a, i * 0.12], scale: [0.09 + i % 3 * 0.015, 0.065 + i % 2 * 0.012, 0.09], color: i % 3 ? '#929b8c' : '#a6ac99' };
  }), []);
  const { stems, tips, leaves } = useMemo(() => {
    const stems: CraftPiece[] = [], tips: CraftPiece[] = [], leaves: CraftPiece[] = [];
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const x = side * (0.49 + i * 0.026), z = -0.43 + (i % 3) * 0.027, height = 0.23 + i % 3 * 0.045;
      stems.push({ position: [x, 0.07 + height / 2, z], scale: [0.005, height, 0.005], color: '#758057' });
      tips.push({ position: [x, 0.08 + height, z], scale: [0.014, 0.065, 0.014], color: '#7f694b' });
      leaves.push({ position: [x + side * 0.018, 0.16, z + 0.015], rotation: [0.2, 0, -side * 0.3], scale: [0.012, 0.21, 0.017], color: foliage });
    }
    return { stems, tips, leaves };
  }, [foliage]);
  const pads = useMemo<CraftPiece[]>(() => [[0, 0.4, 0.105], [-0.35, -0.43, 0.095], [0.05, -0.28, 0.08]].map<CraftPiece>(([x, z, radius], i) => ({ position: [x, 0.065, z], rotation: [0, i * 1.6, 0], scale: [radius, radius, radius], color: '#64835b' })), []);
  const petals = useMemo<CraftPiece[]>(() => Array.from({ length: 7 }, (_, i) => ({ position: [Math.cos(i * Math.PI * 2 / 7) * 0.022, 0.085, 0.4 + Math.sin(i * Math.PI * 2 / 7) * 0.022], rotation: [0, -i * Math.PI * 2 / 7, 0], scale: [0.025, 0.008, 0.013], color: '#d6c7bd' })), []);
  return <group name="duck-pond-craft"><mesh geometry={shore} material={shoreFinish} receiveShadow dispose={null} /><CraftBatch pieces={stones} geometry={rock} /><CraftBatch pieces={stems} shape="cylinder" /><CraftBatch pieces={tips} shape="cylinder" /><CraftBatch pieces={leaves} geometry={reedLeaf} /><CraftBatch pieces={pads} geometry={lilyPad} /><CraftBatch pieces={petals} shape="round" />
    <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.72, 48]} /><meshStandardMaterial color="#60858a" roughness={0.55} /></mesh>
    <mesh position={[0, 0.095, 0.4]}><sphereGeometry args={[0.012, 8, 6]} /><meshStandardMaterial color="#bfad74" roughness={0.8} /></mesh>
    <PondDuck female={false} isPreview={isPreview} /><PondDuck female isPreview={isPreview} />
  </group>;
}
