'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CraftBatch, CraftPiece } from './FarmCraftDetails3D';

type Vec3 = [number, number, number];
const wood = '#7e5940', cream = '#ded3be', iron = '#52584f';
const stoneColors = ['#898b7e', '#939184', '#81877e', '#969386', '#818278'];
const foundationColors = ['#989486', '#a8a394', '#8e8d82', '#aaa090', '#9d9b8e'];
function beam(from: Vec3, to: Vec3, thickness: number, depth: number, color: string): CraftPiece {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), delta = b.clone().sub(a);
  const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize()));
  return { position: a.add(b).multiplyScalar(0.5).toArray() as Vec3, scale: [thickness, delta.length(), depth], rotation: [turn.x, turn.y, turn.z], color };
}

/** A staggered stone facing for the existing rectangular foundations. */
export function FarmStoneFooting({ width, depth }: { width: number; depth: number }) {
  const stones = useMemo<CraftPiece[]>(() => {
    const pieces: CraftPiece[] = [];
    const courseHeight = 0.058;
    for (let face = 0; face < 4; face++) {
      const angle = face * Math.PI / 2;
      const along = face % 2 === 0 ? width : depth;
      const outward = (face % 2 === 0 ? depth : width) / 2;
      const blockWidth = along / Math.round(along / 0.18);
      for (let row = 0; row < 2; row++) {
        for (let column = 0; (column - row / 2) * blockWidth < along - 0.001; column++) {
          const left = Math.max(0, (column - row / 2) * blockWidth);
          const right = Math.min(along, (column + 1 - row / 2) * blockWidth);
          const x = (left + right - along) / 2;
          pieces.push({
            position: [Math.cos(angle) * x + Math.sin(angle) * outward, (row + 0.5) * courseHeight, Math.cos(angle) * outward - Math.sin(angle) * x],
            rotation: [0, angle, 0],
            scale: [right - left - 0.009, courseHeight - 0.006, 0.018],
            color: foundationColors[(column * 3 + row + face * 2) % foundationColors.length],
          });
        }
      }
    }
    return pieces;
  }, [width, depth]);
  return <CraftBatch pieces={stones} />;
}

const hayBales: CraftPiece[] = [
  { position: [-0.105, 0.085, 0.866], scale: [0.2, 0.16, 0.22], color: '#b99750' },
  { position: [0.105, 0.085, 0.86], scale: [0.2, 0.16, 0.22], color: '#c5a45e' },
  { position: [0.045, 0.23, 0.85], scale: [0.21, 0.14, 0.19], rotation: [0, -0.07, 0], color: '#d3b16b' },
];
const tiedHayBales: CraftPiece[] = [...hayBales, ...hayBales.flatMap(({ position: [x, y, z], scale: [, height, depth], rotation }) =>
  [-0.055, 0.055].map(offset => ({
    position: [x + offset, y, z] as Vec3, scale: [0.013, height + 0.006, depth + 0.006] as Vec3, rotation, color: '#8b7037',
  })),
)];

export function BarnHayBales() {
  return <group name="barn-hay-bales" position={[0.55, 0, 0]}><CraftBatch pieces={tiedHayBales} /></group>;
}

