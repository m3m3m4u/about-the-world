'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CraftBatch, CraftPiece, FarmWindow } from './FarmCraftDetails3D';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';

type Vec3 = [number, number, number];
const stone = '#dad7c8', wood = '#8c6b4b', iron = '#69776a';
function beam(a: Vec3, b: Vec3, width: number, color = iron): CraftPiece {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
  const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize()));
  return { position: start.add(end).multiplyScalar(0.5).toArray() as Vec3, scale: [width, delta.length(), width], rotation: [rotation.x, rotation.y, rotation.z], color };
}
function roofFrustum(bx: number, bz: number, tx: number, tz: number, bottom: number, top: number) {
  const points = [-bx, bottom, -bz, bx, bottom, -bz, bx, bottom, bz, -bx, bottom, bz, -tx, top, -tz, tx, top, -tz, tx, top, tz, -tx, top, tz];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex([0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0, 4, 7, 6, 4, 6, 5]);
  geometry.computeVertexNormals(); return geometry;
}
const mansardLower = roofFrustum(0.97, 0.9, 0.71, 0.66, 1.14, 1.56);
const mansardUpper = roofFrustum(0.71, 0.66, 0.025, 0.025, 1.56, 1.84);
const slate = new THREE.MeshStandardMaterial({ color: '#424d61', roughness: 0.9 });

