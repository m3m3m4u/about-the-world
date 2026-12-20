'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CraftBatch, CraftPiece } from './FarmCraftDetails3D';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';

type Vec3 = [number, number, number];
const timber = '#99704c', darkWood = '#60442f', iron = '#555b55', trim = '#e0d6c0';
function beam(a: Vec3, b: Vec3, width: number, color = timber): CraftPiece {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
  const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize()));
  return { position: start.add(end).multiplyScalar(0.5).toArray() as Vec3, scale: [width, delta.length(), width], rotation: [rotation.x, rotation.y, rotation.z], color };
}

/** Slatted manger with a shaped hay mound and individual, muted straw stems. */
export function StallHayRack({ position, width }: { position: Vec3; width: number }) {
  const frame = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [
      { position: [0, 0.045, 0], scale: [width, 0.035, 0.17], color: darkWood },
      { position: [0, 0.205, 0.096], scale: [width + 0.025, 0.025, 0.025], color: timber },
      { position: [0, 0.205, -0.096], scale: [width + 0.025, 0.025, 0.025], color: timber },
    ];
    for (const side of [-1, 1]) {
      pieces.push({ position: [side * (width / 2 - 0.018), 0.11, 0], scale: [0.03, 0.22, 0.18], color: darkWood });
      for (let i = 0; i <= 6; i++) {
        const x = -width * 0.43 + i * width * 0.86 / 6;
        pieces.push(beam([x, 0.05, side * 0.06], [x, 0.2, side * 0.095], 0.014));
      }
    }
    return pieces;
  }, [width]);
  const hay = useMemo<CraftPiece[]>(() => Array.from({ length: 5 }, (_, i) => ({
    position: [(i - 2) * width * 0.15, 0.145 + (i % 2) * 0.015, 0], scale: [width * 0.17, 0.075, 0.07], color: i % 2 ? '#b6a16c' : '#c4ad74',
  })), [width]);
  const straw = useMemo<CraftPiece[]>(() => Array.from({ length: 20 }, (_, i) => {
    const x = ((i * 7) % 19 / 18 - 0.5) * width * 0.8, z = ((i * 3) % 7 - 3) * 0.018;
    return beam([x, 0.2, z], [x + Math.sin(i * 2) * 0.04, 0.23 + (i % 3) * 0.008, z + 0.015], 0.004, i % 2 ? '#d2bf88' : '#a28e58');
  }), [width]);
  return <group position={position}><CraftBatch pieces={frame} /><CraftBatch pieces={hay} shape="round" /><CraftBatch pieces={straw} /></group>;
}

const pailWall = new THREE.CylinderGeometry(0.07, 0.057, 0.12, 12, 1, true);
const pailMaterial = new THREE.MeshStandardMaterial({ color: '#65716b', roughness: 0.65, side: THREE.DoubleSide });
const pailHandle = new THREE.TorusGeometry(0.069, 0.004, 5, 16, Math.PI);
export function StallWaterPail({ position }: { position: Vec3 }) {
  const hoops = useMemo<CraftPiece[]>(() => [-0.043, 0.048].map(y => ({ position: [0, y, 0], scale: [0.065 + y * 0.1, 0.065 + y * 0.1, 0.065 + y * 0.1], rotation: [Math.PI / 2, 0, 0], color: iron })), []);
  const handle = useMemo<CraftPiece[]>(() => [{ position: [0, 0.05, 0], scale: [1, 1, 1], color: iron }], []);
  return <group position={position}>
    <mesh geometry={pailWall} material={pailMaterial} castShadow dispose={null} />
    <mesh position={[0, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.064, 16]} /><meshStandardMaterial color="#557f86" roughness={0.32} /></mesh>
    <CraftBatch pieces={hoops} shape="torus" /><CraftBatch pieces={handle} geometry={pailHandle} />
  </group>;
}

