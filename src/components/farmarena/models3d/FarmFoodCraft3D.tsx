'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CraftBatch, CraftPiece, FarmWindow, HipRoofTiles } from './FarmCraftDetails3D';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';

type Vec3 = [number, number, number];
const wood = '#93704f', darkWood = '#614731', iron = '#5f685e';
function beam(a: Vec3, b: Vec3, width: number, color = wood): CraftPiece {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
  const euler = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize()));
  return { position: start.add(end).multiplyScalar(0.5).toArray() as Vec3, scale: [width, delta.length(), width], rotation: [euler.x, euler.y, euler.z], color };
}
const ovenOpening = new THREE.Shape();
ovenOpening.moveTo(-0.112, -0.13); ovenOpening.lineTo(0.112, -0.13); ovenOpening.lineTo(0.112, 0);
ovenOpening.absarc(0, 0, 0.112, 0, Math.PI, false); ovenOpening.closePath();
const ovenFace = new THREE.ShapeGeometry(ovenOpening, 16);
const archBrick = new THREE.Shape();
archBrick.absarc(0, 0, 0.16, 0.02, Math.PI / 9 - 0.02, false);
archBrick.absarc(0, 0, 0.119, Math.PI / 9 - 0.02, 0.02, true); archBrick.closePath();
const archStone = new THREE.ExtrudeGeometry(archBrick, { depth: 0.025, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 });

export function BakeryCraft() {
  const joinery = useMemo<CraftPiece[]>(() => {
    const parts: CraftPiece[] = [];
    for (const side of [-1, 1]) {
      for (const y of [0.1, 0.73]) parts.push({ position: [-0.26, y, side * 0.426], scale: [1.18, 0.035, 0.035], color: darkWood });
      parts.push(beam([-0.8, 0.12, side * 0.433], [-0.65, 0.37, side * 0.433], 0.028));
      for (const x of [-0.56, -0.28]) parts.push({ position: [x, 0.32, side > 0 ? 0.453 : -0.447], scale: [0.018, 0.47, 0.025], color: wood });
    }
    for (const z of [-0.41, 0, 0.41]) parts.push({ position: [-0.856, 0.44, z], scale: [0.024, 0.72, 0.03], color: darkWood });
    parts.push({ position: [-0.42, 0.56, 0.45], scale: [0.3, 0.025, 0.035], color: wood });
    parts.push({ position: [-0.34, 0.34, 0.459], scale: [0.025, 0.01, 0.025], color: iron });
    parts.push({ position: [-0.42, 0.075, 0.49], scale: [0.36, 0.035, 0.18], color: '#999486' });
    // Painted fascia and a carved loaf sign above the bread shelf.
    parts.push({ position: [-0.04, 0.69, 0.438], scale: [0.39, 0.13, 0.042], color: '#496966' });
    for (const x of [-0.18, 0.1]) {
      parts.push({ position: [x, 0.31, 0.505], scale: [0.024, 0.125, 0.095], color: darkWood });
    }
    // Stone jambs, hearth slab and staggered chimney mortar joints.
    for (const side of [-1, 1]) parts.push({ position: [0.55 + side * 0.14, 0.275, 0.384], scale: [0.04, 0.13, 0.04], color: '#989081' });
    parts.push({ position: [0.55, 0.195, 0.37], scale: [0.37, 0.04, 0.17], color: '#aaa08c' });
    for (let row = 0; row < 7; row++) {
      const y = 0.66 + row * 0.09;
      for (const side of [-1, 1]) {
        parts.push({ position: [0.42, y, -0.15 + side * 0.092], scale: [0.18, 0.007, 0.005], color: '#b4a28b' });
        parts.push({ position: [0.42 + side * 0.092, y, -0.15], scale: [0.005, 0.007, 0.18], color: '#b4a28b' });
        parts.push({ position: [0.42 + (row % 2 ? 0.04 : -0.04), y + 0.045, -0.15 + side * 0.092], scale: [0.006, 0.08, 0.005], color: '#b4a28b' });
      }
    }
    return parts;
  }, []);
  const arch = useMemo<CraftPiece[]>(() => Array.from({ length: 9 }, (_, i) => ({ position: [0.55, 0.34, 0.382], rotation: [0, 0, i * Math.PI / 9], scale: [1, 1, 1], color: i % 2 ? '#a39985' : '#918774' })), []);
  const bread = useMemo<CraftPiece[]>(() => [
    { position: [-0.105, 0.346, 0.508], scale: [0.061, 0.037, 0.044], color: '#c79450' },
    { position: [0.026, 0.343, 0.514], scale: [0.056, 0.034, 0.038], color: '#d8a863' },
    { position: [-0.04, 0.689, 0.465], scale: [0.113, 0.035, 0.025], color: '#e0b67a' },
  ], []);
  const scores = useMemo<CraftPiece[]>(() => [-0.045, 0, 0.045].map(dx => ({
    position: [-0.04 + dx, 0.693, 0.488 - Math.abs(dx) * 0.05],
    rotation: [0, 0, -0.5], scale: [0.01, 0.034, 0.008], color: '#95653c',
  })), []);
  const embers = useMemo<CraftPiece[]>(() => [-0.06, 0, 0.06].map(x => ({ position: [0.55 + x, 0.23, 0.377], scale: [0.025, 0.013, 0.009], color: '#b47644' })), []);
  return <group name="bakery-craft"><CraftBatch pieces={joinery} /><CraftBatch pieces={arch} geometry={archStone} /><CraftBatch pieces={bread} shape="round" /><CraftBatch pieces={scores} /><CraftBatch pieces={embers} shape="round" />
    <mesh geometry={ovenFace} position={[0.55, 0.34, 0.373]} dispose={null}><meshStandardMaterial color="#30281f" roughness={1} /></mesh>
    <FarmWindow position={[-0.04, 0.46, 0.432]} width={0.25} height={0.23} shutterColor="#496966" />
    <FarmWindow position={[-0.06, 0.46, -0.432]} rotation={[0, Math.PI, 0]} width={0.2} height={0.2} />
    <group position={[-0.26, 1.06, 0]} scale={[1.05, 1, 0.75]}>
      <mesh rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.94, 0.44, 4]} /><FarmSurfaceMaterial surface="roof" color="#995447" roughness={0.8} /></mesh>
      <HipRoofTiles radius={0.94} height={0.44} color="#995447" position={[0, 0, 0]} />
    </group>
  </group>;
}

