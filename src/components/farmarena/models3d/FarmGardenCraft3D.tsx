'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CraftBatch, CraftPiece, FarmWindow } from './FarmCraftDetails3D';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';

type Vec3 = [number, number, number];
const wood = '#997452', darkWood = '#654b34', iron = '#476259';
const carrotShape = new THREE.CylinderGeometry(1, 0.2, 1, 7);
function beam(a: Vec3, b: Vec3, width: number, color = wood): CraftPiece {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
  const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize()));
  return { position: start.add(end).multiplyScalar(0.5).toArray() as Vec3, scale: [width, delta.length(), width], rotation: [rotation.x, rotation.y, rotation.z], color };
}

export function MarketCraft() {
  const pieces = useMemo<CraftPiece[]>(() => {
    const parts: CraftPiece[] = [];
    for (let i = 0; i < 18; i++) parts.push({ position: [-0.7 + i * 0.082, 0.52, -0.748], scale: [0.009, 0.79, 0.012], color: wood });
    for (const side of [-1, 1]) {
      parts.push({ position: [side * 0.72, 0.32, 0.617], scale: [0.035, 0.42, 0.025], color: darkWood });
      parts.push({ position: [side * 0.25, 0.32, 0.617], scale: [0.025, 0.42, 0.025], color: darkWood });
      for (const z of [-0.35, -0.21]) parts.push({ position: [side * 0.07, 1.405, z], scale: [0.022, 0.2, 0.022], color: darkWood });
      parts.push({ position: [-0.25 + side * 0.16, 0.46, -0.775], scale: [0.025, 0.58, 0.025], color: wood });
    }
    parts.push({ position: [0, 0.55, 0.45], scale: [1.48, 0.035, 0.35], color: wood });
    parts.push({ position: [0, 0.72, 0.188], scale: [1.29, 0.32, 0.022], color: '#42382a' });
    parts.push({ position: [0, 0.87, 0.209], scale: [1.4, 0.048, 0.065], color: darkWood });
    for (const side of [-1, 1]) {
      const x = side * 0.675;
      parts.push({ position: [x, 0.712, 0.22], scale: [0.06, 0.32, 0.075], color: wood });
      parts.push(beam([x, 0.68, 0.22], [x, 0.893, 0.64], 0.023, darkWood));
    }
    for (const x of [-0.48, -0.16, 0.16, 0.48]) {
      parts.push({ position: [x, 0.575, 0.51], scale: [0.27, 0.025, 0.23], color: darkWood });
      for (const side of [-1, 1]) {
        for (const y of [0.61, 0.657]) parts.push({ position: [x, y, 0.51 + side * 0.115], scale: [0.28, 0.025, 0.015], color: wood });
        parts.push({ position: [x + side * 0.132, 0.625, 0.51], scale: [0.015, 0.1, 0.23], color: wood });
      }
    }
    return parts;
  }, []);
  const fruit = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [];
    for (const [x, tones] of [
      [-0.48, ['#aa4832', '#c3603e']],
      [0.16, ['#617c39', '#81944b']],
      [0.48, ['#d1a342', '#dfb854']],
    ] as const) {
      for (let i = 0; i < 6; i++) pieces.push({
        position: [x + (i % 3 - 1) * 0.07, 0.675 + i % 2 * 0.012, 0.276 + Math.floor(i / 3) * 0.082],
        scale: [0.038, 0.037, 0.038],
        color: tones[i % 2],
      });
    }
    return pieces;
  }, []);
  const carrots = useMemo<CraftPiece[]>(() => [-0.23, -0.16, -0.09].map((x, i) => ({ position: [x, 0.672, 0.32], rotation: [-Math.PI / 2, 0, 0.12 * (i - 1)], scale: [0.025, 0.155, 0.025], color: '#d9833f' })), []);
  const greens = useMemo<CraftPiece[]>(() => [-0.23, -0.16, -0.09].map(x => ({ position: [x, 0.676, 0.233], scale: [0.025, 0.016, 0.033], color: '#718555' })), []);
  const chalk = useMemo<CraftPiece[]>(() => [0.07, 0, -0.07].flatMap((y, i) => [
    { position: [-0.025, y + 0.02, 0.028], scale: [0.085 - i * 0.012, 0.005, 0.003], rotation: [0, 0, 0.02], color: '#dbd9c6' },
    { position: [0.058, y + 0.02, 0.028], scale: [0.02, 0.005, 0.003], color: '#dbd9c6' },
  ] as CraftPiece[]), []);
  const eggs = useMemo<CraftPiece[]>(() => Array.from({ length: 5 }, (_, i) => ({ position: [0.65 + Math.sin(i * 2.4) * 0.045, 0.275, 0.7 + Math.cos(i * 2.4) * 0.045], scale: [0.018, 0.026, 0.018], color: '#e5d9ba' })), []);
  return <group name="market-craft"><CraftBatch pieces={pieces} /><group position={[0, 0, 0.19]}>
      <CraftBatch pieces={fruit} shape="round" />
      <CraftBatch pieces={carrots} geometry={carrotShape} />
      <CraftBatch pieces={greens} shape="round" />
    </group><CraftBatch pieces={eggs} shape="round" />
    <group position={[-0.7, 0.28, 0.675]} rotation={[0, 0.35, 0]}><CraftBatch pieces={chalk} /></group>
    <FarmWindow position={[0.755, 0.62, -0.28]} rotation={[0, Math.PI / 2, 0]} width={0.25} height={0.24} />
    <mesh position={[0, 1.425, -0.28]}><cylinderGeometry args={[0.022, 0.044, 0.055, 12]} /><meshStandardMaterial color="#a18e66" roughness={0.6} metalness={0.3} /></mesh>
  </group>;
}

