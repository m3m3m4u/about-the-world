'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CraftBatch, CraftPiece, FarmWindow, GrainSack } from './FarmCraftDetails3D';

type Vec3 = [number, number, number];
const timber = '#98714e', darkWood = '#62452e', iron = '#535e55', frame = '#47614d';
function beam(a: Vec3, b: Vec3, width: number, color = timber): CraftPiece {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
  const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize()));
  return { position: start.add(end).multiplyScalar(0.5).toArray() as Vec3, scale: [width, delta.length(), width], rotation: [rotation.x, rotation.y, rotation.z], color };
}

export function TractorShedCraft() {
  const pieces = useMemo<CraftPiece[]>(() => {
    const parts: CraftPiece[] = [];
    for (const side of [-1, 1]) {
      const headerY = side > 0 ? 0.865 : 0.76;
      parts.push({ position: [0, headerY, side * 0.38], scale: [1.84, 0.07, 0.075], color: timber });
      for (const x of (side > 0 ? [-0.86, 0.86] : [-0.86, 0, 0.86])) {
        parts.push(beam([x, headerY - 0.17, side * 0.38], [x + (x > 0 ? -0.14 : 0.14), headerY - 0.01, side * 0.38], 0.04));
        parts.push({ position: [x, 0.085, side * 0.38], scale: [0.105, 0.05, 0.105], color: '#929487' });
      }
    }
    for (let i = 0; i < 19; i++) parts.push({ position: [-0.855 + i * 0.095, 0.44, -0.426], scale: [0.009, 0.71, 0.014], color: timber });
    // Rafters are visible beneath the open roof.
    for (const x of [-0.72, -0.36, 0.36, 0.72]) {
      parts.push({ position: [x, 0.837, 0], scale: [0.036, 0.043, 0.96], rotation: [-0.14, 0, 0], color: darkWood });
    }
    // Roll-formed seams and folded drip edges are integrated into the same box batch.
    for (let i = 0; i < 17; i++) {
      parts.push({ position: [(i - 8) * 0.116, 0.902, 0], scale: [0.022, 0.021, 1.026], rotation: [-0.14, 0, 0], color: i % 4 === 0 ? '#859ba1' : '#697e85' });
    }
    for (const side of [-1, 1]) {
      parts.push({ position: [0, 0.878 + 0.071 * side, 0.504 * side], scale: [1.985, 0.043, 0.026], color: '#455d64' });
    }
    parts.push({ position: [-0.55, 0.26, -0.222], scale: [0.55, 0.035, 0.19], color: timber });
    for (const x of [-0.71, -0.47]) {
      parts.push({ position: [x, 0.19, -0.233], scale: [0.21, 0.07, 0.014], color: '#6c4e34' });
      parts.push({ position: [x, 0.19, -0.219], scale: [0.06, 0.012, 0.015], color: iron });
    }
    return parts;
  }, []);
  return <group name="tractor-shed-craft"><CraftBatch pieces={pieces} /></group>;
}