export function ChickenStallCraft() {
  const pieces = useMemo<CraftPiece[]>(() => {
    const result: CraftPiece[] = [];
    result.push({ position: [0, 0.85, 0.2], scale: [0.012, 0.1, 0.012], color: iron });
    for (const side of [-1, 1]) {
      // Board seams and diagonal braces remain readable from the rear too.
      for (let i = 0; i < 6; i++) result.push({ position: [side * 0.316, 0.42, -0.225 + i * 0.09], scale: [0.012, 0.355, 0.009], color: darkWood });
      for (let i = 0; i < 7; i++) {
        const x = -0.27 + i * 0.09;
        if (side < 0 || Math.abs(x) > 0.1) result.push({ position: [x, 0.42, side * 0.276], scale: [0.009, 0.355, 0.012], color: '#67482f' });
      }
      result.push(beam([side * 0.24, 0.06, -0.18], [side * 0.24, 0.23, 0.16], 0.024, darkWood));
      for (const z of [-0.337, 0.337]) {
        result.push(beam([side * 0.353, 0.576, z], [0, 0.81, z], 0.027));
      }
    }
    // Three horizontal ventilation slots under the front ridge.
    result.push({ position: [0, 0.676, 0.279], scale: [0.115, 0.075, 0.009], color: '#332e25' });
    for (const y of [0.653, 0.678, 0.703]) result.push({ position: [0, y, 0.29], scale: [0.12, 0.012, 0.018], color: timber });
    // Sliding pop-hole shutter stays raised above the entrance.
    for (const x of [-0.105, 0.105]) result.push({ position: [x, 0.448, 0.304], scale: [0.013, 0.31, 0.02], color: iron });
    result.push({ position: [0, 0.555, 0.303], scale: [0.175, 0.065, 0.018], color: timber });
    result.push({ position: [0, 0.55, 0.32], scale: [0.04, 0.009, 0.015], color: iron });
    // Nest-box lid hinges and latch on the outside face.
    for (const z of [-0.105, 0.105]) result.push({ position: [-0.3, 0.512, z], scale: [0.045, 0.009, 0.024], color: iron });
    result.push({ position: [-0.446, 0.405, 0], scale: [0.014, 0.055, 0.025], color: iron });
    return result;
  }, []);
  const grain = useMemo<CraftPiece[]>(() => Array.from({ length: 13 }, (_, i) => {
    const angle = i * 2.4, r = 0.05 * Math.sqrt(i / 13);
    return { position: [0.14 + Math.cos(angle) * r, 0.069 + (i % 3) * 0.002, -0.06 + Math.sin(angle) * r], scale: [0.009, 0.004, 0.006], color: '#cfb676' };
  }), []);
  return <group name="chicken-stall-craft"><CraftBatch pieces={pieces} /><CraftBatch pieces={grain} shape="round" /></group>;
}

const sheepWallOutline = new THREE.Shape();
sheepWallOutline.moveTo(-0.34, 0.025);
sheepWallOutline.lineTo(0.34, 0.025);
sheepWallOutline.lineTo(0.34, 0.58 - Math.tan(0.22) * 0.34);
sheepWallOutline.lineTo(-0.34, 0.58 + Math.tan(0.22) * 0.34);
sheepWallOutline.closePath();
const sheepWall = new THREE.ExtrudeGeometry(sheepWallOutline, { depth: 0.05, bevelEnabled: false });
sheepWall.translate(0, 0, -0.025);
sheepWall.rotateY(-Math.PI / 2);

export function SheepSideWall({ x }: { x: number }) {
  return <mesh position={[x, 0, 0]} geometry={sheepWall} castShadow receiveShadow dispose={null}><FarmSurfaceMaterial surface="wood" color="#6a4524" roughness={0.88} /></mesh>;
}