const valanceShape = new THREE.Shape();
valanceShape.moveTo(-0.5, 0); valanceShape.lineTo(0.5, 0); valanceShape.lineTo(0.5, -0.6);
valanceShape.quadraticCurveTo(0, -1.1, -0.5, -0.6); valanceShape.closePath();
const valance = new THREE.ExtrudeGeometry(valanceShape, { depth: 0.012, bevelEnabled: false, curveSegments: 8 });
const awningStripes: CraftPiece[] = Array.from({ length: 8 }, (_, i) => ({
  position: [(i - 3.5) * 0.2, 0, 0],
  scale: [0.2, 0.033, 0.56],
  color: i % 2 ? '#f0dfb9' : '#426b53',
}));
const awningValance: CraftPiece[] = awningStripes.map(({ position: [x], color }) => ({
  position: [x, 0.008, 0.274], scale: [0.2, 0.105, 1], color,
}));

export function MarketAwningCraft() {
  return <group name="market-awning-craft">
    <CraftBatch pieces={awningStripes} />
    <CraftBatch pieces={awningValance} geometry={valance} />
  </group>;
}
const domeRing = new THREE.LatheGeometry([[0.735, 1.41], [0.82, 1.41], [0.82, 1.49], [0.735, 1.49], [0.735, 1.41]].map(([r, y]) => new THREE.Vector2(r, y)), 32);
const domeRingFinish = new THREE.MeshStandardMaterial({ color: iron, roughness: 0.55, metalness: 0.35 });
export function PavilionDomeRing() {
  return <mesh geometry={domeRing} material={domeRingFinish} castShadow dispose={null} />;
}

