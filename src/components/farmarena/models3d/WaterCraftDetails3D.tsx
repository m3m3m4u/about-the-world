'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CraftBatch, CraftPiece } from './FarmCraftDetails3D';

type Vec3 = [number, number, number];
const wood = '#9a805b', iron = '#626d5a';
function beam(a: Vec3, b: Vec3, width: number, color = wood): CraftPiece {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
  const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize()));
  return { position: start.add(end).multiplyScalar(0.5).toArray() as Vec3, scale: [width, delta.length(), width], rotation: [rotation.x, rotation.y, rotation.z], color };
}
const joistOutline = new THREE.Shape();
for (let i = 0; i <= 16; i++) { const z = -0.52 + i / 16 * 1.04, y = 0.19 + Math.cos(z / 0.52 * Math.PI / 2) * 0.018; if (i === 0) joistOutline.moveTo(z, y); else joistOutline.lineTo(z, y); }
for (let i = 16; i >= 0; i--) { const z = -0.52 + i / 16 * 1.04; joistOutline.lineTo(z, 0.1 + Math.cos(z / 0.52 * Math.PI / 2) * 0.018); }
joistOutline.closePath();
const archedJoist = new THREE.ExtrudeGeometry(joistOutline, { depth: 0.065, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 });
archedJoist.translate(0, 0, -0.0325); archedJoist.rotateY(Math.PI / 2);
export function BridgeCraftDetails() {
  const braces = useMemo<CraftPiece[]>(() => [-1, 1].flatMap(side => [-1, 1].flatMap(end => {
    const z = end * 0.43;
    return [beam([side * 0.38, 0.345, z], [side * 0.38, 0.475, 0], 0.016), beam([side * 0.402, 0.475, z], [side * 0.402, 0.345, 0], 0.016)];
  })), []);
  const bolts = useMemo<CraftPiece[]>(() => [-1, 1].flatMap(side => [-0.43, 0, 0.43].flatMap(z => [0.34, 0.48].map<CraftPiece>(y => ({ position: [side * 0.411, y, z], rotation: [0, 0, Math.PI / 2], scale: [0.008, 0.008, 0.008], color: iron })))), []);
  const joists = useMemo<CraftPiece[]>(() => [-1, 1].map<CraftPiece>(side => ({ position: [side * 0.32, 0, 0], scale: [1, 1, 1], color: '#775b3e' })), []);
  return <group name="bridge-craft-details"><CraftBatch pieces={braces} /><CraftBatch pieces={bolts} shape="cylinder" /><CraftBatch pieces={joists} geometry={archedJoist} /></group>;
}