export function ManorCraft() {
  const masonry = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [
      { position: [0, 1.105, 0], scale: [1.85, 0.065, 1.71], color: stone },
      { position: [0, 0.19, 0], scale: [1.8, 0.035, 1.66], color: '#b6b7a8' },
      { position: [0, 0.82, 0.91], scale: [0.72, 0.065, 0.28], color: stone },
      { position: [0, 0.42, 0.832], scale: [0.27, 0.56, 0.035], color: '#3e5b69' },
      { position: [0, 0.97, 0.831], scale: [0.22, 0.24, 0.025], color: '#829f96' },
      { position: [0, 0.745, 0.93], scale: [0.66, 0.045, 0.29], color: '#b5a68e' },
      { position: [0, 0.11, 0.988], scale: [0.64, 0.047, 0.174], color: '#c4b8a2' },
      { position: [0, 0.742, 0.861], scale: [0.07, 0.042, 0.038], color: '#b99e72' },
    ];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let row = 0; row < 8; row++) pieces.push({ position: [sx * 0.86, 0.18 + row * 0.12, sz * 0.79], scale: row % 2 ? [0.13, 0.095, 0.085] : [0.085, 0.095, 0.13], color: row % 2 ? stone : '#cfcebc' });
    for (const x of [-0.29, -0.22, 0.22, 0.29]) for (const y of [0.16, 0.77]) pieces.push({ position: [x, y, 0.91], scale: [0.075, 0.045, 0.075], color: stone });
    for (const y of [0.875, 1.08]) {
      pieces.push({ position: [0, y, 1.035], scale: [0.71, 0.02, 0.02], color: iron });
      for (const side of [-1, 1]) pieces.push({ position: [side * 0.345, y, 0.945], scale: [0.02, 0.02, 0.18], color: iron });
    }
    for (let i = 0; i < 11; i++) pieces.push({ position: [-0.33 + i * 0.066, 0.975, 1.035], scale: [0.011, 0.2, 0.011], color: iron });
    for (const side of [-1, 1]) for (const z of [0.88, 0.97]) pieces.push({ position: [side * 0.345, 0.975, z], scale: [0.011, 0.2, 0.011], color: iron });
    for (const x of [-0.15, 0.15]) pieces.push({ position: [x, 0.42, 0.86], scale: [0.025, 0.59, 0.03], color: stone });
    pieces.push({ position: [0, 0.72, 0.86], scale: [0.34, 0.035, 0.04], color: stone });
    pieces.push({ position: [0.085, 0.43, 0.861], scale: [0.014, 0.07, 0.018], color: iron });
    for (const x of [-0.055, 0.055]) for (const y of [0.335, 0.536]) {
      pieces.push({ position: [x, y, 0.855], scale: [0.093, 0.167, 0.015], color: '#56737e' });
    }
    for (const x of [-0.57, 0.57]) {
      pieces.push({ position: [x, 0.248, 0.86], scale: [0.32, 0.045, 0.088], color: stone });
      pieces.push({ position: [x, 0.76, 0.854], scale: [0.32, 0.035, 0.072], color: stone });
    }
    for (const x of [-0.52, 0.52]) {
      pieces.push({ position: [x, 1.7, -0.2], scale: [0.205, 0.029, 0.205], color: '#677769' });
      pieces.push({ position: [x, 2.13, -0.2], scale: [0.21, 0.04, 0.21], color: '#73796c' });
      pieces.push({ position: [x, 2.153, -0.2], scale: [0.105, 0.008, 0.105], color: '#3f473d' });
    }
    return pieces;
  }, []);
  const columns = useMemo<CraftPiece[]>(() => [-0.29, -0.22, 0.22, 0.29].map(x => ({ position: [x, 0.47, 0.91], scale: [0.026, 0.61, 0.026], color: stone })), []);
  const tiles = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [];
    for (const [bx, bz, tx, tz, bottom, top, rows] of [[0.97, 0.9, 0.71, 0.66, 1.14, 1.56, 4], [0.71, 0.66, 0.025, 0.025, 1.56, 1.84, 4]]) for (let face = 0; face < 4; face++) {
      const angle = face * Math.PI / 2, alongBottom = face % 2 ? bz : bx, alongTop = face % 2 ? tz : tx, extentBottom = face % 2 ? bx : bz, extentTop = face % 2 ? tx : tz;
      const slope = Math.atan2(top - bottom, extentBottom - extentTop), length = Math.hypot(top - bottom, extentBottom - extentTop);
      for (let row = 0; row < rows; row++) {
        const t = (row + 0.5) / rows, half = alongBottom + (alongTop - alongBottom) * t, extent = extentBottom + (extentTop - extentBottom) * t + Math.sin(slope) * 0.012, columns = Math.ceil(half * 2 / 0.15);
        for (let col = 0; col < columns; col++) {
          const x = half * 2 * ((col + 0.5) / columns - 0.5);
          pieces.push({ position: [x * Math.cos(angle) + extent * Math.sin(angle), bottom + (top - bottom) * t + Math.cos(slope) * 0.012, extent * Math.cos(angle) - x * Math.sin(angle)], rotation: [slope, angle, 0], rotationOrder: 'YXZ', scale: [half * 2 / columns * 0.96, 0.012, length / rows * 0.95], color: (row * 3 + col * 2 + face) % 5 < 3 ? '#536077' : '#47546b' });
        }
      }
    }
    return pieces;
  }, []);
  return <group name="manor-craft">
    <mesh receiveShadow position={[0, 0.06, 0]}><boxGeometry args={[1.94, 0.12, 1.88]} /><FarmSurfaceMaterial surface="stone" color="#8d9586" roughness={0.95} /></mesh>
    <mesh castShadow receiveShadow position={[0, 0.62, 0]}><boxGeometry args={[1.76, 1, 1.62]} /><FarmSurfaceMaterial surface="plaster" color="#d9c8a9" roughness={0.9} /></mesh>
    <CraftBatch pieces={masonry} /><CraftBatch pieces={columns} shape="cylinder" /><CraftBatch pieces={tiles} />
    {[mansardLower, mansardUpper].map((geometry, i) => <mesh key={i} geometry={geometry} material={slate} castShadow dispose={null} />)}
    {[-1, 1].map(side => <group key={side}>
      <mesh receiveShadow position={[0, 0.05, side * 0.98]}><boxGeometry args={[0.72, 0.1, 0.24]} /><FarmSurfaceMaterial surface="stone" color="#aaa996" roughness={0.9} /></mesh>
      {[-0.56, 0.56].map(x => [0.42, 0.94].map(y => <FarmWindow key={`${x}-${y}`} position={[x, y, side * 0.822]} rotation={[0, side > 0 ? 0 : Math.PI, 0]} width={0.19} height={0.27} />))}
      {[-0.38, 0.38].map(z => [0.42, 0.94].map(y => <FarmWindow key={`${z}-${y}`} position={[side * 0.893, y, z]} rotation={[0, side * Math.PI / 2, 0]} width={0.19} height={0.27} />))}
      {[-0.44, 0.44].map(x => <group key={x} position={[x, 1.36, side * 0.8]} rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
        <mesh castShadow><boxGeometry args={[0.22, 0.22, 0.18]} /><meshStandardMaterial color={stone} roughness={0.9} /></mesh>
        <mesh position={[0, 0.17, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.18, 0.13, 4]} /><meshStandardMaterial color="#47546b" roughness={0.9} /></mesh>
        <FarmWindow position={[0, 0, 0.095]} width={0.105} height={0.14} shutterColor="#52717c" />
      </group>)}
      <mesh position={[side * 0.52, 1.85, -0.2]} castShadow><boxGeometry args={[0.16, 0.52, 0.16]} /><FarmSurfaceMaterial surface="stone" color="#936b53" roughness={0.9} /></mesh>
    </group>)}
    <FarmWindow position={[0, 0.44, -0.823]} rotation={[0, Math.PI, 0]} width={0.3} height={0.55} />
  </group>;
}

