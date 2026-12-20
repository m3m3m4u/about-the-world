'use client';

import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

type Vec3 = [number, number, number];
type Piece = { position: Vec3; scale: Vec3; color: string; rotation?: Vec3; rotationOrder?: THREE.EulerOrder };
export type CraftPiece = Piece;
const gable = new THREE.BufferGeometry();
gable.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0], 3));
gable.computeVertexNormals();
const shapes = {
  box: new THREE.BoxGeometry(1, 1, 1),
  round: new THREE.SphereGeometry(1, 10, 8),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 10),
  torus: new THREE.TorusGeometry(1, 0.12, 5, 12),
  gable,
};
const finish = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88 });

/** Repeated craftwork shares one geometry, material and draw call per batch. */
export function CraftBatch({ pieces, shape = 'box', geometry, material = finish }: { pieces: Piece[]; shape?: keyof typeof shapes; geometry?: THREE.BufferGeometry; material?: THREE.Material }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const object = mesh.current;
    if (!object) return;
    const transform = new THREE.Object3D(), color = new THREE.Color();
    pieces.forEach((piece, index) => {
      transform.position.set(...piece.position);
      transform.scale.set(...piece.scale);
      const [rx, ry, rz] = piece.rotation || [0, 0, 0];
      transform.rotation.set(rx, ry, rz, piece.rotationOrder || 'XYZ');
      transform.updateMatrix();
      object.setMatrixAt(index, transform.matrix);
      object.setColorAt(index, color.set(piece.color));
    });
    object.instanceMatrix.needsUpdate = true;
    if (object.instanceColor) object.instanceColor.needsUpdate = true;
    object.computeBoundingBox();
    object.computeBoundingSphere();
  }, [pieces]);
  useLayoutEffect(() => {
    const object = mesh.current;
    return () => { object?.dispose(); };
  }, [pieces.length, shape, geometry]);
  return <instancedMesh ref={mesh} args={[geometry || shapes[shape], material, pieces.length]} castShadow receiveShadow dispose={null} />;
}

/** Tiles follow each triangular face of a square hipped roof. */
export function HipRoofTiles({ radius, height, color, position, rotationY = Math.PI / 4 }: {
  radius: number; height: number; color: string; position: Vec3; rotationY?: number;
}) {
  const tiles = useMemo(() => {
    const extent = radius / Math.SQRT2;
    const slope = Math.atan2(height, extent);
    const rows = Math.max(3, Math.ceil(Math.hypot(height, extent) / 0.18));
    const pieces: Piece[] = [];
    for (let face = 0; face < 4; face++) {
      const angle = face * Math.PI / 2 + rotationY - Math.PI / 4;
      for (let row = 1; row < rows; row++) {
        const t = (row + 0.5) / rows, span = extent * row / rows * 1.88;
        const columns = Math.max(1, Math.ceil(span / 0.2));
        for (let col = 0; col < columns; col++) {
          const x = span * ((col + 0.5) / columns - 0.5), z = t * extent + Math.sin(slope) * 0.011;
          const tone = new THREE.Color(color).multiplyScalar(0.84 + ((row * 7 + col * 13 + face * 5) % 17) / 17 * 0.29);
          pieces.push({ position: [x * Math.cos(angle) + z * Math.sin(angle), height / 2 - t * height + Math.cos(slope) * 0.014, z * Math.cos(angle) - x * Math.sin(angle)],
            scale: [span / columns * 0.95, 0.023, Math.hypot(height, extent) / rows * 0.98],
            rotation: [slope, angle, 0], rotationOrder: 'YXZ', color: `#${tone.getHexString()}` });
        }
      }

      // The four capped hips bridge the seams between the staggered tile fields.
      const hip = angle + Math.PI / 4;
      const dx = Math.sin(hip) * radius;
      const dz = Math.cos(hip) * radius;
      const hipLength = Math.hypot(radius, height);
      const pitch = Math.atan2(height, radius);
      for (let row = 0; row < rows; row++) {
        const t = (row + 0.5) / rows;
        const tone = new THREE.Color(color).multiplyScalar(row % 2 === 0 ? 1.17 : 1.06);
        pieces.push({
          position: [dx * t, height / 2 - t * height + 0.023, dz * t],
          rotation: [pitch, hip, 0], rotationOrder: 'YXZ',
          scale: [Math.min(0.092, extent * 0.25), 0.032, hipLength / rows * 1.035],
          color: `#${tone.getHexString()}`,
        });
      }
    }
    return pieces;
  }, [radius, height, color, rotationY]);
  return <group position={position}><CraftBatch pieces={tiles} /></group>;
}