export function FarmhouseJoinery() {
  const pieces = useMemo<CraftPiece[]>(() => {
    const result: CraftPiece[] = [
      { position: [0, 0.085, 0.92], scale: [0.52, 0.06, 0.14], color: '#c2b59b' },
      { position: [0, 0.035, 0.946], scale: [0.62, 0.04, 0.097], color: '#918c7e' },
      { position: [0, 0.858, 0.885], scale: [1.12, 0.048, 0.055], color: cream },
      { position: [0, 0.36, 0.691], scale: [0.284, 0.575, 0.023], color: '#382e24' },
      { position: [0, 0.36, 0.711], scale: [0.245, 0.526, 0.019], color: wood },
      { position: [0, 0.19, 0.723], scale: [0.19, 0.13, 0.012], color: '#684832' },
      { position: [0, 0.405, 0.723], scale: [0.19, 0.23, 0.012], color: '#684832' },
      { position: [0, 0.28, 0.733], scale: [0.225, 0.026, 0.025], color: '#a27c54' },
      { position: [0, 0.56, 0.733], scale: [0.225, 0.026, 0.025], color: '#a27c54' },
      { position: [0.082, 0.35, 0.747], scale: [0.045, 0.012, 0.016], color: iron },
    ];
    for (const side of [-1, 1]) {
      result.push(beam([side * 0.52, 0.7, 0.88], [side * 0.35, 0.85, 0.88], 0.036, 0.04, cream));
      result.push({ position: [side * 0.37, 0.4, 0.905], scale: [0.3, 0.035, 0.038], color: cream });
      result.push({ position: [side * 0.37, 0.22, 0.905], scale: [0.3, 0.025, 0.025], color: cream });
      for (const x of [0.25, 0.35, 0.45]) result.push({ position: [side * x, 0.305, 0.905], scale: [0.018, 0.17, 0.02], color: cream });
      result.push({ position: [side * 0.125, 0.36, 0.728], scale: [0.025, 0.56, 0.03], color: '#b59162' });
    }
    for (const z of [-0.38, -0.07, 0.24]) {
      result.push({ position: [-0.85, 0.035, z], scale: [0.21, 0.065, 0.29], color: '#b5aa92', rotation: [0, z * 0.18, 0] });
    }
    result.push(
      { position: [-0.79, 0.12, -0.56], scale: [0.21, 0.22, 0.25], color: '#aa6046' },
      { position: [-0.79, 0.229, -0.56], scale: [0.24, 0.035, 0.28], color: '#c87c59' },
    );
    // Hand-cut rafter tails remain visible under the porch eave.
    for (const x of [-0.48, -0.24, 0, 0.24, 0.48]) result.push({ position: [x, 0.854, 0.83], scale: [0.035, 0.04, 0.38], rotation: [0.18, 0, 0], color: wood });
    return result;
  }, []);
  const pots = useMemo<CraftPiece[]>(() => [
    { position: [0.38, 1.653, -0.3], scale: [0.022, 0.003, 0.022], color: '#3e3a31' },
    { position: [0.46, 1.653, -0.3], scale: [0.022, 0.003, 0.022], color: '#3e3a31' },
    { position: [-0.79, 0.3, -0.56], scale: [0.125, 0.105, 0.15], color: '#58754d' },
    { position: [-0.83, 0.36, -0.52], scale: [0.071, 0.075, 0.07], color: '#6e9257' },
    { position: [-0.76, 0.39, -0.59], scale: [0.06, 0.067, 0.06], color: '#7fa169' },
    { position: [-0.86, 0.401, -0.5], scale: [0.023, 0.018, 0.025], color: '#e0b371' },
    { position: [-0.75, 0.449, -0.585], scale: [0.02, 0.021, 0.025], color: '#f0d998' },
  ], []);
  return <group name="farmhouse-joinery"><CraftBatch pieces={pieces} /><CraftBatch pieces={pots} shape="round" /></group>;
}