export function PavilionCraft() {
  const parts = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, x = Math.cos(a) * 0.72, z = Math.sin(a) * 0.72;
      for (const y of [0.2, 1.38]) pieces.push({ position: [x, y, z], scale: [0.09, 0.045, 0.09], color: iron });
      const b = (i + 1) * Math.PI / 3;
      const nextX = Math.cos(b) * 0.72, nextZ = Math.sin(b) * 0.72;
      pieces.push(beam([x, 1.39, z], [nextX, 1.39, nextZ], 0.035, iron));
      // The front bay stays open; the other five share this painted-iron railing batch.
      if (i !== 1) {
        for (const y of [0.235, 0.5]) pieces.push(beam([x, y, z], [nextX, y, nextZ], 0.027, iron));
        for (let slat = 1; slat < 6; slat++) {
          const t = slat / 6;
          pieces.push({ position: [x + (nextX - x) * t, 0.365, z + (nextZ - z) * t], scale: [0.015, 0.267, 0.015], color: iron });
        }
        pieces.push({ position: [(x + nextX) / 2, 0.38, (z + nextZ) / 2], scale: [0.063, 0.063, 0.035], rotation: [0, Math.PI / 2 - (a + Math.PI / 6), Math.PI / 4], color: '#b39b67' });
      }
      if (i >= 3) {
        const centerX = (Math.cos(a) + Math.cos(b)) * 0.3, centerZ = (Math.sin(a) + Math.sin(b)) * 0.3;
        const along = new THREE.Vector3(Math.cos(b) - Math.cos(a), 0, Math.sin(b) - Math.sin(a)).normalize();
        for (const offset of [-0.24, 0.24]) {
          const bx = centerX + along.x * offset, bz = centerZ + along.z * offset;
          pieces.push({ position: [bx, 0.43, bz], scale: [0.026, 0.56, 0.026], color: iron });
        }
        for (const y of [0.445, 0.61, 0.69]) pieces.push(beam([centerX - along.x * 0.29, y, centerZ - along.z * 0.29], [centerX + along.x * 0.29, y, centerZ + along.z * 0.29], 0.03, y < 0.5 ? wood : iron));
        const inward = new THREE.Vector3(-centerX, 0, -centerZ).normalize();
        for (const offset of [0.04, 0.08]) pieces.push(beam([centerX - along.x * 0.29 + inward.x * offset, 0.445, centerZ - along.z * 0.29 + inward.z * offset], [centerX + along.x * 0.29 + inward.x * offset, 0.445, centerZ + along.z * 0.29 + inward.z * offset], 0.035));
      }
    }
    pieces.push({ position: [0, 0.07, 0.9], scale: [0.5, 0.08, 0.2], color: '#b8bbae' });
    // A branching citrus trunk replaces the single floating foliage ball.
    pieces.push(beam([0, 0.36, 0], [0.015, 0.73, 0], 0.035, darkWood));
    pieces.push(beam([0.01, 0.58, 0], [-0.16, 0.77, 0.06], 0.018, wood));
    pieces.push(beam([0.01, 0.65, 0], [0.17, 0.86, -0.08], 0.017, wood));
    return pieces;
  }, []);
  const collars = useMemo<CraftPiece[]>(() => Array.from({ length: 6 }, (_, i) => [0.3, 1.23].map<CraftPiece>(y => ({ position: [Math.cos(i * Math.PI / 3) * 0.72, y, Math.sin(i * Math.PI / 3) * 0.72], rotation: [Math.PI / 2, 0, 0], scale: [0.048, 0.048, 0.048], color: '#b39b67' }))).flat(), []);
  const leaves = useMemo<CraftPiece[]>(() => Array.from({ length: 7 }, (_, i) => ({ position: [Math.cos(i * 2.4) * 0.13, 0.79 + i % 3 * 0.065, Math.sin(i * 2.4) * 0.13], scale: [0.14, 0.13, 0.13], color: i % 2 ? '#5f7e4b' : '#6e8854' })), []);
  const fruit = useMemo<CraftPiece[]>(() => Array.from({ length: 8 }, (_, i) => ({ position: [Math.cos(i * 2.4) * 0.215, 0.79 + i % 3 * 0.048, Math.sin(i * 2.4) * 0.215], scale: [0.039, 0.043, 0.039], color: i % 2 ? '#df9c48' : '#cf793a' })), []);
  return <group name="pavilion-craft"><CraftBatch pieces={parts} /><CraftBatch pieces={collars} shape="torus" /><CraftBatch pieces={leaves} shape="round" /><CraftBatch pieces={fruit} shape="round" />
    <mesh position={[0, 0.265, 0]} castShadow><cylinderGeometry args={[0.23, 0.18, 0.23, 16]} /><FarmSurfaceMaterial surface="stone" color="#aa694c" roughness={0.9} /></mesh>
    <mesh position={[0, 0.384, 0]}><cylinderGeometry args={[0.209, 0.209, 0.008, 16]} /><meshStandardMaterial color="#534633" roughness={1} /></mesh>
  </group>;
}

