'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CraftBatch, CraftPiece } from './FarmCraftDetails3D';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';

type Vec3 = [number, number, number];
const wood = '#806040', iron = '#4f594c';
function beam(a: Vec3, b: Vec3, width: number, color = wood): CraftPiece {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
  const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize()));
  return { position: start.add(end).multiplyScalar(0.5).toArray() as Vec3, scale: [width, delta.length(), width], rotation: [rotation.x, rotation.y, rotation.z], color };
}
function lathe(profile: number[][], segments = 24) { return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments); }
const baleBody = lathe([[0, -0.5], [0.92, -0.5], [0.99, -0.47], [1, -0.35], [1, 0.35], [0.99, 0.47], [0.92, 0.5], [0, 0.5]]);
const strawSpiral = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 145 }, (_, i) => {
  const t = i / 144, a = t * Math.PI * 9, radius = 0.035 + 0.86 * t;
  return new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0);
})), 144, 0.009, 4, false);
const binding = new THREE.TorusGeometry(1.005, 0.015, 4, 32);
const bales = [{ x: -0.18, y: 0.215, r: 0.18, length: 0.4 }, { x: 0.18, y: 0.215, r: 0.18, length: 0.4 }, { x: 0, y: 0.215 + Math.sqrt(0.35 ** 2 - 0.18 ** 2), r: 0.17, length: 0.36 }];

export function HayBalesCraft() {
  const body = useMemo<CraftPiece[]>(() => bales.map((b, i) => ({ position: [b.x, b.y, 0], rotation: [Math.PI / 2, 0, 0], scale: [b.r, b.length, b.r], color: i === 2 ? '#c6b17b' : '#bba46d' })), []);
  const spirals = useMemo<CraftPiece[]>(() => bales.flatMap(b => [-1, 1].map<CraftPiece>(side => ({ position: [b.x, b.y, side * (b.length / 2 + 0.0015)], scale: [b.r, b.r, b.r], color: '#a18b58' }))), []);
  const ropes = useMemo<CraftPiece[]>(() => bales.flatMap(b => [-1, 1].map<CraftPiece>(side => ({ position: [b.x, b.y, side * b.length * 0.28], scale: [b.r, b.r, b.r], color: '#8f8059' }))), []);
  const fibers = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [];
    for (const b of bales) for (let i = 0; i < 24; i++) {
      const angle = i * 2.4, z = ((i * 7) % 23 / 22 - 0.5) * b.length * 0.8, x = b.x + Math.sin(angle) * (b.r + 0.001), y = b.y + Math.cos(angle) * (b.r + 0.001);
      pieces.push(beam([x, y, z - 0.025], [x + Math.cos(angle) * 0.004, y - Math.sin(angle) * 0.004, z + 0.025], 0.0017, i % 2 ? '#dbc696' : '#ac955f'));
    }
    return pieces;
  }, []);
  return <group name="hay-bales-craft"><CraftBatch pieces={body} geometry={baleBody} /><CraftBatch pieces={spirals} geometry={strawSpiral} /><CraftBatch pieces={ropes} geometry={binding} /><CraftBatch pieces={fibers} />
    <mesh position={[0, 0.0175, 0]} receiveShadow><cylinderGeometry args={[0.42, 0.45, 0.035, 16]} /><meshStandardMaterial color="#a28f5f" roughness={1} /></mesh>
  </group>;
}

const roughStone = new THREE.DodecahedronGeometry(1, 0);
const kettle = lathe([[0, 0.21], [0.035, 0.213], [0.057, 0.23], [0.065, 0.27], [0.06, 0.31], [0.052, 0.31], [0.057, 0.27], [0.05, 0.24], [0.025, 0.225], [0, 0.225]]);
const kettleFinish = new THREE.MeshStandardMaterial({ color: '#424b3f', roughness: 0.7, metalness: 0.25 });
const kettleHandle = new THREE.TorusGeometry(0.062, 0.004, 5, 18, Math.PI);
const chainLink = new THREE.TorusGeometry(0.011, 0.0025, 4, 10);
const logBench = new THREE.CylinderGeometry(0.045, 0.045, 0.48, 12, 1, false, 0, Math.PI);
const fireShape = new THREE.ConeGeometry(1, 1, 7, 2);
const flamePositions = fireShape.getAttribute('position');
for (let i = 0; i < flamePositions.count; i++) flamePositions.setX(i, flamePositions.getX(i) + Math.max(0, flamePositions.getY(i)) ** 2 * 0.7);
fireShape.computeVertexNormals();
const flameFinish = new THREE.MeshStandardMaterial({ color: '#ba854b', emissive: '#b97437', emissiveIntensity: 0.45, roughness: 0.8 });

