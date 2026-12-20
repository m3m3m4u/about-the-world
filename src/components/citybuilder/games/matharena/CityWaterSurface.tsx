"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { hasCityWater } from "./cityWater";
import { createWaterMaterial, type WaterWakes } from "./cityWaterEffects";

export type WaterGrid = readonly (readonly { type: string | null; rotation: number; waterUnderBridge?: true }[])[];

const WATER_LEVEL = -0.004;
const WATER_COLOR = "#3585a4";
const SHALLOW_COLOR = "#78bab0";
const SHORE_OFFSETS = [0, 0.16, 0.5, 0.84, 1];
const banks = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;
const emptyWakes: WaterWakes = new Map();
const reedColors = [new THREE.Color("#799353"), new THREE.Color("#4d6c44"), new THREE.Color("#a6a879")];
const stoneColors = [new THREE.Color("#a6a091"), new THREE.Color("#857d70"), new THREE.Color("#bbb19d")];

function distanceToBank(grid: WaterGrid, x: number, z: number) {
  let distance = 1;
  for (let row = Math.floor(z) - 1; row <= Math.floor(z) + 1; row++) {
    for (let col = Math.floor(x) - 1; col <= Math.floor(x) + 1; col++) {
      if (hasCityWater(grid[row]?.[col])) continue;
      const dx = Math.max(col - x, x - col - 1, 0);
      const dz = Math.max(row - z, z - row - 1, 0);
      distance = Math.min(distance, Math.hypot(dx, dz));
    }
  }
  return distance;
}