const pressThread = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 193 }, (_, i) => {
  const t = i / 192, a = t * Math.PI * 32;
  return new THREE.Vector3(Math.cos(a) * 0.032, 0.46 + t * 0.36, Math.sin(a) * 0.032);
})), 192, 0.004, 4, false);
const pressBand = new THREE.TorusGeometry(0.306, 0.012, 5, 28);
const barrelProfile = [[0.134, -0.16], [0.146, -0.12], [0.157, 0], [0.146, 0.12], [0.134, 0.16]].map(([radius, y]) => new THREE.Vector2(radius, y));
const barrelShell = new THREE.LatheGeometry(barrelProfile, 20);
const openPail = new THREE.CylinderGeometry(0.125, 0.105, 0.19, 16, 1, true);
const pailFinish = new THREE.MeshStandardMaterial({ color: '#8c6847', side: THREE.DoubleSide, roughness: 0.85 });

export function CideryCraft() {
  const structure = useMemo<CraftPiece[]>(() => {
    const parts: CraftPiece[] = [];
    for (const side of [-1, 1]) {
      parts.push({ position: [0, 0.96, side * 0.38], scale: [1.79, 0.075, 0.075], color: wood });
      for (const x of [-0.86, 0.86]) parts.push(beam([x, 0.79, side * 0.38], [x - Math.sign(x) * 0.15, 0.97, side * 0.38], 0.035));
      // Press frame supports the threaded spindle, directly beneath the roof.
      parts.push({ position: [-0.28 + side * 0.37, 0.56, 0], scale: [0.055, 0.78, 0.07], color: darkWood });
      for (const y of [0.125, 0.19, 0.255]) {
        parts.push({ position: [0.48, y, -0.1 + side * 0.15], scale: [0.39, 0.035, 0.018], color: wood });
        parts.push({ position: [0.48 + side * 0.19, y, -0.1], scale: [0.018, 0.035, 0.3], color: wood });
      }
      for (const z of [-0.245, 0.045]) parts.push({ position: [0.48 + side * 0.175, 0.18, z], scale: [0.025, 0.24, 0.025], color: darkWood });
    }
    for (let i = 0; i < 19; i++) parts.push({ position: [-0.81 + i * 0.09, 0.54, -0.446], scale: [0.008, 0.88, 0.012], color: wood });
    parts.push({ position: [-0.28, 0.94, 0], scale: [0.83, 0.075, 0.1], color: darkWood });
    parts.push({ position: [0.48, 0.075, -0.1], scale: [0.38, 0.03, 0.3], color: darkWood });
    parts.push({ position: [-0.28, 0.075, 0.37], scale: [0.23, 0.03, 0.23], color: darkWood });
    for (const z of [0.14, 0.34]) {
      parts.push({ position: [0.52, 0.09, z], scale: [0.32, 0.045, 0.035], color: wood });
      for (const x of [0.41, 0.63]) parts.push({ position: [x, 0.125, z], scale: [0.035, 0.07, 0.035], color: darkWood });
    }
    parts.push({ position: [0, 1.251, 0], scale: [1.971, 0.056, 0.08], color: '#564835' });
    // A slatted crate at the open front makes the orchard delivery visible from above.
    parts.push({ position: [-0.68, 0.081, 0.338], scale: [0.33, 0.041, 0.239], color: darkWood });
    for (const y of [0.13, 0.182]) {
      for (const side of [-1, 1]) {
        parts.push({ position: [-0.68, y, 0.338 + side * 0.12], scale: [0.33, 0.035, 0.016], color: '#b58956' });
        parts.push({ position: [-0.68 + side * 0.156, y, 0.338], scale: [0.018, 0.035, 0.23], color: wood });
      }
    }
    // Real wash-trough walls keep the water visibly below the rim.
    parts.push({ position: [-0.86, 0.13, 0], scale: [0.16, 0.025, 0.44], color: iron });
    for (const side of [-1, 1]) {
      parts.push({ position: [-0.86 + side * 0.071, 0.245, 0], scale: [0.018, 0.23, 0.44], color: '#89938a' });
      parts.push({ position: [-0.86, 0.245, side * 0.211], scale: [0.125, 0.23, 0.018], color: '#89938a' });
      for (const z of [-0.16, 0.16]) parts.push({ position: [-0.86 + side * 0.05, 0.09, z], scale: [0.025, 0.06, 0.025], color: iron });
    }
    return parts;
  }, []);
  const slats = useMemo<CraftPiece[]>(() => Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI / 8;
    return { position: [-0.28 + Math.sin(a) * 0.295, 0.34, Math.cos(a) * 0.295], rotation: [0, a, 0], scale: [0.105, 0.4, 0.025], color: i % 3 ? '#9d7951' : '#8c6744' };
  }), []);
  const hoops = useMemo<CraftPiece[]>(() => [0.21, 0.46].map(y => ({ position: [-0.28, y, 0], rotation: [Math.PI / 2, 0, 0], scale: [1, 1, 1], color: iron })), []);
  const crank = useMemo<CraftPiece[]>(() => [
    { position: [-0.28, 0.995, 0], scale: [0.44, 0.022, 0.025], color: iron },
    { position: [-0.28, 0.995, 0], scale: [0.025, 0.022, 0.44], color: iron },
  ], []);
  const appleBody = useMemo<CraftPiece[]>(() => {
    const bins = [[0.38, 0.285, -0.16, 0.095], [-0.786, 0.214, 0.285, 0.103]];
    return bins.flatMap(([x, y, z, spacing]) => Array.from({ length: 6 }, (_, i) => ({
      position: [x + i % 3 * spacing, y + i % 2 * 0.012, z + Math.floor(i / 3) * spacing],
      scale: [0.044, 0.042, 0.044], color: ['#aa523d', '#cc714b', '#a8a35e'][i % 3],
    })));
  }, []);
  const stems = useMemo<CraftPiece[]>(() => appleBody.map(({ position: [x, y, z] }) => ({ position: [x, y + 0.043, z], scale: [0.007, 0.02, 0.007], color: darkWood })), [appleBody]);
  const thread = useMemo<CraftPiece[]>(() => [{ position: [-0.28, 0.1, 0], scale: [1, 1, 1], color: '#899186' }], []);
  const barrelRings = useMemo<CraftPiece[]>(() => [-0.12, 0, 0.12].map(z => ({ position: [0.52, 0.27, 0.24 + z], scale: [z ? 0.148 : 0.159, z ? 0.148 : 0.159, z ? 0.148 : 0.159], color: iron })), []);
  return <group name="cidery-craft"><CraftBatch pieces={structure} /><CraftBatch pieces={slats} /><CraftBatch pieces={hoops} geometry={pressBand} /><CraftBatch pieces={crank} /><CraftBatch pieces={appleBody} shape="round" /><CraftBatch pieces={stems} /><CraftBatch pieces={thread} geometry={pressThread} /><CraftBatch pieces={barrelRings} shape="torus" />
    <mesh position={[-0.28, 0.63, 0]}><cylinderGeometry args={[0.027, 0.027, 0.72, 12]} /><meshStandardMaterial color={iron} roughness={0.65} metalness={0.35} /></mesh>
    <mesh position={[-0.28, 0.53, 0]}><cylinderGeometry args={[0.26, 0.26, 0.035, 20]} /><meshStandardMaterial color={darkWood} roughness={0.9} /></mesh>
    <mesh position={[-0.28, 0.125, 0]}><cylinderGeometry args={[0.325, 0.325, 0.03, 20]} /><meshStandardMaterial color={darkWood} roughness={0.9} /></mesh>
    <mesh position={[-0.28, 0.185, 0.37]} geometry={openPail} material={pailFinish} dispose={null} />
    <mesh position={[-0.28, 0.255, 0.37]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.118, 20]} /><meshStandardMaterial color="#b39c60" roughness={0.45} /></mesh>
    <mesh position={[-0.28, 0.295, 0.325]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.017, 0.017, 0.13, 10]} /><meshStandardMaterial color={iron} roughness={0.6} /></mesh>
    <mesh position={[-0.86, 0.32, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.12, 0.4]} /><meshStandardMaterial color="#63858a" roughness={0.5} /></mesh>
    <mesh geometry={barrelShell} position={[0.52, 0.27, 0.24]} rotation={[Math.PI / 2, 0, 0]} castShadow dispose={null}><FarmSurfaceMaterial surface="wood" color="#826343" roughness={0.85} /></mesh>
    <mesh position={[0.52, 0.27, 0.404]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.133, 0.133, 0.012, 20]} /><meshStandardMaterial color={wood} roughness={0.9} /></mesh>
    <mesh position={[0.52, 0.27, 0.076]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.133, 0.133, 0.012, 20]} /><meshStandardMaterial color={wood} roughness={0.9} /></mesh>
    <mesh position={[0.52, 0.22, 0.43]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.012, 0.012, 0.05, 8]} /><meshStandardMaterial color="#9b8964" roughness={0.5} /></mesh>
  </group>;
}

