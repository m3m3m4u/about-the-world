'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CraftBatch, CraftPiece, FarmWindow, WoodGable } from './FarmCraftDetails3D';

type Vec3 = [number, number, number];
const steel = '#69746e', timber = '#916d4b', darkTimber = '#65452f';
function beam(a: Vec3, b: Vec3, width: number, color = steel): CraftPiece {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), direction = end.clone().sub(start);
  const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize()));
  return { position: start.add(end).multiplyScalar(0.5).toArray() as Vec3, scale: [width, direction.length(), width], rotation: [rotation.x, rotation.y, rotation.z], color };
}
const siloRib = new THREE.TorusGeometry(0.342, 0.0035, 4, 32);
const domeSeam = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => {
  const angle = i / 12 * Math.PI / 2;
  return new THREE.Vector3(Math.sin(angle) * 0.344, Math.cos(angle) * 0.344, 0);
})), 12, 0.003, 4, false);
const ladderHoop = new THREE.TorusGeometry(0.112, 0.006, 4, 16, Math.PI * 1.45);
const siloFillPipe = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
  [0.24, 0.14, -0.355], [0.24, 0.8, -0.355], [0.24, 1.39, -0.355],
  [0.19, 1.51, -0.31], [0.12, 1.53, -0.233],
].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 18, 0.027, 8, false);

export function SiloCraft() {
  const ribs = useMemo<CraftPiece[]>(() => Array.from({ length: 28 }, (_, i) => ({ position: [0, 0.105 + i * 0.043, 0], rotation: [Math.PI / 2, 0, 0], scale: [1, 1, 1], color: '#9aa39d' })), []);
  const seams = useMemo<CraftPiece[]>(() => Array.from({ length: 8 }, (_, i) => ({ position: [0, 1.32, 0], rotation: [0, i * Math.PI / 4, 0], scale: [1, 1, 1], color: '#87a39c' })), []);
  const fittings = useMemo<CraftPiece[]>(() => {
    const parts: CraftPiece[] = [];
    for (const side of [-1, 1]) {
      parts.push({ position: [side * 0.07, 1.375, 0.36], scale: [0.018, 0.19, 0.018], color: steel });
      for (const y of [0.18, 0.67, 1.15]) parts.push({ position: [side * 0.07, y, 0.34], scale: [0.022, 0.025, 0.07], color: steel });
    }
    parts.push({ position: [0, 1.4, 0.36], scale: [0.14, 0.017, 0.018], color: steel });
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      parts.push({ position: [Math.sin(a) * 0.39, 0.09, Math.cos(a) * 0.39], scale: [0.035, 0.016, 0.035], color: steel });
    }
    for (const y of [0.34, 0.75, 1.14]) {
      parts.push({ position: [0.24, y, -0.319], scale: [0.083, 0.029, 0.111], color: steel });
    }
    // Hinged side inspection hatch with a latch, beside the existing service panel.
    parts.push({ position: [0.369, 0.39, 0.065], scale: [0.025, 0.06, 0.018], color: steel });
    parts.push({ position: [0.365, 0.39, -0.065], scale: [0.018, 0.07, 0.018], color: steel });
    return parts;
  }, []);
  const hoops = useMemo<CraftPiece[]>(() => [0.95, 1.21].map(y => ({ position: [0, y, 0.39], rotation: [Math.PI / 2, 0, Math.PI * 0.775], scale: [1, 1, 1], color: steel })), []);
  return <group name="silo-craft">
    <CraftBatch pieces={ribs} geometry={siloRib} />
    <CraftBatch pieces={seams} geometry={domeSeam} />
    <CraftBatch pieces={fittings} />
    <CraftBatch pieces={hoops} geometry={ladderHoop} />
    <mesh geometry={siloFillPipe} dispose={null}>
      <meshStandardMaterial color="#72928d" metalness={0.38} roughness={0.53} />
    </mesh>
  </group>;
}

