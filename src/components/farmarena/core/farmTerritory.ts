/**
 * Verwaltung von Hof-Territorium, Feldeinzelkauf und Begrenzungszaun für FarmArena.
 */
import { FarmGridCell } from './types';
import { FARM_TERRAIN_VERSION, isWaterCell, terrainAtWorld } from './farmWater';

export const STARTER_OWNED_RADIUS = 4; // 9x9 Kernbereich (center - 4 bis center + 4) = 81 Felder
export const STARTER_OWNED_COUNT = (STARTER_OWNED_RADIUS * 2 + 1) ** 2;

/** Prüft, ob eine Kachel dem Spieler gehört. */
export function isCellOwned(cell?: FarmGridCell | null): boolean {
  return cell?.owned === true;
}

/** Prüft, ob eine Kachel direkt an ein eigenes Feld grenzt (Nord, Süd, West, Ost). */
export function isAdjacentToOwned(
  x: number,
  z: number,
  grid: FarmGridCell[][],
  gridSize: number
): boolean {
  if (x < 0 || z < 0 || x >= gridSize || z >= gridSize) return false;
  if (grid[z]?.[x]?.owned) return false;

  const neighbors = [
    [x, z - 1],
    [x, z + 1],
    [x - 1, z],
    [x + 1, z],
  ];

  return neighbors.some(([nx, nz]) => {
    if (nx < 0 || nz < 0 || nx >= gridSize || nz >= gridSize) return false;
    return grid[nz]?.[nx]?.owned === true;
  });
}

/** Ermittelt alle kaufbaren Randfelder (grenzen direkt an eigenen Besitz). */
export function getBuyableBorderCells(
  grid: FarmGridCell[][],
  gridSize: number
): Array<{ x: number; z: number }> {
  const result: Array<{ x: number; z: number }> = [];
  for (let z = 0; z < gridSize; z++) {
    for (let x = 0; x < gridSize; x++) {
      if (!grid[z]?.[x]?.owned && isAdjacentToOwned(x, z, grid, gridSize)) {
        result.push({ x, z });
      }
    }
  }
  return result;
}

/** Zählt alle aktuell im Besitz befindlichen Felder. */
export function getTotalOwnedFieldCount(grid: FarmGridCell[][]): number {
  let count = 0;
  for (let z = 0; z < grid.length; z++) {
    const row = grid[z];
    if (!row) continue;
    for (let x = 0; x < row.length; x++) {
      if (row[x]?.owned) count++;
    }
  }
  return count;
}

/**
 * Erweitert das Spielfeld dynamisch in alle Richtungen um `pad` Zellen,
 * wenn der Spieler nahe an den Rand expandiert.
 * Da die 3D-Weltpositionen relativ zur Grid-Mitte (`x - gridSize / 2`) berechnet werden,
 * bleibt jede vorhandene Zelle und jedes Gebäude exakt an derselben Weltkoordinate!
 */
export function expandFarmGrid(
  grid: FarmGridCell[][],
  pad = 10
): { newGrid: FarmGridCell[][]; newGridSize: number } {
  const oldSize = grid.length;
  const newSize = oldSize + pad * 2;
  const newGrid: FarmGridCell[][] = Array.from({ length: newSize }, (_, z) =>
    Array.from({ length: newSize }, (_, x) => {
      const oldZ = z - pad;
      const oldX = x - pad;
      if (oldZ >= 0 && oldZ < oldSize && oldX >= 0 && oldX < oldSize) {
        const cell = grid[oldZ][oldX];
        return { ...cell, occupiedBy: cell.occupiedBy ? { x: cell.occupiedBy.x + pad, z: cell.occupiedBy.z + pad } : undefined };
      }
      return { type: null, rotation: 0, owned: false, terrainVersion: FARM_TERRAIN_VERSION, terrain: terrainAtWorld(x - newSize / 2, z - newSize / 2) };
    })
  );
  return { newGrid, newGridSize: newSize };
}

/** Zählt, wie viele zusätzliche Felder über die Startgröße hinaus gekauft wurden. */
export function getPurchasedFieldCount(grid: FarmGridCell[][]): number {
  const total = getTotalOwnedFieldCount(grid);
  return Math.max(0, total - STARTER_OWNED_COUNT);
}

/**
 * Berechnet den Kaufpreis für das nächste Feld.
 * Steigt progressiv mit jedem zusätzlich erworbenen Feld:
 * 0 gekauft -> 50
 * 5 gekauft -> 168
 * 10 gekauft -> 300
 * 25 gekauft -> 750
 * 50 gekauft -> 1.650
 */
