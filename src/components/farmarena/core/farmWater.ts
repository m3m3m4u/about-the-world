import { FarmGridCell, FarmItemType } from './types';

import { FARM_TERRAIN_VERSION, legacyTerrainAtWorld, terrainAtWorld } from './farmLandscape';
export { FARM_TERRAIN_VERSION, terrainAtWorld } from './farmLandscape';
export type { FarmTerrain } from './farmLandscape';
export const FISH_FEED_PER_WEEK = 2;

export function isRockCell(cell?: FarmGridCell | null): boolean {
  return cell?.terrain === 'rock';
}

export function isWaterCell(cell?: FarmGridCell | null): boolean {
  return cell?.terrain === 'stream' || cell?.terrain === 'lake';
}

/** Refresh natural terrain once, retaining buildings, their access and previously cleared land. */
export function applyFarmTerrain(grid: FarmGridCell[][]): FarmGridCell[][] {
  const center = grid.length / 2;
  const protectedCells = new Set<string>();
  const protectedWater = new Set<string>();
  grid.forEach((row, z) => row.forEach((cell, x) => {
    if (!cell.type) return;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      protectedCells.add(`${x + dx},${z + dz}`);
      if (cell.type === 'road-bridge' || cell.type === 'animal-fishfarm') protectedWater.add(`${x + dx},${z + dz}`);
    }
  }));
  return grid.map((row, z) => row.map((cell, x) => {
    const preserve = cell.terrain !== undefined && ((cell.terrainVersion ?? 0) >= FARM_TERRAIN_VERSION
      || cell.terrain === 'rock' || !!cell.type
      || (isWaterCell(cell) ? protectedWater.has(`${x},${z}`) : protectedCells.has(`${x},${z}`))
      || (cell.terrain === 'land' && legacyTerrainAtWorld(x - center, z - center) !== 'land'));
    const terrain = preserve ? cell.terrain! : cell.type ? cell.terrain ?? 'land' : terrainAtWorld(x - center, z - center);
    return { ...cell, terrain, terrainVersion: FARM_TERRAIN_VERSION };
  }));
}

export function countFishFarms(grid: FarmGridCell[][]): number {
  return grid.reduce((sum, row) => sum + row.filter(cell => cell?.type === 'animal-fishfarm' && cell.isMainTile).length, 0);
}

export function waterSiteError(grid: FarmGridCell[][], x: number, z: number, type: FarmItemType, preferredRotation = 0): string | null {
  const cell = grid[z]?.[x];
  if (isRockCell(cell)) return 'Natürlicher Fels: Dieses Feld ist dauerhaft nicht bebaubar.';
  if (type === 'road-bridge' || type === 'animal-fishfarm') {
    if (!cell?.owned) return 'Kaufe zuerst das Wasserfeld direkt neben deinem Hof.';
    if (!isWaterCell(cell)) return type === 'road-bridge'
      ? 'Die Brücke muss auf einem Bach- oder Seefeld stehen.' : 'Die Fischzucht muss auf einem Seefeld am Ufer stehen.';
    if (type === 'animal-fishfarm' && cell?.terrain !== 'lake') return 'Die Fischzucht braucht ein Seefeld am Ufer; ein Bach ist zu schmal.';
    if (type === 'road-bridge') {
      const rotation = getBridgeRotation(grid, x, z, preferredRotation);
      const [dx, dz] = rotation === 90 ? [1, 0] : [0, 1];
      const accessible = [-1, 1].some(side => {
        const neighbor = grid[z + dz * side]?.[x + dx * side];
        return neighbor?.owned && (neighbor.type === 'road-bridge'
          ? bridgeAxis(neighbor.rotation) === rotation
          : !isWaterCell(neighbor) && !isRockCell(neighbor));
      });
      return accessible ? null : 'Baue die Brücke vom eigenen Ufer aus. Weitere Teile schließen gerade an das Ende einer vorhandenen Brücke an.';
    }
    const bank = [[x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]].some(([nx, nz]) => {
      const neighbor = grid[nz]?.[nx];
      return neighbor?.owned && ((!isWaterCell(neighbor) && !isRockCell(neighbor)) || neighbor.type === 'road-bridge');
    });
    if (!bank) return 'Die Fischzucht braucht Zugang von einem eigenen Uferfeld oder einer Brücke.';
    return null;
  }
  return isWaterCell(cell) ? 'Auf Wasser kannst du nur Brücken bauen. Am See ist auch eine Fischzucht möglich.' : null;
}

function bridgeAxis(rotation = 0): number {
  return Number.isFinite(rotation) ? ((Math.round(rotation / 90) * 90) % 180 + 180) % 180 : 0;
}

/** Continue an existing span before considering banks; never turn a segment sideways at a shore corner. */
export function getBridgeRotation(grid: FarmGridCell[][], x: number, z: number, preferred = 0): number {
  if (grid[z]?.[x]?.type === 'road-bridge') return bridgeAxis(grid[z][x].rotation);
  const isBank = (nx: number, nz: number) => {
    const cell = grid[nz]?.[nx];
    return !!cell?.owned && !isWaterCell(cell) && !isRockCell(cell) && cell.type !== 'road-bridge';
  };
  const score = (dx: number, dz: number, axis: number) => [-1, 1].reduce((sum, side) => {
    const nx = x + dx * side, nz = z + dz * side, cell = grid[nz]?.[nx];
    return sum + (cell?.owned && cell.type === 'road-bridge' && bridgeAxis(cell.rotation) === axis ? 10 : isBank(nx, nz) ? 1 : 0);
  }, 0);
  const acrossX = score(1, 0, 90), acrossZ = score(0, 1, 0);
  return acrossX > acrossZ ? 90 : acrossZ > acrossX ? 0 : bridgeAxis(preferred);
}

export type BridgeEnd = 'bank' | 'bridge' | 'open';

/** Physical approaches in model-local Z, shared by previews and placed bridge segments. */
export function getBridgeEnds(grid: FarmGridCell[][], x: number, z: number, rotation: number): { start: BridgeEnd; end: BridgeEnd } {
  const axis = bridgeAxis(rotation), [dx, dz] = axis === 90 ? [1, 0] : [0, 1];
  const classify = (side: number): BridgeEnd => {
    const neighbor = grid[z + dz * side]?.[x + dx * side];
    if (!neighbor) return 'open';
    if (neighbor.type === 'road-bridge') return bridgeAxis(neighbor.rotation) === axis ? 'bridge' : 'open';
    return !isWaterCell(neighbor) && !isRockCell(neighbor) ? 'bank' : 'open';
  };
  return { start: classify(-1), end: classify(1) };
}

/** Shared seam height for long spans, with ramps only where an end meets dry land. */
export function getBridgeDeckHeight(localZ: number, start: BridgeEnd, end: BridgeEnd): number {
  const z = Math.max(-0.5, Math.min(0.5, localZ));
  const ramp = start === 'bank' && z < -0.18 ? (-0.18 - z) / 0.32
    : end === 'bank' && z > 0.18 ? (z - 0.18) / 0.32 : 0;
  return 0.18 - ramp * 0.145;
}