export function SheepStallCraft() {
  const pieces = useMemo<CraftPiece[]>(() => {
    const result: CraftPiece[] = [];
    for (let i = 0; i < 9; i++) result.push({ position: [-0.3 + i * 0.075, 0.32, -0.37], scale: [0.009, 0.56, 0.014], color: '#896747' });
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const z = -0.29 + i * 0.083, top = 0.58 - Math.tan(0.22) * z;
        result.push({ position: [side * 0.372, (top + 0.025) / 2, z], scale: [0.012, top - 0.025, 0.009], color: '#896747' });
      }
      // Side roof fascia follows the actual roof pitch.
      result.push(beam([side * 0.445, 0.711, -0.422], [side * 0.445, 0.523, 0.422], 0.03, darkWood));
      result.push(beam([side * 0.335, 0.42, 0.33], [side * 0.335, 0.55, 0.17], 0.035));
      result.push({ position: [side * 0.34, 0.055, 0.34], scale: [0.11, 0.08, 0.11], color: '#8b8c7e' });
    }
    result.push({ position: [0, 0.51, 0.355], scale: [0.73, 0.045, 0.05], color: timber });
    result.push({ position: [0, 0.025, 0], scale: [0.61, 0.025, 0.59], color: '#827358' });
    return result;
  }, []);
  return <group name="sheep-stall-craft"><CraftBatch pieces={pieces} /><StallHayRack position={[0, 0.03, -0.19]} width={0.47} /><StallWaterPail position={[0.2, 0.09, 0.18]} /></group>;
}

export function CowStallCraft() {
  const pieces = useMemo<CraftPiece[]>(() => {
    const result: CraftPiece[] = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 22; i++) {
        const x = -0.86 + i * 0.082;
        if (side < 0 || x < -0.64 || x > 0.23) result.push({ position: [x, 0.62, side * 0.448], scale: [0.011, 0.89, 0.012], color: '#744b3b' });
      }
      for (const z of [-0.47, 0.47]) result.push(beam([side * 0.965, 1.1, z], [side * 0.965, 1.435, 0], 0.035, trim));
      for (let i = 0; i < 5; i++) result.push({ position: [side * 0.92, 0.12, -0.36 + i * 0.18], scale: [0.012, 0.06, 0.012], color: '#b0aa97' });
    }
    // Sliding rail, hanging straps, plank seams and fitted Z braces.
    for (const side of [-1, 1]) {
      result.push({ position: [0.947, 1.2, side * 0.146], scale: [0.028, 0.265, 0.025], color: trim });
      result.push({ position: [0.947, 1.2 + side * 0.12, 0], scale: [0.028, 0.025, 0.31], color: trim });
      result.push({ position: [0.953, 1.2 + side * 0.065, -0.06], scale: [0.012, 0.014, 0.12], color: iron });
    }
    result.push({ position: [-0.2, 0.94, 0.512], scale: [1.13, 0.025, 0.025], color: iron });
    for (const x of [-0.45, 0.02]) {
      for (const side of [-1, 1]) {
        result.push({ position: [x + side * 0.11, 0.88, 0.51], scale: [0.018, 0.11, 0.018], color: iron });
        result.push({ position: [x, 0.54 + side * 0.285, 0.504], scale: [0.305, 0.024, 0.025], color: trim });
      }
      for (const offset of [-0.1, -0.033, 0.033, 0.1]) result.push({ position: [x + offset, 0.54, 0.491], scale: [0.008, 0.65, 0.012], color: '#a77a51' });
      result.push(beam([x - 0.14, 0.27, 0.511], [x + 0.14, 0.81, 0.511], 0.023, trim));
      result.push({ position: [x + 0.1, 0.54, 0.524], scale: [0.012, 0.075, 0.022], color: iron });
    }
    return result;
  }, []);
  const wheels = useMemo<CraftPiece[]>(() => [-0.56, -0.34, -0.09, 0.13].map(x => ({ position: [x, 0.945, 0.53], scale: [0.025, 0.025, 0.012], rotation: [Math.PI / 2, 0, 0], color: '#747970' })), []);
  const canRings = useMemo<CraftPiece[]>(() => [0.48, 0.64].flatMap((x, i) => [0.075, 0.245].map(y => ({ position: [x, y, i ? 0.6 : 0.62], scale: [0.076, 0.076, 0.076], rotation: [Math.PI / 2, 0, 0], color: '#87938f' }))), []);
  return <group name="cow-stall-craft"><CraftBatch pieces={pieces} /><CraftBatch pieces={wheels} shape="cylinder" /><CraftBatch pieces={canRings} shape="torus" />
    <StallHayRack position={[0.56, 0.07, 0.48]} width={0.52} />
  </group>;
}