export function FramedOpening({ position, width, height, color = '#bd9a66' }: { position: Vec3; width: number; height: number; color?: string }) {
  const pieces = useMemo<Piece[]>(() => [
    { position: [0, 0, 0], scale: [width, height, 0.014], color: '#29281f' },
    ...[-1, 1].flatMap(side => [
      { position: [side * (width / 2 + 0.012), 0, 0.014] as Vec3, scale: [0.024, height + 0.048, 0.03] as Vec3, color },
      { position: [0, side * (height / 2 + 0.012), 0.014] as Vec3, scale: [width, 0.024, 0.03] as Vec3, color },
    ]),
  ], [width, height, color]);
  return <group position={position}><CraftBatch pieces={pieces} /></group>;
}

export function WoodGable({ position, rotationY = 0, width, height, color }: {
  position: Vec3; rotationY?: number; width: number; height: number; color: string;
}) {
  const pieces = useMemo<Piece[]>(() => [{ position: [0, 0, 0], scale: [width, height, 1], color }], [width, height, color]);
  return <group position={position} rotation={[0, rotationY, 0]}><CraftBatch pieces={pieces} shape="gable" /></group>;
}

export function SiloDetails() {
  const bolts = useMemo<Piece[]>(() => [0.24, 0.56, 0.88, 1.18].flatMap(y => Array.from({ length: 12 }, (_, i) => {
    const angle = i * Math.PI / 6;
    return { position: [Math.cos(angle) * 0.356, y, Math.sin(angle) * 0.356] as Vec3, scale: [0.008, 0.008, 0.008] as Vec3, color: '#68777b' };
  })), []);
  const hatch = useMemo<Piece[]>(() => [
    { position: [0.349, 0.39, 0], scale: [0.024, 0.2, 0.16], color: '#75838a' },
    { position: [0.365, 0.39, 0], scale: [0.012, 0.16, 0.12], color: '#9fa9a6' },
    { position: [0.377, 0.39, 0.032], scale: [0.018, 0.018, 0.045], color: '#515e60' },
  ], []);
  return <group><CraftBatch pieces={bolts} shape="round" /><CraftBatch pieces={hatch} /></group>;
}

/** Small staggered shingles sit above the roof deck, never coplanar with it. */
export function RoofTiles({ width, depth, color, position, rotation }: {
  width: number; depth: number; color: string; position: Vec3; rotation?: Vec3;
}) {
  const slopeAlongZ = Math.abs(rotation?.[0] || 0) > Math.abs(rotation?.[2] || 0);
  const tiles = useMemo(() => {
    const along = slopeAlongZ ? depth : width, across = slopeAlongZ ? width : depth;
    const rows = Math.max(2, Math.ceil(along / 0.22));
    const columns = Math.max(2, Math.ceil(across / 0.24));
    const rowSize = along / rows, columnSize = across / columns;
    const pieces: Piece[] = [];
    for (let row = 0; row < rows; row++) for (let column = -1; column < columns; column++) {
      const start = -across / 2 + (column + row % 2 * 0.5) * columnSize;
      const lo = Math.max(-across / 2, start), hi = Math.min(across / 2, start + columnSize);
      if (hi - lo < 0.01) continue;
      const variation = ((row * 37 + column * 19) % 17) / 17;
      const tone = new THREE.Color(color).multiplyScalar(0.83 + variation * 0.29);
      const r = -along / 2 + rowSize * (row + 0.5), c = (lo + hi) / 2;
      pieces.push({ position: slopeAlongZ ? [c, 0.045, r] : [r, 0.045, c],
        scale: slopeAlongZ ? [(hi - lo) * 0.95, 0.026, rowSize * 0.98] : [rowSize * 0.98, 0.026, (hi - lo) * 0.95],
        color: `#${tone.getHexString()}` });
    }
    return pieces;
  }, [width, depth, color, slopeAlongZ]);
  return <group position={position} rotation={rotation}><CraftBatch pieces={tiles} /></group>;
}