export function BarnEntrance() {
  const frame = useMemo<CraftPiece[]>(() => [
    { position: [0, 0.44, 0.805], scale: [0.74, 0.74, 0.026], color: '#352b24' },
    { position: [-0.38, 0.45, 0.836], scale: [0.045, 0.77, 0.06], color: cream },
    { position: [0.38, 0.45, 0.836], scale: [0.045, 0.77, 0.06], color: cream },
    { position: [0, 0.84, 0.836], scale: [0.8, 0.052, 0.065], color: cream },
    { position: [0, 0.085, 0.84], scale: [0.81, 0.04, 0.13], color: '#999181' },
    { position: [0, 0.042, 0.935], scale: [0.82, 0.045, 0.125], rotation: [0.24, 0, 0], color: '#b49b7c' },
  ], []);
  const leaf = useMemo<CraftPiece[]>(() => {
    const result: CraftPiece[] = [{ position: [0, 0, 0], scale: [0.335, 0.67, 0.033], color: '#864a3b' }];
    for (const x of [-0.1, -0.033, 0.033, 0.1]) result.push({ position: [x, 0, 0.02], scale: [0.008, 0.64, 0.008], color: '#a3684d' });
    for (const side of [-1, 1]) {
      result.push({ position: [side * 0.147, 0, 0.028], scale: [0.025, 0.67, 0.025], color: cream });
      result.push({ position: [0, side * 0.313, 0.028], scale: [0.31, 0.028, 0.025], color: cream });
      result.push({ position: [-0.085, side * 0.22, 0.049], scale: [0.15, 0.022, 0.014], color: iron });
    }
    result.push(beam([-0.13, -0.29, 0.035], [0.13, 0.29, 0.035], 0.023, 0.02, cream));
    result.push(beam([0.13, -0.29, 0.041], [-0.13, 0.29, 0.041], 0.023, 0.02, cream));
    return result;
  }, []);
  const handle = useMemo<CraftPiece[]>(() => [{ position: [0.1, -0.015, 0.055], scale: [0.019, 0.027, 0.019], color: iron }], []);
  const rightLeaf = useMemo<CraftPiece[]>(() => leaf.map(piece => ({ ...piece,
    position: [-piece.position[0], piece.position[1], piece.position[2]],
    rotation: piece.rotation ? [piece.rotation[0], -piece.rotation[1], -piece.rotation[2]] : undefined,
  })), [leaf]);
  const rightHandle = useMemo<CraftPiece[]>(() => handle.map(piece => ({ ...piece, position: [-piece.position[0], piece.position[1], piece.position[2]] })), [handle]);
  return <group name="barn-framed-entrance">
    <CraftBatch pieces={frame} />
    {[-1, 1].map(side => <group key={side} position={[side * 0.174, 0.445, 0.835]} rotation={[0, side * 0.065, 0]}>
      <CraftBatch pieces={side < 0 ? leaf : rightLeaf} /><CraftBatch pieces={side < 0 ? handle : rightHandle} shape="torus" />
    </group>)}
  </group>;
}

export function BarnJoinery() {
  const pieces = useMemo<CraftPiece[]>(() => {
    const result: CraftPiece[] = [];
    for (const side of [-1, 1]) {
      for (let column = 0; column < 11; column++) result.push({ position: [side * 0.752, 0.54, -0.72 + column * 0.144], scale: [0.016, 0.79, 0.018], color: column % 3 === 0 ? '#a76b50' : '#7d4538' });
      const z = side * 0.907;
      result.push(beam([-0.79, 1, z], [0, 1.62, z], 0.038, 0.035, cream));
      result.push(beam([0.79, 1, z], [0, 1.62, z], 0.038, 0.035, cream));
      result.push({ position: [0, 1.02, side * 0.827], scale: [1.48, 0.035, 0.025], color: '#cebd9d' });
    }
    result.push({ position: [0, 1.04, 0.86], scale: [0.31, 0.285, 0.02], color: '#382c21' });
    for (const side of [-1, 1]) result.push({ position: [side * 0.16, 1.04, 0.88], scale: [0.03, 0.31, 0.03], color: cream });
    result.push({ position: [0, 1.195, 0.88], scale: [0.35, 0.03, 0.03], color: cream });
    return result;
  }, []);
  const rope = useMemo<CraftPiece[]>(() => [{ position: [0, 1.01, 1.045], scale: [0.004, 0.3, 0.004], color: '#b3a17c' }], []);
  const pulley = useMemo<CraftPiece[]>(() => [
    { position: [0, 1.18, 1.045], scale: [0.035, 0.035, 0.016], color: iron },
    { position: [0, 0.85, 1.045], scale: [0.016, 0.022, 0.016], color: iron },
  ], []);
  return <group name="barn-joinery"><CraftBatch pieces={pieces} /><CraftBatch pieces={rope} shape="cylinder" /><CraftBatch pieces={pulley} shape="torus" /></group>;
}