export function TractorCraft() {
  const pieces = useMemo<CraftPiece[]>(() => {
    const parts: CraftPiece[] = [
      { position: [-0.16, 0.46, 0], scale: [0.16, 0.045, 0.2], color: '#393b32' },
      { position: [-0.245, 0.52, 0], scale: [0.035, 0.15, 0.2], color: '#393b32' },
      { position: [-0.14, 0.665, 0], scale: [0.38, 0.035, 0.42], color: '#994738' },
      { position: [0.22, 0.665, 0.16], scale: [0.06, 0.012, 0.045], rotation: [0, 0, -0.15], color: iron },
    ];
    for (const side of [-1, 1]) {
      parts.push({ position: [-0.28, 0.555, side * 0.17], scale: [0.024, 0.22, 0.024], color: iron });
      parts.push({ position: [-0.16, 0.435, side * 0.235], scale: [0.36, 0.025, 0.13], color: '#a54d3d' });
      parts.push({ position: [-0.03, 0.22, side * 0.235], scale: [0.18, 0.025, 0.095], color: iron });
      parts.push({ position: [-0.07, 0.29, side * 0.215], scale: [0.16, 0.025, 0.08], color: iron });
      for (const x of [0.08, 0.14, 0.2, 0.26]) parts.push({ position: [x, 0.3, side * 0.214], scale: [0.012, 0.095, 0.008], color: '#683c2f' });
    }
    // Fine grille bars sit in front of the recessed radiator.
    for (let i = 0; i < 9; i++) parts.push({ position: [0.438, 0.26, -0.12 + i * 0.03], scale: [0.009, 0.16, 0.009], color: '#879187' });
    return parts;
  }, []);
  const treads = useMemo<CraftPiece[]>(() => {
    const parts: CraftPiece[] = [];
    for (const side of [-1, 1]) for (const rear of [false, true]) {
      const radius = rear ? 0.22 : 0.14, x = rear ? -0.16 : 0.3, z = side * (rear ? 0.26 : 0.23), count = rear ? 18 : 14;
      for (let i = 0; i < count; i++) {
        const angle = i * Math.PI * 2 / count;
        parts.push({ position: [x + Math.sin(angle) * radius, radius + Math.cos(angle) * radius, z], scale: [rear ? 0.045 : 0.032, 0.014, rear ? 0.105 : 0.085], rotation: [0, 0, -angle], color: '#30342e' });
      }
    }
    return parts;
  }, []);
  const bolts = useMemo<CraftPiece[]>(() => {
    const parts: CraftPiece[] = [];
    for (const side of [-1, 1]) for (const rear of [false, true]) {
      const radius = rear ? 0.22 : 0.14, x = rear ? -0.16 : 0.3, z = side * (rear ? 0.315 : 0.276);
      for (let i = 0; i < 6; i++) parts.push({ position: [x + Math.sin(i * Math.PI / 3) * radius * 0.3, radius + Math.cos(i * Math.PI / 3) * radius * 0.3, z], rotation: [Math.PI / 2, 0, 0], scale: [0.008, 0.009, 0.008], color: '#979f90' });
    }
    return parts;
  }, []);
  const steering = useMemo<CraftPiece[]>(() => [{ position: [0, 0.08, 0], rotation: [Math.PI / 2, 0, 0], scale: [0.062, 0.062, 0.062], color: iron }], []);
  const spokes = useMemo<CraftPiece[]>(() => [beam([0, 0.08, 0], [0.06, 0.08, 0], 0.008, iron), beam([0, 0.08, 0], [-0.03, 0.08, 0.052], 0.008, iron), beam([0, 0.08, 0], [-0.03, 0.08, -0.052], 0.008, iron)], []);
  return <group name="tractor-craft"><CraftBatch pieces={pieces} /><CraftBatch pieces={treads} /><CraftBatch pieces={bolts} shape="cylinder" />
    <group position={[-0.04, 0.42, 0]} rotation={[0, 0, 0.35]}><CraftBatch pieces={steering} shape="torus" /><CraftBatch pieces={spokes} /></group>
  </group>;
}

// One glass mesh covers the walls, roof and swung-open door.
const glassVertices: number[] = [];
function glassQuad(a: Vec3, b: Vec3, c: Vec3, d: Vec3) { glassVertices.push(...a, ...b, ...c, ...a, ...c, ...d); }
const nurseryRidge = 1.43;
const nurseryEave = 0.98;
const nurseryHalfWidth = 0.81;
const doorWidth = 0.44;
const doorOpening = 0.47;
const doorPoint = (width: number, y: number): Vec3 => [-0.23 + width * Math.cos(doorOpening), y, 0.827 + width * Math.sin(doorOpening)];
const roofPoint = (side: number, slope: number, z: number): Vec3 => [side * nurseryHalfWidth * slope, nurseryRidge + (nurseryEave - nurseryRidge) * slope, z];
const ventEnds = [-0.26, 0.26] as const;
const ventHinge = 0.18;
const ventEdge = 0.59;
const ventOuter = (z: number): Vec3 => {
  const [x, y] = roofPoint(1, ventEdge, z);
  return [x - 0.02, y + 0.17, z];
};
function roofGlass(side: number, inside: number, outside: number, front: number, back: number) {
  glassQuad(roofPoint(side, inside, front), roofPoint(side, outside, front), roofPoint(side, outside, back), roofPoint(side, inside, back));
}
for (const side of [-1, 1]) {
  const x = side * nurseryHalfWidth;
  const z = side * nurseryHalfWidth;
  glassQuad([x, 0.33, -0.81], [x, nurseryEave, -0.81], [x, nurseryEave, 0.81], [x, 0.33, 0.81]);
  for (const [left, right] of (side > 0 ? [[-0.8, -0.23], [0.23, 0.8]] : [[-0.8, 0.8]])) {
    glassQuad([left, 0.33, z], [left, nurseryEave, z], [right, nurseryEave, z], [right, 0.33, z]);
  }
  glassVertices.push(-0.81, nurseryEave, z, 0.81, nurseryEave, z, 0, nurseryRidge, z);
}
roofGlass(-1, 0, 1, -0.81, 0.81);
roofGlass(1, 0, 1, -0.81, ventEnds[0]);
roofGlass(1, 0, 1, ventEnds[1], 0.81);
roofGlass(1, 0, ventHinge, ...ventEnds);
roofGlass(1, ventEdge, 1, ...ventEnds);
glassQuad(roofPoint(1, ventHinge, ventEnds[0]), ventOuter(ventEnds[0]), ventOuter(ventEnds[1]), roofPoint(1, ventHinge, ventEnds[1]));
glassQuad(doorPoint(0.02, 0.37), doorPoint(0.02, 0.95), doorPoint(doorWidth - 0.02, 0.95), doorPoint(doorWidth - 0.02, 0.37));