const towerRail = new THREE.TorusGeometry(0.44, 0.009, 5, 32, Math.PI * 2 - 0.4);
const roofSeam = new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(0, 0.16, 0), new THREE.Vector3(0, -0.16, 0.44)), 1, 0.004, 4, false);
const towerOutlet = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
  [0, 0.202, 0], [0.075, 0.202, 0.162], [0.17, 0.202, 0.267], [0.17, 0.16, 0.325],
].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 14, 0.018, 8, false);

export function WaterTowerCraft() {
  const timberwork = useMemo<CraftPiece[]>(() => {
    const parts: CraftPiece[] = [];
    for (const side of [-1, 1]) {
      for (const y of [0.35, 0.75]) {
        parts.push({ position: [0, y, side * 0.24], scale: [0.53, 0.035, 0.035], color: darkTimber });
        parts.push({ position: [side * 0.24, y, 0], scale: [0.035, 0.035, 0.48], color: darkTimber });
      }
      // Cross braces have separate depths at their intersections.
      parts.push(beam([-0.24, 0.35, side * 0.248], [0.24, 0.75, side * 0.248], 0.026, timber));
      parts.push(beam([0.24, 0.35, side * 0.272], [-0.24, 0.75, side * 0.272], 0.026, timber));
      parts.push(beam([side * 0.248, 0.35, -0.24], [side * 0.248, 0.75, 0.24], 0.026, timber));
      parts.push(beam([side * 0.272, 0.35, 0.24], [side * 0.272, 0.75, -0.24], 0.026, timber));
      for (const z of [-0.24, 0.24]) parts.push({ position: [side * 0.24, 0.07, z], scale: [0.115, 0.07, 0.115], color: '#8c8b7d' });
    }
    // Separate tank staves and iron band clasps.
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16;
      parts.push({ position: [Math.sin(a) * 0.362, 1.36, Math.cos(a) * 0.362], rotation: [0, a, 0], scale: [0.006, 0.55, 0.008], color: '#6e452e' });
    }
    for (const y of [1.18, 1.36, 1.54]) parts.push({ position: [-0.09, y, 0.365], scale: [0.035, 0.044, 0.018], color: steel });
    // Ladder stands clear of the braces, reaches the platform and has a handhold.
    for (const x of [-0.065, 0.065]) {
      parts.push({ position: [x, 0.675, -0.425], scale: [0.014, 1.21, 0.014], color: steel });
      for (const y of [0.2, 0.7, 1.04]) parts.push({ position: [x, y, -0.35], scale: [0.018, 0.02, 0.16], color: steel });
    }
    for (let i = 0; i < 9; i++) parts.push({ position: [0, 0.13 + i * 0.118, -0.425], scale: [0.13, 0.013, 0.014], color: steel });
    // Gauge frame and evenly spaced graduation marks use opaque surfaces.
    parts.push({ position: [0.35, 1.36, 0.145], scale: [0.048, 0.5, 0.022], color: steel });
    parts.push({ position: [0.35, 1.36, 0.159], scale: [0.022, 0.445, 0.01], color: '#c2c8b8' });
    parts.push({ position: [0.345, 1.292, 0.166], scale: [0.009, 0.28, 0.008], color: '#557e81' });
    for (let i = 0; i < 7; i++) parts.push({ position: [0.363, 1.16 + i * 0.065, 0.17], scale: [i % 3 ? 0.012 : 0.02, 0.005, 0.009], color: '#54625c' });
    parts.push({ position: [0.17, 0.06, 0.296], scale: [0.201, 0.075, 0.184], color: '#aba08b' });
    parts.push({ position: [0.17, 0.1, 0.296], scale: [0.153, 0.009, 0.141], color: '#686f63' });
    parts.push({ position: [0.158, 0.213, 0.274], scale: [0.048, 0.037, 0.048], color: '#a79666' });
    for (const axis of [0, Math.PI / 2]) parts.push({ position: [0.158, 0.243, 0.274], scale: [0.066, 0.011, 0.011], rotation: [0, axis, 0], color: '#9b5b4b' });
    return parts;
  }, []);
  const rails = useMemo<CraftPiece[]>(() => [1.16, 1.275].map(y => ({ position: [0, y, 0], rotation: [Math.PI / 2, 0, -Math.PI / 2 + 0.2], scale: [1, 1, 1], color: steel })), []);
  const seams = useMemo<CraftPiece[]>(() => Array.from({ length: 14 }, (_, i) => ({ position: [0, 1.8, 0], rotation: [0, i * Math.PI / 7, 0], scale: [1, 1, 1], color: '#829e91' })), []);
  const valve = useMemo<CraftPiece[]>(() => [{ position: [0.158, 0.243, 0.274], rotation: [Math.PI / 2, 0, 0], scale: [0.035, 0.035, 0.035], color: '#ae6c55' }], []);
  return <group name="water-tower-craft">
    <CraftBatch pieces={timberwork} /><CraftBatch pieces={rails} geometry={towerRail} /><CraftBatch pieces={seams} geometry={roofSeam} /><CraftBatch pieces={valve} shape="torus" />
    <mesh geometry={towerOutlet} dispose={null}><meshStandardMaterial color="#9d8a60" metalness={0.42} roughness={0.53} /></mesh>
  </group>;
}