export function BarnWeatherVane({ position }: { position: Vec3 }) {
  const bird = useMemo<CraftPiece[]>(() => [
    { position: [0, 0.051, 0], scale: [0.036, 0.027, 0.014], color: '#baa16b' },
    { position: [0.028, 0.074, 0], scale: [0.013, 0.025, 0.012], color: '#b39760' },
    { position: [0.036, 0.096, 0], scale: [0.015, 0.014, 0.012], color: '#c4ac77' },
    { position: [-0.034, 0.072, 0], scale: [0.025, 0.013, 0.01], rotation: [0, 0, -0.5], color: '#907c51' },
    { position: [-0.044, 0.085, 0], scale: [0.022, 0.01, 0.009], rotation: [0, 0, -0.7], color: '#a38b5c' },
  ], []);
  const fitting = useMemo<CraftPiece[]>(() => [
    { position: [-0.012, 0.018, 0], scale: [0.007, 0.036, 0.008], color: '#8a774f' },
    { position: [0.012, 0.018, 0], scale: [0.007, 0.036, 0.008], color: '#8a774f' },
    { position: [0.055, 0.094, 0], scale: [0.022, 0.008, 0.01], color: '#a98d54' },
    { position: [0.035, 0.112, 0], scale: [0.019, 0.007, 0.008], color: '#94774b' },
    { position: [0, -0.025, 0], scale: [0.16, 0.007, 0.009], color: iron },
    { position: [0, -0.025, 0], scale: [0.009, 0.007, 0.16], color: iron },
  ], []);
  return <group name="barn-weather-vane" position={position}><CraftBatch pieces={bird} shape="round" /><CraftBatch pieces={fitting} /></group>;
}

function stoneWedge(outer: number, inner: number, height: number) {
  const shape = new THREE.Shape(), span = Math.PI / 6 - 0.022;
  for (let i = 0; i <= 3; i++) {
    const a = -span / 2 + span * i / 3;
    if (i === 0) shape.moveTo(Math.sin(a) * outer, Math.cos(a) * outer);
    else shape.lineTo(Math.sin(a) * outer, Math.cos(a) * outer);
  }
  for (let i = 3; i >= 0; i--) {
    const a = -span / 2 + span * i / 3;
    shape.lineTo(Math.sin(a) * inner, Math.cos(a) * inner);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, steps: 1, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.003, bevelThickness: 0.003 });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}
const wallStone = stoneWedge(0.355, 0.275, 0.105);
const capStone = stoneWedge(0.37, 0.268, 0.038);
const bucketWall = new THREE.CylinderGeometry(0.075, 0.06, 0.11, 12, 1, true);
const bucketInside = new THREE.CylinderGeometry(0.068, 0.053, 0.105, 12, 1, true);
const insideIndices = bucketInside.getIndex()!;
for (let i = 0; i < insideIndices.count; i += 3) {
  const a = insideIndices.getX(i), c = insideIndices.getX(i + 2);
  insideIndices.setX(i, c); insideIndices.setX(i + 2, a);
}
const insideNormals = bucketInside.getAttribute('normal');
for (let i = 0; i < insideNormals.count; i++) insideNormals.setXYZ(i, -insideNormals.getX(i), -insideNormals.getY(i), -insideNormals.getZ(i));
const bucketHandle = new THREE.TorusGeometry(0.073, 0.006, 5, 14, Math.PI);
const winding = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 65 }, (_, i) => {
  const t = i / 64, angle = t * Math.PI * 8;
  return new THREE.Vector3(-0.08 + t * 0.16, Math.cos(angle) * 0.052, Math.sin(angle) * 0.052);
})), 64, 0.004, 4, false);

export function WellMasonry() {
  const walls = useMemo<CraftPiece[]>(() => Array.from({ length: 36 }, (_, i) => ({
    position: [0, 0.05 + Math.floor(i / 12) * 0.115, 0], scale: [1, 1, 1],
    rotation: [0, i % 12 * Math.PI / 6 + Math.floor(i / 12) % 2 * Math.PI / 12, 0], color: stoneColors[(i * 7) % stoneColors.length],
  })), []);
  const caps = useMemo<CraftPiece[]>(() => Array.from({ length: 12 }, (_, i) => ({ position: [0, 0.397, 0], scale: [1, 1, 1],
    rotation: [0, i * Math.PI / 6, 0], color: stoneColors[(i + 2) % stoneColors.length] })), []);
  return <group name="well-cut-stones"><CraftBatch pieces={walls} geometry={wallStone} /><CraftBatch pieces={caps} geometry={capStone} /></group>;
}