const greenhouseGlass = new THREE.BufferGeometry();
greenhouseGlass.setAttribute('position', new THREE.Float32BufferAttribute(glassVertices, 3));
greenhouseGlass.computeVertexNormals();
const glassFinish = new THREE.MeshStandardMaterial({ color: '#c6ddd5', transparent: true, opacity: 0.21, roughness: 0.22, side: THREE.DoubleSide, depthWrite: false });

export function GreenhouseCraft() {
  const structure = useMemo<CraftPiece[]>(() => {
    const parts: CraftPiece[] = [];
    for (const side of [-1, 1]) {
      for (const v of [-0.8, -0.4, 0, 0.4, 0.8]) {
        parts.push({ position: [side * 0.815, 0.65, v], scale: [0.025, 0.67, 0.025], color: frame });
        if (Math.abs(v) > 0.22 || side < 0) parts.push({ position: [v, 0.65, side * 0.815], scale: [0.025, 0.67, 0.025], color: frame });
      }
      for (const y of [0.335, 0.65, 0.985]) {
        parts.push({ position: [side * 0.815, y, 0], scale: [0.028, 0.022, 1.65], color: frame });
        for (const [left, right] of (side > 0 ? [[-0.815, -0.23], [0.23, 0.815]] : [[-0.815, 0.815]])) parts.push({ position: [(left + right) / 2, y, side * 0.815], scale: [right - left, 0.022, 0.028], color: frame });
      }
      for (const z of [-0.81, ...ventEnds, 0.81]) parts.push(beam(roofPoint(side, 1, z), roofPoint(side, 0, z), 0.028, frame));
      parts.push(beam([0, nurseryEave, side * 0.81], [0, nurseryRidge, side * 0.81], 0.019, frame));
      parts.push({ position: [side * 0.23, 0.655, 0.826], scale: [0.03, 0.66, 0.035], color: frame });
      for (const z of [-0.48, 0.48]) for (const x of [-0.67, -0.37]) parts.push({ position: [-side * x, 0.38, z], scale: [0.025, 0.12, 0.025], color: timber });
    }
    parts.push({ position: [0, nurseryEave, 0.815], scale: [0.49, 0.035, 0.035], color: frame });
    for (const y of [0.345, 0.65, 0.97]) parts.push(beam(doorPoint(0, y), doorPoint(doorWidth, y), 0.026, frame));
    parts.push(beam(doorPoint(doorWidth, 0.345), doorPoint(doorWidth, 0.97), 0.028, frame));
    parts.push({ position: doorPoint(doorWidth - 0.043, 0.65), scale: [0.018, 0.069, 0.026], color: iron });
    parts.push({ position: [0, 0.23, 0.895], scale: [0.54, 0.16, 0.16], color: '#969487' });
    parts.push({ position: [0, 0.12, 0.99], scale: [0.62, 0.08, 0.12], color: '#86867a' });
    parts.push({ position: [0, nurseryRidge, 0], scale: [0.055, 0.045, 1.69], color: frame });
    for (const portion of [ventHinge, ventEdge]) parts.push(beam(roofPoint(1, portion, ventEnds[0]), roofPoint(1, portion, ventEnds[1]), 0.021, frame));
    for (const z of ventEnds) parts.push(beam(roofPoint(1, ventHinge, z), ventOuter(z), 0.025, frame));
    parts.push(beam(ventOuter(ventEnds[0]), ventOuter(ventEnds[1]), 0.025, frame));
    parts.push(beam(roofPoint(1, ventEdge, -0.17), ventOuter(-0.17), 0.012, iron));
    parts.push(beam([-0.54, 0.53, -0.47], [-0.54, 0.89, -0.47], 0.018, timber));
    parts.push(beam([0.5, 0.53, 0.12], [0.5, 0.88, 0.12], 0.018, timber));
    parts.push(beam([-0.46, 0.52, 0.02], [-0.39, 0.57, 0.085], 0.018, '#6b8563'));
    return parts;
  }, []);
  const soil = useMemo<CraftPiece[]>(() => [-0.52, 0.52].flatMap(x => [-0.45, -0.15, 0.15, 0.45].map(z => ({ position: [x, 0.542, z], scale: [0.051, 0.008, 0.051], color: '#493f2f' }))), []);
  const leaves = useMemo<CraftPiece[]>(() => {
    const parts: CraftPiece[] = [];
    for (const x of [-0.52, 0.52]) for (const z of [-0.45, -0.15, 0.15, 0.45]) for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5;
      parts.push({ position: [x + Math.cos(angle) * 0.024, 0.575 + (i % 2) * 0.014, z + Math.sin(angle) * 0.024], scale: [0.035, 0.012, 0.017], rotation: [0, -angle, 0.3], color: i % 2 ? '#5c7c43' : '#6c894b' });
    }
    for (const [x, z] of [[-0.52, -0.45], [0.52, 0.15]]) {
      for (let i = 0; i < 8; i++) {
        const angle = i * 2.4;
        parts.push({ position: [x + Math.sin(angle) * 0.055, 0.62 + i * 0.027, z + Math.cos(angle) * 0.055], scale: [0.075, 0.018, 0.037], rotation: [0, angle, -0.34], color: i % 2 ? '#587a44' : '#7b9b55' });
      }
      for (const [dx, dz, y] of [[0.04, 0.04, 0.71], [-0.025, 0.065, 0.76], [0.045, -0.055, 0.8]]) {
        parts.push({ position: [x + dx, y, z + dz], scale: [0.028, 0.031, 0.028], color: '#bd5d3b' });
      }
    }
    return parts;
  }, []);
  const wateringHandle = useMemo<CraftPiece[]>(() => [{ position: [-0.53, 0.53, 0], scale: [0.043, 0.043, 0.043], rotation: [0, Math.PI / 2, 0], color: '#6b8563' }], []);
  return <group name="greenhouse-craft"><CraftBatch pieces={structure} /><CraftBatch pieces={soil} shape="cylinder" /><CraftBatch pieces={leaves} shape="round" /><CraftBatch pieces={wateringHandle} shape="torus" /><mesh geometry={greenhouseGlass} material={glassFinish} dispose={null} /></group>;
}