const bellShell = new THREE.CylinderGeometry(0.026, 0.056, 0.075, 16, 1, true);
const bellFinish = new THREE.MeshStandardMaterial({ color: '#aa9670', metalness: 0.4, roughness: 0.6, side: THREE.DoubleSide });
export function DairyCraft() {
  const parts = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [];
    // Board seams wrap around the upper floor.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 20; i++) {
        const v = -0.855 + i * 0.09;
        pieces.push({ position: [v, 1.1, side * 0.917], scale: [0.008, 0.39, 0.012], color: '#a47e59' });
        pieces.push({ position: [side * 0.917, 1.1, v], scale: [0.012, 0.39, 0.008], color: '#a47e59' });
      }
      pieces.push({ position: [0, 0.91, side * 0.93], scale: [1.88, 0.035, 0.04], color: darkWood });
      pieces.push({ position: [side * 0.93, 0.91, 0], scale: [0.04, 0.035, 1.88], color: darkWood });
      for (const z of [-0.085, 0.085]) pieces.push({ position: [side * 0.085, 2.17, z], scale: [0.024, 0.22, 0.024], color: darkWood });
      pieces.push(beam([side * 0.64, 0.77, 1.08], [side * 0.5, 0.91, 1.08], 0.035));
      for (const z of [0.88, 1.1]) pieces.push({ position: [side * 0.64, 0.25, z], scale: [0.05, 0.31, 0.05], color: darkWood });
      pieces.push({ position: [side * 0.16, 0.61, 0.905], scale: [0.024, 0.35, 0.026], color: wood });
      for (const z of [-0.4, 0.4]) for (let i = 0; i < 5; i++) pieces.push({ position: [-0.892, 0.26, z - 0.08 + i * 0.04], scale: [0.015, 0.13, 0.008], color: '#a1a698' });
    }
    pieces.push({ position: [0, 2.285, 0], scale: [0.22, 0.035, 0.22], color: wood });
    pieces.push({ position: [0, 0.79, 0.905], scale: [0.34, 0.025, 0.03], color: wood });
    // Carved blue porch fascia and a raised sign shaped like a cheese wheel.
    pieces.push({ position: [0, 0.941, 1.252], scale: [1.49, 0.077, 0.026], color: '#47617a' });
    pieces.push({ position: [0, 0.908, 1.269], scale: [0.34, 0.128, 0.021], color: '#526f88' });
    pieces.push({ position: [0.09, 0.61, 0.915], scale: [0.014, 0.06, 0.02], color: iron });
    pieces.push({ position: [0, 0.33, 1.15], scale: [0.42, 0.16, 0.17], color: '#949386' });
    pieces.push({ position: [0, 0.2, 1.25], scale: [0.52, 0.1, 0.12], color: '#848779' });
    // Open cheese rack on the porch deck.
    for (const x of [0.3, 0.65]) for (const z of [0.96, 1.1]) pieces.push({ position: [x, 0.64, z], scale: [0.025, 0.38, 0.025], color: darkWood });
    for (const y of [0.49, 0.65, 0.81]) pieces.push({ position: [0.475, y, 1.03], scale: [0.4, 0.025, 0.18], color: wood });
    pieces.push({ position: [-0.48, 0.49, 1.02], scale: [0.34, 0.04, 0.18], color: wood });
    pieces.push({ position: [0.38, 0.07, -0.99], scale: [0.26, 0.14, 0.26], color: darkWood });
    return pieces;
  }, []);
  const cheeses = useMemo<CraftPiece[]>(() => [
    ...[0.525, 0.685, 0.845].flatMap(y => [0.38, 0.57].map<CraftPiece>(x => ({ position: [x, y, 1.03], scale: [0.075, 0.048, 0.075], color: '#d5b874' }))),
    { position: [0, 0.904, 1.285], rotation: [Math.PI / 2, 0, 0], scale: [0.055, 0.014, 0.055], color: '#e0bb70' },
  ], []);
  const canBody = useMemo<CraftPiece[]>(() => [-0.58, -0.43].map(x => ({ position: [x, 0.59, 1.02], scale: [0.048, 0.16, 0.048], color: '#aeb8ac' })), []);
  const canLids = useMemo<CraftPiece[]>(() => [-0.58, -0.43].map(x => ({ position: [x, 0.68, 1.02], scale: [0.035, 0.035, 0.035], color: '#819084' })), []);
  const handles = useMemo<CraftPiece[]>(() => [-0.58, -0.43].map(x => ({ position: [x, 0.71, 1.02], scale: [0.022, 0.022, 0.022], color: iron })), []);
  return <group name="dairy-craft"><CraftBatch pieces={parts} /><CraftBatch pieces={cheeses} shape="cylinder" /><CraftBatch pieces={canBody} shape="cylinder" /><CraftBatch pieces={canLids} shape="cylinder" /><CraftBatch pieces={handles} shape="torus" />
    <FarmWindow position={[-0.47, 0.63, 0.875]} width={0.23} height={0.24} shutterColor="#526f88" />
    <FarmWindow position={[0.47, 0.63, 0.875]} width={0.23} height={0.24} shutterColor="#526f88" />
    <FarmWindow position={[0.87, 0.61, -0.32]} rotation={[0, Math.PI / 2, 0]} width={0.25} height={0.3} shutterColor="#526f88" />
    <FarmWindow position={[0.35, 0.62, -0.875]} rotation={[0, Math.PI, 0]} width={0.25} height={0.28} shutterColor="#526f88" />
    <mesh geometry={bellShell} material={bellFinish} position={[0, 2.18, 0]} dispose={null} />
    <mesh position={[0, 2.23, 0]}><cylinderGeometry args={[0.009, 0.009, 0.08, 8]} /><meshStandardMaterial color={iron} /></mesh>
    <mesh position={[0, 2.135, 0]}><sphereGeometry args={[0.012, 8, 6]} /><meshStandardMaterial color={iron} /></mesh>
  </group>;
}