const wheelRim = new THREE.TorusGeometry(0.37, 0.019, 6, 32);
export function FeedMillFlywheel() {
  const spokes = useMemo<CraftPiece[]>(() => Array.from({ length: 8 }, (_, i) => {
    const a = i * Math.PI / 4;
    return beam([0, Math.cos(a) * 0.075, Math.sin(a) * 0.075], [0, Math.cos(a) * 0.36, Math.sin(a) * 0.36], 0.029, '#a47150');
  }), []);
  const rims = useMemo<CraftPiece[]>(() => [-0.025, 0.025].map(x => ({ position: [x, 0, 0], rotation: [0, Math.PI / 2, 0], scale: [1, 1, 1], color: '#714b3d' })), []);
  const hubs = useMemo<CraftPiece[]>(() => [
    { position: [0.025, 0, 0], rotation: [0, 0, Math.PI / 2], scale: [0.075, 0.17, 0.075], color: steel },
    { position: [-0.065, 0, 0], rotation: [0, 0, Math.PI / 2], scale: [0.034, 0.025, 0.034], color: '#929d92' },
  ], []);
  const bolts = useMemo<CraftPiece[]>(() => Array.from({ length: 8 }, (_, i) => ({ position: [-0.047, Math.cos(i * Math.PI / 4) * 0.37, Math.sin(i * Math.PI / 4) * 0.37], rotation: [0, 0, Math.PI / 2], scale: [0.009, 0.012, 0.009], color: steel })), []);
  return <group name="feedmill-flywheel" position={[0.97, 0.58, 0]} rotation={[0, Math.PI, 0]}><CraftBatch pieces={spokes} /><CraftBatch pieces={rims} geometry={wheelRim} /><CraftBatch pieces={hubs} shape="cylinder" /><CraftBatch pieces={bolts} shape="cylinder" /></group>;
}