function lathe(profile: number[][]) { return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 32); }
const basin = lathe([[0.8, 0.12], [0.94, 0.12], [0.94, 0.28], [0.92, 0.34], [0.82, 0.34], [0.8, 0.28], [0.8, 0.12]]);
const middleBowl = lathe([[0.12, 0.72], [0.32, 0.73], [0.5, 0.8], [0.52, 0.86], [0.47, 0.88], [0.46, 0.83], [0.28, 0.78], [0.12, 0.77], [0.12, 0.72]]);
const topBowl = lathe([[0.08, 1.07], [0.18, 1.09], [0.28, 1.17], [0.28, 1.23], [0.24, 1.23], [0.23, 1.18], [0.1, 1.13], [0.08, 1.07]]);
const stoneArc = new THREE.Shape(), span = Math.PI / 8;
stoneArc.absarc(0, 0, 0.947, 0.005, span - 0.005, false);
stoneArc.absarc(0, 0, 0.8, span - 0.005, 0.005, true); stoneArc.closePath();
const rimStone = new THREE.ExtrudeGeometry(stoneArc, { depth: 0.028, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 4 });
rimStone.rotateX(-Math.PI / 2);
const waterFinish = new THREE.MeshStandardMaterial({ color: '#4c838e', roughness: 0.39 });
const jetFinish = new THREE.MeshStandardMaterial({ color: '#91c4c6', roughness: 0.25 });
const stoneFinish = new THREE.MeshStandardMaterial({ color: '#c2b9a2', roughness: 0.9 });
const rippleRing = new THREE.TorusGeometry(1, 0.011, 4, 36);
const fountainSurfaces = [[0.265, 0.799], [0.845, 0.46], [1.202, 0.234]].map(([y, radius]) => ({ y, geometry: new THREE.CircleGeometry(radius, 32) }));
const lowerJet = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.58, 0.235), new THREE.Vector3(0, 0.56, 0.36), new THREE.Vector3(0, 0.43, 0.47), new THREE.Vector3(0, 0.267, 0.54)]), 16, 0.008, 5, false);
const upperJet = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.35, 0), new THREE.Vector3(0, 1.51, 0.045), new THREE.Vector3(0, 1.44, 0.12), new THREE.Vector3(0, 1.202, 0.17)]), 20, 0.009, 5, false);

export function GardenFountainCraft() {
  const caps = useMemo<CraftPiece[]>(() => Array.from({ length: 16 }, (_, i) => ({ position: [0, 0.337, 0], rotation: [0, i * span, 0], scale: [1, 1, 1], color: i % 3 ? '#c4c5b5' : '#b2b6a6' })), []);
  const heads = useMemo<CraftPiece[]>(() => Array.from({ length: 4 }, (_, i) => {
    const angle = i * Math.PI / 2;
    return { position: [Math.sin(angle) * 0.189, 0.566, Math.cos(angle) * 0.189], scale: [0.068, 0.075, 0.061], rotation: [0, angle, 0], color: '#9e8059' };
  }), []);
  const ripples = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [];
    for (let i = 0; i < 4; i++) for (const radius of [0.068, 0.111]) {
      const angle = i * Math.PI / 2;
      pieces.push({ position: [Math.sin(angle) * 0.54, 0.267, Math.cos(angle) * 0.54], rotation: [Math.PI / 2, 0, 0], scale: [radius, radius, 0.3], color: radius > 0.1 ? '#6d9eaa' : '#8db7bc' });
    }
    pieces.push({ position: [0, 0.848, 0], rotation: [Math.PI / 2, 0, 0], scale: [0.4, 0.4, 0.3], color: '#77a7ae' });
    return pieces;
  }, []);
  return <group name="garden-fountain-craft">
    <mesh receiveShadow position={[0, 0.06, 0]}><cylinderGeometry args={[0.96, 1.02, 0.12, 16]} /><FarmSurfaceMaterial surface="stone" color="#929b8c" roughness={0.95} /></mesh>
    {[basin, middleBowl, topBowl].map((geometry, i) => <mesh key={i} geometry={geometry} material={stoneFinish} castShadow receiveShadow dispose={null} />)}
    <CraftBatch pieces={caps} geometry={rimStone} /><CraftBatch pieces={heads} shape="round" />
    <CraftBatch pieces={ripples} geometry={rippleRing} />
    <mesh position={[0, 0.51, 0]} castShadow><cylinderGeometry args={[0.14, 0.23, 0.5, 16]} /><FarmSurfaceMaterial surface="stone" color="#b5baaa" roughness={0.9} /></mesh>
    <mesh position={[0, 0.96, 0]} castShadow><cylinderGeometry args={[0.08, 0.12, 0.31, 16]} /><meshStandardMaterial color="#b8bbac" roughness={0.9} /></mesh>
    <mesh position={[0, 1.28, 0]}><cylinderGeometry args={[0.035, 0.06, 0.15, 12]} /><meshStandardMaterial color="#a6af9b" roughness={0.8} /></mesh>
    {fountainSurfaces.map(({ y, geometry }) => <mesh key={y} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={geometry} material={waterFinish} dispose={null} />)}
    {Array.from({ length: 4 }, (_, i) => <group key={i} rotation={[0, i * Math.PI / 2, 0]}><mesh geometry={lowerJet} material={jetFinish} dispose={null} /><mesh geometry={upperJet} material={jetFinish} dispose={null} /></group>)}
  </group>;
}