const netVertices: number[] = [];
for (const side of [-1, 1]) {
  for (let i = 0; i <= 8; i++) {
    const v = -0.32 + i * 0.08;
    netVertices.push(side * 0.332, -0.045, v, side * 0.332, 0.235, v, v, -0.045, side * 0.332, v, 0.235, side * 0.332);
  }
  for (const y of [-0.04, 0.03, 0.1, 0.17, 0.235]) netVertices.push(side * 0.332, y, -0.32, side * 0.332, y, 0.32, -0.32, y, side * 0.332, 0.32, y, side * 0.332);
}
const netGeometry = new THREE.BufferGeometry(); netGeometry.setAttribute('position', new THREE.Float32BufferAttribute(netVertices, 3));
const netFinish = new THREE.LineBasicMaterial({ color: '#657365' });
const ropeLoop = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.33, 0.235, -0.33), new THREE.Vector3(0.33, 0.235, -0.33), new THREE.Vector3(0.33, 0.235, 0.33), new THREE.Vector3(-0.33, 0.235, 0.33)], true, 'catmullrom', 0.05), 48, 0.005, 4, true);
const feedPail = new THREE.CylinderGeometry(0.055, 0.045, 0.11, 16, 1, true);
const pailFinish = new THREE.MeshStandardMaterial({ color: '#7e8d79', roughness: 0.75, side: THREE.DoubleSide });
const pailHandle = new THREE.TorusGeometry(0.05, 0.004, 5, 16, Math.PI);
const ropeFinish = new THREE.MeshStandardMaterial({ color: '#b2a17b', roughness: 0.9 });
export function FishFarmCraftDetails() {
  const boards = useMemo<CraftPiece[]>(() => [-1, 1].flatMap(side => [
    ...Array.from({ length: 12 }, (_, i): CraftPiece => ({ position: [side * 0.38, 0.154, -0.39 + i * 0.071], scale: [0.105, 0.014, 0.065], color: i % 3 ? wood : '#ac9066' })),
    ...Array.from({ length: 9 }, (_, i): CraftPiece => ({ position: [-0.288 + i * 0.072, 0.154, side * 0.38], scale: [0.066, 0.014, 0.105], color: i % 3 ? wood : '#ac9066' })),
  ]), []);
  const floats = useMemo<CraftPiece[]>(() => [-1, 1].map<CraftPiece>(side => ({ position: [side * 0.38, 0.062, 0], rotation: [Math.PI / 2, 0, 0], scale: [0.04, 0.52, 0.04], color: '#687a69' })), []);
  const handle = useMemo<CraftPiece[]>(() => [{ position: [-0.38, 0.275, -0.24], scale: [1, 1, 1], color: iron }], []);
  const lifeRing = useMemo<CraftPiece[]>(() => [{ position: [0.434, 0.235, 0.13], rotation: [0, Math.PI / 2, 0], scale: [0.055, 0.055, 0.055], color: '#d3c6a4' }], []);
  return <group name="fishfarm-craft-details"><CraftBatch pieces={boards} /><CraftBatch pieces={floats} shape="cylinder" /><CraftBatch pieces={handle} geometry={pailHandle} /><CraftBatch pieces={lifeRing} shape="torus" /><lineSegments geometry={netGeometry} material={netFinish} dispose={null} />
    <mesh geometry={ropeLoop} material={ropeFinish} dispose={null} />
    <mesh geometry={feedPail} material={pailFinish} position={[-0.38, 0.22, -0.24]} dispose={null} />
    <mesh position={[-0.38, 0.266, -0.24]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.052, 16]} /><meshStandardMaterial color="#b8a470" roughness={1} /></mesh>
  </group>;
}

const dorsal = new THREE.BufferGeometry();
dorsal.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.009, 0.02, 0, 0.034, -0.007, 0, 0.009, -0.026], 3)); dorsal.computeVertexNormals();
const finFinish = new THREE.MeshStandardMaterial({ color: '#657c6b', side: THREE.DoubleSide, roughness: 0.7 });
const tailOutline = new THREE.Shape();
tailOutline.moveTo(0, 0); tailOutline.lineTo(0.038, 0.023); tailOutline.lineTo(0.028, 0); tailOutline.lineTo(0.038, -0.023); tailOutline.closePath();
const fishTail = new THREE.ExtrudeGeometry(tailOutline, { depth: 0.003, bevelEnabled: false });
fishTail.translate(0, 0, -0.0015); fishTail.rotateY(Math.PI / 2);
export function PondFishTail() { return <mesh geometry={fishTail} material={finFinish} dispose={null} />; }
export function PondFishAnatomy() {
  const pieces = useMemo<CraftPiece[]>(() => [-1, 1].flatMap<CraftPiece>(side => [
    { position: [side * 0.0215, 0.006, 0.041], scale: [0.004, 0.004, 0.004], color: '#3d4d3e' },
    { position: [side * 0.029, -0.004, -0.01], rotation: [0, side * -0.4, 0], scale: [0.017, 0.003, 0.013], color: '#748776' },
    { position: [side * 0.025, 0, 0.023], scale: [0.002, 0.009, 0.003], color: '#6c7b69' },
  ]), []);
  return <group><CraftBatch pieces={pieces} shape="round" /><mesh geometry={dorsal} material={finFinish} dispose={null} /></group>;
}