const hopperWall = new THREE.CylinderGeometry(0.26, 0.06, 0.28, 4, 1, true);
const hopperFinish = new THREE.MeshStandardMaterial({ color: '#708d81', roughness: 0.62, metalness: 0.25, side: THREE.DoubleSide });
export function FeedMillCraft() {
  const pieces = useMemo<CraftPiece[]>(() => {
    const parts: CraftPiece[] = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 21; i++) {
        const x = -0.84 + i * 0.084;
        if (side < 0 || x < -0.45 || x > -0.05) parts.push({ position: [x, 0.58, side * 0.437], scale: [0.009, 0.8, 0.01], color: '#5b3e29' });
      }
      for (const x of [-0.91, 0.91]) parts.push(beam([x, 1.01, side * 0.48], [x, 1.36, 0], 0.026, timber));
      parts.push({ position: [0, 0.96, side * 0.452], scale: [1.82, 0.045, 0.035], color: darkTimber });
      // The hopper rim has four separate rails around its open mouth.
      parts.push({ position: [0.2 + side * 0.184, 1.62, 0], scale: [0.018, 0.02, 0.39], color: steel });
      parts.push({ position: [0.2, 1.62, side * 0.184], scale: [0.36, 0.02, 0.018], color: steel });
      parts.push(beam([0.2 + side * 0.13, 1.36, 0.05], [0.2 + side * 0.17, 1.58, 0.05], 0.018));
      parts.push({ position: [-0.25 + side * 0.182, 0.52, 0.466], scale: [0.025, 0.72, 0.03], color: timber });
    }
    parts.push({ position: [-0.25, 0.875, 0.468], scale: [0.39, 0.035, 0.04], color: timber });
    parts.push({ position: [-0.25, 0.14, 0.49], scale: [0.46, 0.045, 0.17], color: '#9c9989' });
    for (const x of [-0.35, -0.28, -0.21, -0.14]) parts.push({ position: [x, 0.52, 0.458], scale: [0.006, 0.63, 0.008], color: '#785737' });
    // A slatted pallet replaces the solid block underneath the grain sacks.
    for (let i = 0; i < 5; i++) parts.push({ position: [0.2 + i * 0.11, 0.205, 0.54], scale: [0.09, 0.025, 0.32], color: timber });
    for (const z of [0.44, 0.64]) parts.push({ position: [0.42, 0.175, z], scale: [0.54, 0.035, 0.035], color: darkTimber });
    parts.push({ position: [0.938, 0.58, 0], scale: [0.087, 0.145, 0.155], color: '#69766e' });
    for (const z of [-0.255, 0.255]) parts.push(beam([0.901, 0.18, z], [0.91, 0.935, z], 0.035, darkTimber));
    return parts;
  }, []);
  const grain = useMemo<CraftPiece[]>(() => Array.from({ length: 35 }, (_, i) => {
    const x = ((i * 11) % 35 / 34 - 0.5) * 0.24, z = ((i * 7) % 19 / 18 - 0.5) * 0.24;
    return { position: [0.2 + x, 1.55 + 0.022 * (1 - Math.hypot(x, z) / 0.18), z], scale: [0.014, 0.009, 0.011], color: i % 2 ? '#c3af77' : '#b19b66' };
  }), []);
  return <group name="feedmill-craft"><CraftBatch pieces={pieces} /><CraftBatch pieces={grain} shape="round" />
    <WoodGable position={[0.905, 1.01, 0]} rotationY={Math.PI / 2} width={0.86} height={0.34} color="#815534" />
    <WoodGable position={[-0.905, 1.01, 0]} rotationY={-Math.PI / 2} width={0.86} height={0.34} color="#815534" />
    <FarmWindow position={[0.46, 0.73, 0.445]} width={0.24} height={0.22} />
    <FarmWindow position={[0.35, 0.67, -0.445]} rotation={[0, Math.PI, 0]} width={0.24} height={0.28} />
    <group position={[0.2, 1.48, 0]} rotation={[0, Math.PI / 4, 0]}><mesh geometry={hopperWall} material={hopperFinish} castShadow dispose={null} />
      <mesh position={[0, 0.068, 0]}><cylinderGeometry args={[0.198, 0.198, 0.01, 4]} /><meshStandardMaterial color="#b3a16d" roughness={1} /></mesh>
    </group>
    <mesh position={[0.2, 1.32, 0]}><cylinderGeometry args={[0.045, 0.045, 0.14, 8]} /><meshStandardMaterial color={steel} roughness={0.65} metalness={0.3} /></mesh>
    <FeedMillFlywheel />
  </group>;
}