export function WindmillSails() {
  const { wood, cloth } = useMemo(() => {
    const wood: CraftPiece[] = [], cloth: CraftPiece[] = [];
    for (let blade = 0; blade < 4; blade++) {
      const angle = blade * Math.PI / 2;
      const turn = ([x, y, z]: Vec3): Vec3 => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle), z];
      wood.push(beam(turn([0, 0.02, 0.02]), turn([0, 1.04, 0.02]), 0.033, darkWood));
      wood.push(beam(turn([0.17, 0.27, 0.02]), turn([0.17, 1.04, 0.02]), 0.018, timber));
      for (let row = 0; row < 7; row++) {
        const y = 0.3 + row * 0.115;
        wood.push(beam(turn([-0.015, y, 0.034]), turn([0.18, y, 0.034]), 0.015, timber));
        if (row < 6) cloth.push({ position: turn([0.085, y + 0.057, 0.019]), scale: [0.145, 0.101, 0.009], rotation: [0, 0, angle], color: row % 2 ? '#e4dcca' : '#ede5d4' });
      }
      wood.push(beam(turn([0.01, 0.29, 0.047]), turn([0.158, 1.0, 0.047]), 0.005, '#b09a73'));
    }
    return { wood, cloth };
  }, []);
  return <group name="windmill-sail-craft"><CraftBatch pieces={wood} /><CraftBatch pieces={cloth} /></group>;
}