export function getFieldBuyCost(purchasedCount: number): number {
  const base = 50;
  const linear = purchasedCount * 18;
  const curve = Math.floor(Math.pow(purchasedCount, 1.22) * 4);
  return base + linear + curve;
}

export interface PerimeterFenceSegment {
  key: string;
  edge: 'north' | 'south' | 'west' | 'east';
  x: number;
  z: number;
  posX: number;
  posZ: number;
  rotation: number;
  isRoadOpening: boolean;
}

export interface PerimeterPost {
  key: string;
  posX: number;
  posZ: number;
}

/**
 * Berechnet die Zaunelemente entlang der exakten Außengrenzen aller eigenen Felder.
 * Wenn eine Straße über die Grenze führt, wird eine offene Tor-Durchfahrt gelassen.
 */
export function computePerimeterFence(
  grid: FarmGridCell[][],
  gridSize: number
): { segments: PerimeterFenceSegment[]; posts: PerimeterPost[] } {
  const segments: PerimeterFenceSegment[] = [];
  const postKeys = new Set<string>();
  const posts: PerimeterPost[] = [];

  const addPost = (vx: number, vz: number) => {
    const key = `${vx}_${vz}`;
    if (!postKeys.has(key)) {
      postKeys.add(key);
      const posX = vx - gridSize / 2;
      const posZ = vz - gridSize / 2;
      posts.push({ key, posX, posZ });
    }
  };

  for (let z = 0; z < gridSize; z++) {
    const row = grid[z];
    if (!row) continue;
    for (let x = 0; x < row.length; x++) {
      const cell = row[x];
      if (!cell?.owned) continue;

      // Water is an open landscape boundary; avoid fences standing across streams.
      if (isWaterCell(cell)) continue;
      const isRoad = cell.type === 'road-dirt' || cell.type === 'road-stone' || cell.type === 'road-bridge';
      // A path along the boundary needs side rails, not a gate on every edge.
      const roadOpening = (nx: number, nz: number, axis: number) => {
        const neighbor = grid[nz]?.[nx];
        if (neighbor?.type === 'road-bridge') return ((neighbor.rotation % 180) + 180) % 180 === axis;
        return isRoad && (neighbor?.type === 'road-dirt' || neighbor?.type === 'road-stone');
      };

      // NORD-KANTE (z - 1)
      if (z === 0 || !grid[z - 1]?.[x]?.owned) {
        segments.push({
          key: `fence-n-${x}-${z}`,
          edge: 'north',
          x,
          z,
          posX: x - gridSize / 2 + 0.5,
          posZ: z - gridSize / 2,
          rotation: 0,
          isRoadOpening: roadOpening(x, z - 1, 0),
        });
        addPost(x, z);
        addPost(x + 1, z);
      }

      // SÜD-KANTE (z + 1)
      if (z === gridSize - 1 || !grid[z + 1]?.[x]?.owned) {
        segments.push({
          key: `fence-s-${x}-${z}`,
          edge: 'south',
          x,
          z,
          posX: x - gridSize / 2 + 0.5,
          posZ: z - gridSize / 2 + 1.0,
          rotation: 0,
          isRoadOpening: roadOpening(x, z + 1, 0),
        });
        addPost(x, z + 1);
        addPost(x + 1, z + 1);
      }

      // WEST-KANTE (x - 1)
      if (x === 0 || !grid[z]?.[x - 1]?.owned) {
        segments.push({
          key: `fence-w-${x}-${z}`,
          edge: 'west',
          x,
          z,
          posX: x - gridSize / 2,
          posZ: z - gridSize / 2 + 0.5,
          rotation: Math.PI / 2,
          isRoadOpening: roadOpening(x - 1, z, 90),
        });
        addPost(x, z);
        addPost(x, z + 1);
      }

      // OST-KANTE (x + 1)
      if (x === gridSize - 1 || !grid[z]?.[x + 1]?.owned) {
        segments.push({
          key: `fence-e-${x}-${z}`,
          edge: 'east',
          x,
          z,
          posX: x - gridSize / 2 + 1.0,
          posZ: z - gridSize / 2 + 0.5,
          rotation: Math.PI / 2,
          isRoadOpening: roadOpening(x + 1, z, 90),
        });
        addPost(x + 1, z);
        addPost(x + 1, z + 1);
      }
    }
  }

  return { segments, posts };
}