export function CampfireCraft() {
  const rocks = useMemo<CraftPiece[]>(() => Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6;
    return { position: [Math.cos(a) * 0.205, 0.065, Math.sin(a) * 0.205], rotation: [i * 0.1, a, 0.1], scale: [0.052 + i % 3 * 0.004, 0.045, 0.05], color: i % 2 ? '#989b89' : '#7d8575' };
  }), []);
  const poles = useMemo<CraftPiece[]>(() => Array.from({ length: 3 }, (_, i) => {
    const a = i * Math.PI * 2 / 3;
    return beam([Math.cos(a) * 0.24, 0.045, Math.sin(a) * 0.24], [0, 0.53, 0], 0.009, iron);
  }), []);
  const links = useMemo<CraftPiece[]>(() => Array.from({ length: 8 }, (_, i) => ({ position: [0, 0.518 - i * 0.02, 0], rotation: [0, i % 2 * Math.PI / 2, 0], scale: [1, 1, 1], color: iron })), []);
  const { logs, cuts } = useMemo(() => {
    const logs: CraftPiece[] = [], cuts: CraftPiece[] = [];
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI / 3, y = 0.078 + i * 0.025;
      const start: Vec3 = [-Math.cos(a) * 0.13, y, -Math.sin(a) * 0.13], end: Vec3 = [Math.cos(a) * 0.13, y, Math.sin(a) * 0.13];
      const piece = beam(start, end, 0.025, '#6f5136'); logs.push(piece);
      for (const endpoint of [start, end]) cuts.push({ ...piece, position: endpoint, scale: [0.021, 0.003, 0.021], color: '#b69c70' });
    }
    return { logs, cuts };
  }, []);
  const coals = useMemo<CraftPiece[]>(() => Array.from({ length: 9 }, (_, i) => ({ position: [Math.cos(i * 2.4) * 0.09, 0.054, Math.sin(i * 2.4) * 0.09], scale: [0.025, 0.013, 0.021], color: i % 3 ? '#535449' : '#a3764b' })), []);
  const handle = useMemo<CraftPiece[]>(() => [{ position: [0, 0.305, 0], scale: [1, 1, 1], color: iron }], []);
  return <group name="campfire-craft"><CraftBatch pieces={rocks} geometry={roughStone} /><CraftBatch pieces={poles} shape="cylinder" /><CraftBatch pieces={links} geometry={chainLink} /><CraftBatch pieces={logs} shape="cylinder" /><CraftBatch pieces={cuts} shape="cylinder" /><CraftBatch pieces={coals} shape="round" /><CraftBatch pieces={handle} geometry={kettleHandle} />
    <mesh receiveShadow position={[0, 0.02, 0]}><cylinderGeometry args={[0.43, 0.46, 0.04, 16]} /><FarmSurfaceMaterial surface="soil" color="#777661" roughness={1} /></mesh>
    <mesh geometry={kettle} material={kettleFinish} castShadow dispose={null} />
    <mesh position={[0, 0.285, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.055, 24]} /><meshStandardMaterial color="#777c50" roughness={0.85} /></mesh>
    {[-1, 0, 1].map((side, i) => <mesh key={side} geometry={fireShape} material={flameFinish} position={[side * 0.035, 0.153, side * 0.02]} scale={[0.033, i === 1 ? 0.16 : 0.11, 0.03]} rotation={[0, i * 2, side * 0.2]} dispose={null} />)}
    {[[0, 0.355, 0], [0, -0.355, 0], [-0.355, 0, Math.PI / 2]].map(([x, z, turn], i) => <group key={i} position={[x, 0, z]} rotation={[0, turn, 0]}>
      <mesh position={[0, 0.14, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow><primitive object={logBench} attach="geometry" /><FarmSurfaceMaterial surface="bark" color="#73583d" roughness={0.95} /></mesh>
      <mesh position={[0, 0.14, 0]} castShadow><boxGeometry args={[0.48, 0.012, 0.09]} /><FarmSurfaceMaterial surface="wood" color="#aa8b61" roughness={0.9} /></mesh>
      {[-0.17, 0.17].map(offset => <mesh key={offset} position={[offset, 0.075, 0]} castShadow><cylinderGeometry args={[0.032, 0.037, 0.09, 8]} /><FarmSurfaceMaterial surface="bark" color="#816344" roughness={0.95} /></mesh>)}
    </group>)}
  </group>;
}

const robe = lathe([[0, 0.385], [0.12, 0.385], [0.14, 0.42], [0.105, 0.6], [0.095, 0.76], [0.115, 0.82], [0.06, 0.86], [0, 0.86]], 24);
const sculptureFinish = new THREE.MeshStandardMaterial({ color: '#cccebb', roughness: 0.9 });
const hornCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.04, 0.57, 0.13), new THREE.Vector3(0.06, 0.59, 0.14), new THREE.Vector3(0.14, 0.67, 0.14), new THREE.Vector3(0.13, 0.76, 0.12)]);
const harvestHorn = new THREE.TubeGeometry(hornCurve, 24, 1, 12, false);
const hornPositions = harvestHorn.getAttribute('position');
for (let row = 0; row <= 24; row++) {
  const center = hornCurve.getPointAt(row / 24), radius = 0.006 + 0.045 * row / 24;
  for (let col = 0; col <= 12; col++) {
    const index = row * 13 + col, vertex = new THREE.Vector3().fromBufferAttribute(hornPositions, index).sub(center).multiplyScalar(radius).add(center);
    hornPositions.setXYZ(index, vertex.x, vertex.y, vertex.z);
  }
}
harvestHorn.computeVertexNormals();
const bronzeFinish = new THREE.MeshStandardMaterial({ color: '#aa9870', roughness: 0.75, metalness: 0.25, side: THREE.DoubleSide });