const millstoneShape = new THREE.Shape();
millstoneShape.absarc(0, 0, 0.22, 0, Math.PI * 2, false);
const millstoneHole = new THREE.Path();
millstoneHole.absarc(0, 0, 0.047, 0, Math.PI * 2, true);
millstoneShape.holes.push(millstoneHole);
const millstone = new THREE.ExtrudeGeometry(millstoneShape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 1, curveSegments: 20 });
millstone.translate(0, 0, -0.035);
const millMasonry: CraftPiece[] = [];
const millStoneColors = ['#a19a86', '#b2aa95', '#979485', '#aaa18d', '#a39c90'];
const millFaceAngle = Math.PI / 8;
for (let face = 0; face < 8; face++) {
  const angle = (2 * face + 1) * millFaceAngle;
  for (let row = 0; row < 3; row++) {
    const y = 0.177 + row * 0.112;
    const radius = 0.68 - (y - 0.1) / 1.56 * 0.22;
    const halfFace = radius * Math.sin(millFaceAngle);
    const blockWidth = 2 * halfFace / 3;
    const outward = radius * Math.cos(millFaceAngle) + 0.012;
    const offset = row % 2 * blockWidth * 0.5;
    for (let i = 0; i < (row % 2 ? 4 : 3); i++) {
      const left = Math.max(-halfFace, -halfFace + i * blockWidth - offset);
      const right = Math.min(halfFace, -halfFace + (i + 1) * blockWidth - offset);
      const x = (left + right) / 2;
      millMasonry.push({
        position: [x * Math.cos(angle) + outward * Math.sin(angle), y, outward * Math.cos(angle) - x * Math.sin(angle)],
        rotation: [0, angle, 0],
        scale: [right - left - 0.009, 0.104, 0.046],
        color: millStoneColors[(face * 3 + row + i * 2) % millStoneColors.length],
      });
    }
  }
}

export function WindmillCraft() {
  const parts = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [];
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4;
      for (const y of [1.15, 1.32]) pieces.push(beam([Math.cos(a) * 0.74, y, Math.sin(a) * 0.74], [Math.cos(b) * 0.74, y, Math.sin(b) * 0.74], 0.025, darkWood));
      pieces.push(beam([Math.cos(a) * 0.55, 0.81, Math.sin(a) * 0.55], [Math.cos(a) * 0.73, 1.02, Math.sin(a) * 0.73], 0.04));
    }
    for (const x of [-0.16, 0.16]) pieces.push({ position: [x, 0.34, 0.688], scale: [0.027, 0.57, 0.035], color: timber });
    pieces.push({ position: [0, 0.63, 0.688], scale: [0.35, 0.035, 0.04], color: timber });
    pieces.push({ position: [0.09, 0.34, 0.694], scale: [0.014, 0.055, 0.025], color: iron });
    for (const y of [0.19, 0.47]) pieces.push({ position: [-0.085, y, 0.69], scale: [0.14, 0.018, 0.02], color: iron });
    pieces.push({ position: [0, 0.095, 0.735], scale: [0.43, 0.055, 0.19], color: '#9a9989' });
    return pieces;
  }, []);
  return <group name="windmill-craft"><CraftBatch pieces={parts} /><CraftBatch pieces={millMasonry} />
    <mesh geometry={millstone} position={[-0.24, 0.35, -0.74]} rotation={[-0.18, 0, 0]} castShadow dispose={null}><meshStandardMaterial color="#8d8f81" roughness={1} /></mesh>
    <GrainSack position={[0.22, 0.22, -0.74]} />
    <GrainSack position={[0.22, 0.36, -0.74]} />
    <FarmWindow position={[0.6, 0.72, 0]} rotation={[0, Math.PI / 2, 0]} width={0.15} height={0.22} />
    <FarmWindow position={[-0.6, 0.72, 0]} rotation={[0, -Math.PI / 2, 0]} width={0.15} height={0.22} />
    <FarmWindow position={[0, 0.72, -0.6]} rotation={[0, Math.PI, 0]} width={0.15} height={0.22} />
  </group>;
}