/** Recessed glazing, a complete timber frame, louvered shutters and a planted sill. */
export function FarmWindow({ position, rotation, width = 0.24, height = 0.28, flowers = false, shutterColor = '#49604a' }: {
  position: Vec3; rotation?: Vec3; width?: number; height?: number; flowers?: boolean; shutterColor?: string;
}) {
  const pieces = useMemo(() => {
    const trim = '#e1d8c5';
    const items: Piece[] = [
      { position: [0, 0, 0], scale: [width + 0.035, height + 0.035, 0.026], color: '#51483e' },
      { position: [0, 0, 0.019], scale: [width - 0.02, height - 0.02, 0.015], color: '#426371' },
      { position: [0, height * 0.235, 0.027], scale: [width - 0.024, height * 0.43, 0.004], color: '#85afb5' },
      { position: [-width * 0.22, height * 0.37, 0.031], scale: [width * 0.32, height * 0.09, 0.004], color: '#b7cfd0' },
      { position: [0, 0, 0.038], scale: [0.016, height, 0.018], color: trim },
      { position: [0, 0, 0.038], scale: [width, 0.016, 0.018], color: trim },
      { position: [0, -height / 2 - 0.012, 0.045], scale: [width + 0.07, 0.025, 0.075], color: trim },
    ];
    for (const side of [-1, 1]) {
      items.push({ position: [side * width / 2, 0, 0.03], scale: [0.024, height + 0.025, 0.04], color: trim });
      items.push({ position: [0, side * height / 2, 0.03], scale: [width + 0.025, 0.024, 0.04], color: trim });
      items.push({ position: [side * (width / 2 + 0.065), 0, 0.008], scale: [0.09, height, 0.035], color: shutterColor });
      for (const row of [-1, 0, 1]) items.push({ position: [side * (width / 2 + 0.065), row * height * 0.26, 0.031],
        scale: [0.078, 0.014, 0.016], rotation: [-0.15, 0, 0], color: '#62745b' });
    }
    if (flowers) {
      items.push({ position: [0, -height / 2 - 0.065, 0.065], scale: [width + 0.045, 0.07, 0.105], color: '#79553a' });
      items.push({ position: [0, -height / 2 - 0.026, 0.065], scale: [width + 0.015, 0.008, 0.08], color: '#493d2d' });
    }
    return items;
  }, [width, height, flowers, shutterColor]);
  const blossoms = useMemo(() => {
    const items: Piece[] = [];
    if (!flowers) return items;
    for (const x of [-width * 0.33, 0, width * 0.33]) {
      items.push({ position: [x, -height / 2 - 0.007, 0.065], scale: [0.041, 0.022, 0.035], color: '#57734b' });
      for (let petal = 0; petal < 5; petal++) {
        const angle = petal * Math.PI * 2 / 5;
        items.push({ position: [x + Math.cos(angle) * 0.014, -height / 2 + 0.018, 0.068 + Math.sin(angle) * 0.014],
          scale: [0.011, 0.007, 0.011], color: '#e8d9af' });
      }
      items.push({ position: [x, -height / 2 + 0.024, 0.068], scale: [0.007, 0.005, 0.007], color: '#b7914f' });
    }
    return items;
  }, [flowers, width, height]);
  return <group position={position} rotation={rotation}>
    <CraftBatch pieces={pieces} />
    {flowers && <CraftBatch pieces={blossoms} shape="round" />}
  </group>;
}

export function DoorHardware({ width, height, position }: { width: number; height: number; position: Vec3 }) {
  const pieces = useMemo(() => [-1, 1].flatMap(side => [
    { position: [-width * 0.25, side * height * 0.28, 0] as Vec3, scale: [width * 0.65, 0.025, 0.015] as Vec3, color: '#45483e' },
    { position: [-width * 0.55, side * height * 0.28, 0.005] as Vec3, scale: [0.025, 0.055, 0.018] as Vec3, color: '#6b6a59' },
  ]), [width, height]);
  return <group position={position}><CraftBatch pieces={pieces} /></group>;
}

/** Soft burlap sacks with a gathered neck replace solid rectangular blocks. */
export function GrainSack({ position }: { position: Vec3 }) {
  const body = useMemo<Piece[]>(() => [
    { position: [0, 0, 0], scale: [0.115, 0.077, 0.095], color: '#c4aa83' },
    { position: [0.012, 0.077, 0], scale: [0.025, 0.022, 0.026], color: '#aa8c66' },
    { position: [0.012, 0.09, 0], scale: [0.032, 0.01, 0.03], color: '#cdb58f' },
  ], []);
  const seams = useMemo<Piece[]>(() => [
    { position: [0.012, 0.077, 0], scale: [0.054, 0.008, 0.055], color: '#78654b' },
    { position: [0, -0.013, 0.09], scale: [0.12, 0.007, 0.008], rotation: [0, 0, -0.14], color: '#ad926e' },
  ], []);
  return <group position={position}><CraftBatch pieces={body} shape="round" /><CraftBatch pieces={seams} /></group>;
}