const rotorRing = new THREE.TorusGeometry(0.405, 0.009, 5, 40);
export function WindPumpRotor() {
  const blades = useMemo<CraftPiece[]>(() => Array.from({ length: 12 }, (_, i) => {
    const angle = i * Math.PI / 6;
    const x = Math.cos(angle), y = Math.sin(angle);
    const rotation: Vec3 = [0, 0.28, angle];
    return [
      { position: [x * 0.262, y * 0.262, 0.026], rotation, rotationOrder: 'ZYX', scale: [0.226, 0.076, 0.012], color: i % 2 ? '#e5d7ba' : '#d1c7b1' },
      { position: [x * 0.367, y * 0.367, -0.004], rotation, rotationOrder: 'ZYX', scale: [0.045, 0.078, 0.013], color: '#a65742' },
    ] satisfies CraftPiece[];
  }).flat(), []);
  const spokes = useMemo<CraftPiece[]>(() => Array.from({ length: 12 }, (_, i) => beam([0, 0, 0], [Math.cos(i * Math.PI / 6) * 0.405, Math.sin(i * Math.PI / 6) * 0.405, 0], 0.009)), []);
  const ring = useMemo<CraftPiece[]>(() => [{ position: [0, 0, 0], scale: [1, 1, 1], color: iron }], []);
  const hub = useMemo<CraftPiece[]>(() => [{ position: [0, 0, 0.015], rotation: [Math.PI / 2, 0, 0], scale: [0.055, 0.11, 0.055], color: '#8d9b86' }], []);
  return <group name="windpump-rotor"><CraftBatch pieces={blades} /><CraftBatch pieces={spokes} /><CraftBatch pieces={ring} geometry={rotorRing} /><CraftBatch pieces={hub} shape="cylinder" /></group>;
}
const deliveryPipe = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.2, 0), new THREE.Vector3(0.12, 0.2, 0.18), new THREE.Vector3(0.18, 0.2, 0.31), new THREE.Vector3(0.18, 0.16, 0.38)]), 16, 0.012, 6, false);
export function WindPumpCraft() {
  const structure = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [];
    const extent = (y: number) => 0.26 - (y - 0.04) / 1.76 * 0.16;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      pieces.push(beam([sx * 0.26, 0.04, sz * 0.26], [sx * 0.1, 1.8, sz * 0.1], 0.028));
      pieces.push({ position: [sx * 0.26, 0.05, sz * 0.26], scale: [0.09, 0.035, 0.09], color: '#979f8e' });
    }
    for (const y of [0.4, 0.9, 1.4]) for (const side of [-1, 1]) {
      const e = extent(y);
      pieces.push(beam([-e, y, side * e], [e, y, side * e], 0.02));
      pieces.push(beam([side * e, y, -e], [side * e, y, e], 0.02));
      if (y < 1.4) {
        const next = extent(y + 0.5);
        pieces.push(beam([-e, y, side * (e + 0.012)], [next, y + 0.5, side * (next + 0.012)], 0.014));
        pieces.push(beam([e, y, side * (e + 0.028)], [-next, y + 0.5, side * (next + 0.028)], 0.014));
        pieces.push(beam([side * e, y, -e], [side * next, y + 0.5, next], 0.014));
      }
    }
    for (const x of [-0.055, 0.055]) pieces.push(beam([x, 0.17, -extent(0.17) - 0.04], [x, 1.7, -extent(1.7) - 0.04], 0.012));
    for (let i = 0; i < 11; i++) { const y = 0.2 + i * 0.14; pieces.push({ position: [0, y, -extent(y) - 0.04], scale: [0.11, 0.013, 0.013], color: iron }); }
    pieces.push({ position: [0.18, 0.035, 0.4], scale: [0.34, 0.03, 0.2], color: '#989d8b' });
    pieces.push({ position: [0.18, 0.0575, 0.4], scale: [0.32, 0.015, 0.18], color: '#7d8e86' });
    for (const side of [-1, 1]) {
      pieces.push({ position: [0.18 + side * 0.153, 0.12, 0.4], scale: [0.014, 0.14, 0.18], color: '#8c9d94' });
      pieces.push({ position: [0.18, 0.12, 0.4 + side * 0.083], scale: [0.292, 0.14, 0.014], color: '#9aa99b' });
      pieces.push({ position: [0.18, 0.183, 0.4 + side * 0.083], scale: [0.317, 0.018, 0.021], color: '#617b74' });
    }
    pieces.push(beam([0, 1.88, -0.05], [0, 1.9, -0.5], 0.024));
    pieces.push({ position: [0, 1.9, -0.48], scale: [0.018, 0.19, 0.24], color: '#a65742' });
    return pieces;
  }, []);
  const pipe = useMemo<CraftPiece[]>(() => [{ position: [0, 0, 0], scale: [1, 1, 1], color: iron }], []);
  return <group name="windpump-craft"><CraftBatch pieces={structure} /><CraftBatch pieces={pipe} geometry={deliveryPipe} />
    <mesh position={[0, 0.02, 0]} receiveShadow><cylinderGeometry args={[0.45, 0.48, 0.04, 16]} /><FarmSurfaceMaterial surface="stone" color="#929b8c" roughness={0.95} /></mesh>
    <mesh position={[0, 0.92, 0]}><cylinderGeometry args={[0.012, 0.012, 1.76, 8]} /><meshStandardMaterial color="#a7b19c" roughness={0.65} /></mesh>
    <mesh position={[0, 1.84, 0]}><boxGeometry args={[0.15, 0.16, 0.17]} /><meshStandardMaterial color={iron} roughness={0.7} /></mesh>
    <mesh position={[0, 1.9, 0.1]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.025, 0.025, 0.22, 10]} /><meshStandardMaterial color={iron} roughness={0.65} /></mesh>
    <mesh position={[0.18, 0.151, 0.4]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.29, 0.146]} /><meshStandardMaterial color="#578c97" roughness={0.35} /></mesh>
  </group>;
}