export function HarvestMonumentCraft() {
  const stonework = useMemo<CraftPiece[]>(() => [
    { position: [0, 0.06, 0], scale: [0.56, 0.12, 0.56], color: '#969d8b' },
    { position: [0, 0.24, 0], scale: [0.42, 0.24, 0.42], color: '#b7bca9' },
    { position: [0, 0.37, 0], scale: [0.47, 0.03, 0.47], color: '#a0a993' },
    { position: [0, 0.25, 0.216], scale: [0.22, 0.095, 0.012], color: '#a19573' },
    { position: [0, 0.25, 0.225], scale: [0.004, 0.065, 0.004], color: '#d3c8a4' },
    ...[-1, 1].flatMap<CraftPiece>(side => [0.24, 0.26, 0.28].map<CraftPiece>(y => ({ position: [side * 0.013, y, 0.225], rotation: [0, 0, side * 0.6], scale: [0.006, 0.018, 0.004], color: '#d3c8a4' }))),
  ] as CraftPiece[], []);
  const figure = useMemo<CraftPiece[]>(() => [
    { position: [0, 0.875, 0], scale: [0.04, 0.07, 0.04], color: '#cccebb' },
    { position: [0, 0.975, 0.006], scale: [0.069, 0.079, 0.065], color: '#cccebb' },
    { position: [0, 0.974, 0.072], scale: [0.011, 0.019, 0.014], color: '#c0c5b0' },
    { position: [0, 1.013, -0.016], scale: [0.073, 0.047, 0.063], color: '#bbc3ab' },
    { position: [0.14, 0.68, 0.12], scale: [0.028, 0.025, 0.026], color: '#cccebb' },
    { position: [0.015, 0.63, 0.145], scale: [0.026, 0.022, 0.023], color: '#cccebb' },
  ] as CraftPiece[], []);
  const folds = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [beam([0.1, 0.8, 0], [0.17, 0.71, 0.08], 0.035, '#c5cab5'), beam([0.17, 0.71, 0.08], [0.14, 0.68, 0.12], 0.028, '#c5cab5'), beam([-0.1, 0.8, 0], [-0.13, 0.65, 0.03], 0.035, '#c5cab5'), beam([-0.13, 0.65, 0.03], [0.015, 0.63, 0.145], 0.026, '#c5cab5')];
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; pieces.push(beam([Math.sin(a) * 0.134, 0.42, Math.cos(a) * 0.134], [Math.sin(a + 0.1) * 0.096, 0.74, Math.cos(a + 0.1) * 0.096], 0.005, '#b9c0a8')); }
    return pieces;
  }, []);
  const { stems, grains } = useMemo(() => {
    const stems: CraftPiece[] = [], grains: CraftPiece[] = [];
    for (let stalk = 0; stalk < 5; stalk++) {
      const x = 0.13 + (stalk - 2) * 0.016, y = 0.88 + stalk % 3 * 0.025, z = 0.12 + Math.sin(stalk * 2) * 0.017;
      stems.push(beam([0.13, 0.735, 0.12], [x, y, z], 0.003, '#ae9d72'));
      for (let row = 0; row < 4; row++) for (const side of [-1, 1]) grains.push({ position: [x + side * 0.008, y - 0.045 + row * 0.014, z], scale: [0.008, 0.012, 0.006], rotation: [0, 0, side * -0.4], color: '#b5a476' });
    }
    return { stems, grains };
  }, []);
  return <group name="harvest-monument-craft"><CraftBatch pieces={stonework} /><CraftBatch pieces={figure} shape="round" /><CraftBatch pieces={folds} shape="cylinder" /><CraftBatch pieces={stems} shape="cylinder" /><CraftBatch pieces={grains} shape="round" />
    <mesh geometry={robe} material={sculptureFinish} castShadow dispose={null} /><mesh geometry={harvestHorn} material={bronzeFinish} castShadow dispose={null} />
  </group>;
}
