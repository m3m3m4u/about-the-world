import { FarmGridCell } from './types';

export type FarmTerrain = NonNullable<FarmGridCell['terrain']>;
export const FARM_TERRAIN_VERSION = 3;

export function landscapeNoise(x: number, z: number, salt = 0): number {
  const value = Math.sin(x * 127.1 + z * 311.7 + salt * 73.13) * 43758.5453;
  return value - Math.floor(value);
}

function inLake(x: number, z: number, cx: number, cz: number, rx: number, rz: number, turn = 0, roughness = 0.1): boolean {
  const dx = x - cx, dz = z - cz;
  if (Math.hypot(dx, dz) > Math.max(rx, rz) * 1.2) return false;
  const u = (dx * Math.cos(turn) + dz * Math.sin(turn)) / rx;
  const v = (-dx * Math.sin(turn) + dz * Math.cos(turn)) / rz;
  const angle = Math.atan2(v, u);
  return Math.hypot(u, v) <= 1 + roughness * (Math.sin(angle * 3 + turn) + Math.cos(angle * 5 - turn) * 0.4);
}

function hasLake(x: number, z: number): boolean {
  // Different sizes, silhouettes and directions, including lakes away from the starter farm.
  if (inLake(x, z, 24, 9, 3.1, 2.3, 0, 0.045) || inLake(x, z, -23, -16, 3.8, 2.6, 0, 0.065)) return true;
  if (inLake(x, z, -25, 21, 4.4, 1.7, -0.45, 0.12) || inLake(x, z, 16, -29, 2.3, 3.5, 0.3, 0.11)) return true;
  const regionX = Math.floor((x + 16) / 32), regionZ = Math.floor((z + 16) / 32);
  for (let rz = regionZ - 1; rz <= regionZ + 1; rz++) for (let rx = regionX - 1; rx <= regionX + 1; rx++) {
    if (rx === 0 && rz === 0) continue;
    const smallPond = landscapeNoise(rx, rz, 1) < 0.43;
    const cx = rx * 32 + (landscapeNoise(rx, rz, 2) - 0.5) * 17;
    const cz = rz * 32 + (landscapeNoise(rx, rz, 3) - 0.5) * 17;
    if (inLake(x, z, cx, cz, smallPond ? 1.1 + landscapeNoise(rx, rz, 4) : 2.1 + landscapeNoise(rx, rz, 4) * 4.5,
      smallPond ? 0.95 + landscapeNoise(rx, rz, 5) * 0.7 : 1.5 + landscapeNoise(rx, rz, 5) * 2.4,
      landscapeNoise(rx, rz, 6) * Math.PI, 0.1)) return true;
  }
  return false;
}

function mainChannel(z: number) {
  return Math.max(14, 17 + Math.sin(z * 0.08) * 4.2 + Math.sin(z * 0.2 + 0.6) * 1.1);
}
function northernCreek(x: number) { return -25 + x * 0.11 + Math.sin(x * 0.14) * 3.1; }
function southernCreek(x: number) { return 30 + x * 0.09 + Math.sin(x * 0.11 + 1.5) * 4.2; }

/** Include both positions at a bend so adjoining river tiles always share an edge. */
function channelContains(cross: number, center: number, previous: number, halfWidth = 0) {
  return cross >= Math.min(Math.floor(center), Math.floor(previous)) - halfWidth
    && cross <= Math.max(Math.floor(center), Math.floor(previous)) + halfWidth;
}

function hasStream(x: number, z: number): boolean {
  if (channelContains(x, mainChannel(z), mainChannel(z - 1))) return true;
  if (channelContains(z, northernCreek(x), northernCreek(x - 1))) return true;
  return channelContains(z, southernCreek(x), southernCreek(x - 1));
}

const FIXED_ROCKS = [
  [-4, 3], [11, -5], [12, -5], [-13, 6], [-13, 7], [16, 13],
  [-24, -5], [27, 10], [-14, 28], [12, -26],
];

function hasRock(x: number, z: number): boolean {
  if (FIXED_ROCKS.some(([rx, rz]) => rx === x && rz === z)) return true;
  // Keep most of the starter yard clear; boulders and small outcrops continue into new regions.
  if (Math.abs(x) <= 5 && Math.abs(z) <= 5) return false;
  const bx = Math.floor(x / 14), bz = Math.floor(z / 14);
  for (let rz = bz - 1; rz <= bz + 1; rz++) for (let rx = bx - 1; rx <= bx + 1; rx++) {
    if (landscapeNoise(rx, rz, 12) < 0.4) continue;
    const cx = rx * 14 + 3 + Math.floor(landscapeNoise(rx, rz, 13) * 8);
    const cz = rz * 14 + 3 + Math.floor(landscapeNoise(rx, rz, 14) * 8);
    const size = 0.6 + landscapeNoise(rx, rz, 15) * 0.9;
    if (((x - cx) / size) ** 2 + ((z - cz) / (size * 0.8)) ** 2 <= 1) return true;
  }
  return false;
}

/** Deterministic world-space landscape, independent of the current map size. */
export function terrainAtWorld(x: number, z: number): FarmTerrain {
  if (Math.max(Math.abs(x), Math.abs(z)) <= 12) return hasRock(x, z) ? 'rock' : 'land';
  if (hasLake(x, z)) return 'lake';
  if (hasStream(x, z)) return 'stream';
  return hasRock(x, z) ? 'rock' : 'land';
}

/** Only used to distinguish old generated terrain from deliberately preserved dry land. */
export function legacyTerrainAtWorld(x: number, z: number): FarmTerrain {
  if (((x - 7) / 3.7) ** 2 + ((z - 5) / 3.1) ** 2 <= 1 || ((x + 9) / 4.1) ** 2 + ((z + 7) / 3.2) ** 2 <= 1) return 'lake';
  if (channelContains(x, 3.4 + Math.sin(z * 0.23) * 1.15, 3.4 + Math.sin((z - 1) * 0.23) * 1.15)) return 'stream';
  if (z < -3 && channelContains(x, -9 + Math.sin(z * 0.25) * 0.8, -9 + Math.sin((z - 1) * 0.25) * 0.8)) return 'stream';
  return 'land';
}