function makeWaterGeometry(grid: WaterGrid, size: number) {
  const positions: number[] = [];
  const colors: number[] = [];
  const bankDistances: number[] = [];
  const indices: number[] = [];
  const water = new THREE.Color(WATER_COLOR);
  const shallow = new THREE.Color(SHALLOW_COLOR);
  const sand = new THREE.Color("#b1aa82");
  const color = new THREE.Color();
  const isWet = (x: number, z: number) => hasCityWater(grid[z]?.[x]);
  const segments = SHORE_OFFSETS.length - 1;
  const stride = segments + 1;

  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      if (!isWet(x, z)) continue;
      const start = positions.length / 3;
      for (let row = 0; row <= segments; row++) {
        for (let column = 0; column <= segments; column++) {
          const dx = column === 0 ? -1 : column === segments ? 1 : 0;
          const dz = row === 0 ? -1 : row === segments ? 1 : 0;
          const shoreX = dx && !isWet(x + dx, z);
          const shoreZ = dz && !isWet(x, z + dz);
          let px = x + SHORE_OFFSETS[column];
          let pz = z + SHORE_OFFSETS[row];
          // Leave shared edges welded; only exposed stretches and outer corners move inward.
          if (shoreX && (!dz || shoreZ)) px -= dx * (shoreZ ? 0.10 : 0.035 + 0.035 * Math.sin(pz * 4.7));
          if (shoreZ && (!dx || shoreX)) pz -= dz * (shoreX ? 0.10 : 0.035 + 0.035 * Math.sin(px * 4.7));
          const worldX = px - size / 2;
          const worldZ = pz - size / 2;
          const shoreline = distanceToBank(grid, px, pz);
          const shallows = 1 - THREE.MathUtils.smoothstep(shoreline, 0.055, 0.48);
          color.copy(water).lerp(shallow, 0.84 * shallows);
          if (shoreline < 0.115) color.lerp(sand, 0.61 * (1 - shoreline / 0.115));
          positions.push(worldX, WATER_LEVEL, worldZ);
          colors.push(color.r, color.g, color.b);
          bankDistances.push(shoreline);

          if (row < segments && column < segments) {
            const a = start + row * stride + column;
            indices.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
          }
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("cityBankDistance", new THREE.Float32BufferAttribute(bankDistances, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function ShoreDetails({ grid, size }: { grid: WaterGrid; size: number }) {
  const reeds = useRef<THREE.InstancedMesh>(null);
  const stones = useRef<THREE.InstancedMesh>(null);
  const details = useMemo(() => {
    const blades: { x: number; z: number; height: number; turn: number; tint: number }[] = [];
    const rocks: { x: number; z: number; width: number; turn: number; tint: number }[] = [];
    const center = size / 2;
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        const water = grid[z]?.[x];
        if (water?.type !== "water") continue;
        banks.forEach(([dx, dz], side) => {
          if (grid[z + dz]?.[x + dx]?.type !== null) return;
          const seed = (Math.imul(x - Math.floor(center) + 13, 73856093)
            ^ Math.imul(z - Math.floor(center) + 7, 19349663) ^ Math.imul(side + 1, 83492791)) >>> 0;
          const variant = seed % 11;
          if (variant > 4) return;
          const offset = ((seed >>> 12) % 29 - 14) / 100;
          const worldX = x + 0.5 + dx * 0.53 + dz * offset - center;
          const worldZ = z + 0.5 + dz * 0.53 + dx * offset - center;
          if (variant < 2) {
            for (let stone = 0; stone < 3; stone++) {
              const along = (stone - 1) * 0.085;
              const setback = stone === 1 ? 0.015 : -0.024;
              rocks.push({ x: worldX + dx * setback + dz * along, z: worldZ + dz * setback + dx * along,
                width: (stone === 1 ? 0.091 : 0.045) + ((seed >>> (stone * 5)) % 15) / 650,
                turn: (seed % 11 + stone) * 0.58, tint: (seed + stone) % stoneColors.length });
            }
          } else {
            for (let blade = 0; blade < 7; blade++) {
              const turn = blade * 2.4 + seed % 6;
              blades.push({ x: worldX + Math.sin(turn) * 0.05, z: worldZ + Math.cos(turn) * 0.05,
                height: 0.086 + ((seed >>> blade) % 16) / 160, turn, tint: (seed + blade) % reedColors.length });
            }
          }
        });
      }
    }
    return { blades, rocks };
  }, [grid, size]);

  useLayoutEffect(() => {
    const transform = new THREE.Object3D();
    const bladeMesh = reeds.current;
    if (bladeMesh) {
      details.blades.forEach(({ x, z, height, turn, tint }, index) => {
        transform.position.set(x, height / 2 - 0.012, z);
        transform.scale.set(0.024, height, 0.016);
        transform.rotation.set(0, turn, 0.15 + tint * 0.11);
        transform.updateMatrix();
        bladeMesh.setMatrixAt(index, transform.matrix);
        bladeMesh.setColorAt(index, reedColors[tint]);
      });
      bladeMesh.instanceMatrix.needsUpdate = true;
      if (bladeMesh.instanceColor) bladeMesh.instanceColor.needsUpdate = true;
      bladeMesh.computeBoundingSphere();
    }
    const rockMesh = stones.current;
    if (rockMesh) {
      details.rocks.forEach(({ x, z, width, turn, tint }, index) => {
        transform.position.set(x, 0.005, z);
        transform.scale.set(width, width * 0.37, width * 0.7);
        transform.rotation.set(0, turn, 0);
        transform.updateMatrix();
        rockMesh.setMatrixAt(index, transform.matrix);
        rockMesh.setColorAt(index, stoneColors[tint]);
      });
      rockMesh.instanceMatrix.needsUpdate = true;
      if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
      rockMesh.computeBoundingSphere();
    }
  }, [details]);

  return (
    <>
      {details.blades.length > 0 && <instancedMesh ref={reeds} args={[undefined, undefined, details.blades.length]} raycast={() => null}>
        <coneGeometry args={[0.5, 1, 4]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>}
      {details.rocks.length > 0 && <instancedMesh ref={stones} args={[undefined, undefined, details.rocks.length]} raycast={() => null}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={1} flatShading />
      </instancedMesh>}
    </>
  );
}

export default function CityWaterSurface({ grid, size, wakes = emptyWakes, paused = false }: {
  grid: WaterGrid; size: number; wakes?: WaterWakes; paused?: boolean;
}) {
  const geometry = useMemo(() => makeWaterGeometry(grid, size), [grid, size]);
  const { material, cityWaterTime, updateWakes } = useMemo(() => createWaterMaterial(wakes), [wakes]);
  const reduceMotion = useRef(true);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { reduceMotion.current = motion.matches; };
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);
  useFrame((_, delta) => {
    // Animate on frames the city already draws; idle views need no new redraw loop.
    if (!paused && !reduceMotion.current && !document.hidden) Object.assign(cityWaterTime, { value: cityWaterTime.value + Math.min(delta, 0.083) });
  });

  if (!geometry.index?.count) return null;
  return (
    <>
      <mesh geometry={geometry} material={material} receiveShadow raycast={() => null}
        onBeforeRender={(_renderer, _scene, camera) => updateWakes(camera.position)} />
      <ShoreDetails grid={grid} size={size} />
    </>
  );
}

export function CityWaterPreview({ position, isInvalid }: { position: [number, number, number]; isInvalid: boolean }) {
  return (
    <mesh position={[position[0], 0.026, position[2]]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
      <planeGeometry args={[0.94, 0.94]} />
      <meshStandardMaterial color={isInvalid ? "#db5252" : WATER_COLOR} transparent opacity={0.72} depthWrite={false} />
    </mesh>
  );
}