const wellMoss = [0.2, 1.7, 3.42, 4.65].flatMap((angle, patch) =>
  [-0.08, 0, 0.075].map<CraftPiece>((offset, tuft) => {
    const turn = angle + offset;
    const radius = 0.352 + tuft * 0.004;
    return {
      position: [Math.sin(turn) * radius, 0.061 + patch % 2 * 0.114 + tuft * 0.01, Math.cos(turn) * radius],
      rotation: [0, turn, 0],
      scale: [0.047 - tuft * 0.009, 0.013 + tuft * 0.005, 0.009],
      color: tuft % 2 ? '#82916d' : '#697c55',
    };
  }),
);
const wellEave: CraftPiece[] = [
  { position: [0, 0.755, 0], scale: [0.652, 0.035, 0.652], color: '#76563c' },
  ...[-0.22, -0.11, 0, 0.11, 0.22].map<CraftPiece>(x => ({
    position: [x, 0.733, 0], scale: [0.028, 0.026, 0.646], color: '#9b7952',
  })),
];

export function WellWeathering() {
  return <group name="well-weathering"><CraftBatch pieces={wellMoss} shape="round" /><CraftBatch pieces={wellEave} /></group>;
}

export function WellHoist() {
  const bucket = useMemo<CraftPiece[]>(() => [{ position: [0, 0, 0], scale: [1, 1, 1], color: '#936b45' }], []);
  const lining = useMemo<CraftPiece[]>(() => [{ position: [0, 0, 0], scale: [1, 1, 1], color: '#6b4d32' }], []);
  const hemp = useMemo<CraftPiece[]>(() => [{ position: [0, 0, 0], scale: [1, 1, 1], color: '#b8a581' }], []);
  const metal = useMemo<CraftPiece[]>(() => [{ position: [0, 0, 0], scale: [1, 1, 1], color: iron }], []);
  const staves = useMemo<CraftPiece[]>(() => Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6;
    return beam([Math.sin(a) * 0.061, -0.052, Math.cos(a) * 0.061], [Math.sin(a) * 0.076, 0.052, Math.cos(a) * 0.076], 0.003, 0.003, '#6c4c31');
  }), []);
  const hoops = useMemo<CraftPiece[]>(() => [-0.035, 0.035].map(y => ({ position: [0, y, 0], scale: [0.068 + y * 0.13, 0.068 + y * 0.13, 0.068 + y * 0.13], rotation: [Math.PI / 2, 0, 0], color: iron })), []);
  const bottom = useMemo<CraftPiece[]>(() => [{ position: [0, -0.05, 0], scale: [0.058, 0.008, 0.058], color: '#4a3827' }], []);
  const rope = useMemo<CraftPiece[]>(() => [{ position: [0.01, 0.61, 0.052], scale: [0.004, 0.1, 0.004], color: '#b8a581' }], []);
  const woodwork = useMemo<CraftPiece[]>(() => [
    { position: [0, 0.796, 0], scale: [0.58, 0.045, 0.075], color: wood },
    beam([-0.26, 0.7, -0.1], [-0.16, 0.81, -0.1], 0.028, 0.035, '#b18c58'),
    beam([0.26, 0.7, -0.1], [0.16, 0.81, -0.1], 0.028, 0.035, '#b18c58'),
  ], []);
  return <group name="well-hoist-and-bucket">
    <CraftBatch pieces={woodwork} /><CraftBatch pieces={rope} shape="cylinder" />
    <group position={[0, 0.66, 0]}><CraftBatch pieces={hemp} geometry={winding} /></group>
    <group position={[0.01, 0.43, 0.052]}>
      <CraftBatch pieces={bucket} geometry={bucketWall} />
      <CraftBatch pieces={lining} geometry={bucketInside} />
      <CraftBatch pieces={staves} />
      <CraftBatch pieces={bottom} shape="cylinder" /><CraftBatch pieces={hoops} shape="torus" />
      <group position={[0, 0.055, 0]}><CraftBatch pieces={metal} geometry={bucketHandle} /></group>
    </group>
  </group>;
}