const entrance = new THREE.Shape();
entrance.moveTo(-0.035, -0.045); entrance.lineTo(0.035, -0.045); entrance.lineTo(0.035, 0.005); entrance.absarc(0, 0.005, 0.035, 0, Math.PI, false); entrance.closePath();
const dovecoteEntrance = new THREE.ShapeGeometry(entrance, 12);
const dovecoteDoorFinish = new THREE.MeshStandardMaterial({ color: '#343f32', roughness: 1 });
export function DovecoteCraft() {
  const woodwork = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [];
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      pieces.push({ position: [Math.sin(a) * 0.28, 1.202, Math.cos(a) * 0.28], rotation: [0, a, 0], scale: [0.14, 0.018, 0.11], color: wood });
      pieces.push(beam([0, 0.9, 0], [Math.sin(a) * 0.16, 1.07, Math.cos(a) * 0.16], 0.025, wood));
    }
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + Math.PI / 8;
      pieces.push(beam([Math.sin(a) * 0.28, 1.08, Math.cos(a) * 0.28], [Math.sin(a) * 0.263, 1.42, Math.cos(a) * 0.263], 0.009, '#c0bc9f'));
      pieces.push(beam([0, 1.683, 0], [Math.sin(a) * 0.35, 1.403, Math.cos(a) * 0.35], 0.008, '#ad8060'));
    }
    for (const side of [-1, 1]) for (const dx of [-0.007, 0.007]) pieces.push({ position: [side * 0.04 + dx, 1.218, side * 0.29], scale: [0.005, 0.016, 0.021], color: '#8e8a71' });
    pieces.push({ position: [0, 0.04, 0], scale: [0.17, 0.08, 0.17], color: '#949c88' });
    return pieces;
  }, []);
  const birds = useMemo<CraftPiece[]>(() => [-1, 1].flatMap<CraftPiece>(side => [
    { position: [side * 0.04, 1.248, side * 0.29], scale: [0.024, 0.022, 0.039], color: '#cecfbb' },
    { position: [side * 0.04, 1.28, side * 0.31], scale: [0.015, 0.017, 0.015], color: '#dedecb' },
    { position: [side * 0.04, 1.279, side * 0.327], scale: [0.01, 0.006, 0.009], color: '#9a906f' },
    { position: [side * 0.04, 1.245, side * 0.25], scale: [0.02, 0.009, 0.031], color: '#9da791' },
    { position: [side * 0.04 - 0.018, 1.25, side * 0.286], scale: [0.011, 0.016, 0.028], color: '#b3bca7' },
    { position: [side * 0.04 + 0.018, 1.25, side * 0.286], scale: [0.011, 0.016, 0.028], color: '#b3bca7' },
    { position: [side * 0.04 - 0.011, 1.285, side * 0.318], scale: [0.003, 0.003, 0.003], color: '#454f3e' },
    { position: [side * 0.04 + 0.011, 1.285, side * 0.318], scale: [0.003, 0.003, 0.003], color: '#454f3e' },
  ]), []);
  return <group name="dovecote-craft"><CraftBatch pieces={woodwork} /><CraftBatch pieces={birds} shape="round" />
    <mesh position={[0, 0.55, 0]} castShadow><cylinderGeometry args={[0.04, 0.055, 1.1, 10]} /><FarmSurfaceMaterial surface="wood" color="#795c3d" roughness={0.9} /></mesh>
    <mesh position={[0, 1.25, 0]} rotation={[0, Math.PI / 8, 0]} castShadow><cylinderGeometry args={[0.26, 0.28, 0.38, 8]} /><meshStandardMaterial color="#dddcc8" roughness={0.9} /></mesh>
    <mesh position={[0, 1.54, 0]} rotation={[0, Math.PI / 8, 0]} castShadow><coneGeometry args={[0.35, 0.28, 8]} /><FarmSurfaceMaterial surface="roof" color="#925f4a" roughness={0.9} /></mesh>
    {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map(angle => <mesh key={angle} geometry={dovecoteEntrance} material={dovecoteDoorFinish} position={[Math.sin(angle) * 0.253, 1.26, Math.cos(angle) * 0.253]} rotation={[0, angle, 0]} dispose={null} />)}
  </group>;
}
