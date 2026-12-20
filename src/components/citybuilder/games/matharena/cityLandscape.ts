import type { GridCell } from '@/components/arena/digitalarena/types';
import { hasCityWater } from './cityWater';

type LandscapeCell = { x: number; z: number };

function riverBend(z: number) {
  return Math.round(2 * Math.sin(z / 5));
}

function naturalWater(): GridCell {
  return { type: 'water', rotation: 0, naturalWater: true };
}

function riverAlong(centerX: number, size: number): LandscapeCell[] {
  return Array.from({ length: size }, (_, z) => {
    const bend = riverBend(z - Math.floor(size / 2));
    const width = Math.cos(z / 3) > 0.4 ? 4 : 3;
    return Array.from({ length: width }, (_, bank) => ({ x: centerX + bend + bank - 1, z }));
  }).flat();
}

function pondAt(centerX: number, centerZ: number, radiusX: number, radiusZ: number): LandscapeCell[] {
  const cells: LandscapeCell[] = [];
  for (let z = -radiusZ; z <= radiusZ; z++) {
    for (let x = -radiusX; x <= radiusX; x++) {
      const across = (x - z * 0.25) / (radiusX + 0.25);
      const length = z / (radiusZ + 0.45);
      if (across ** 2 + length ** 2 <= 1) {
        cells.push({ x: centerX + x, z: centerZ + z });
      }
    }
  }
  return cells;
}

export function addInitialCityWater(grid: GridCell[][]): GridCell[][] {
  const size = grid.length;
  const mid = Math.floor(size / 2);
  const landscape = grid.map(row => [...row]);

  function placeWater(cells: LandscapeCell[]) {
    // Keep an entire river or pond contiguous. Try another location instead of
    // cutting a hole through an existing street or building.
    if (!cells.every(({ x, z }) => {
      const cell = landscape[z]?.[x];
      return cell?.type === null || hasCityWater(cell);
    })) return false;

    for (const { x, z } of cells) {
      if (landscape[z][x].type === null) {
        landscape[z][x] = naturalWater();
      }
    }
    return true;
  }

  [mid + 9, mid - 12, size - 5, 4].some(x => placeWater(riverAlong(x, size)));

  for (const pond of [
    { sites: [[mid - 7, mid - 6], [mid + 6, mid - 9], [mid - 8, 5]], radii: [3, 2] },
    { sites: [[mid - 9, mid + 7], [mid + 6, mid + 10], [mid - 8, size - 5]], radii: [2, 2] },
  ]) {
    const [radiusX, radiusZ] = pond.radii;
    pond.sites.some(([x, z]) => {
      const cells = pondAt(x, z, radiusX, radiusZ);
      if (cells.every(({ x, z }) => hasCityWater(landscape[z]?.[x]))) return true;
      if (cells.some(({ x, z }) => hasCityWater(landscape[z]?.[x]))) return false;
      return placeWater(cells);
    });
  }

  return landscape;
}

function addRiverBranches(grid: GridCell[][], border: number) {
  const size = grid.length;
  const north = border - 3;
  const south = size - border + 2;
  const outlets = [north, south].map(z => ({
    z,
    west: grid[z].findIndex(hasCityWater),
    east: grid[z].findLastIndex(hasCityWater),
  })).filter(outlet => outlet.west !== -1);

  function drawArm(fromX: number, toX: number, z: number) {
    const direction = fromX <= toX ? 1 : -1;
    for (let x = fromX; x !== toX + direction; x += direction) {
      const bend = x === toX ? 0 : Math.round(Math.sin((x - fromX) / 4));
      grid[z + bend][x] = naturalWater();
      grid[z + bend + 1][x] = naturalWater();
    }
  }

  for (const { z, east } of outlets) drawArm(east, size - 1, z);

  const junction = outlets.at(-1);
  if (!junction) return;

  // The western river stays in the new strip until it can join the main river
  // in the new northern or southern strip without crossing the old city.
  const start = junction.z === south ? 0 : size - 1;
  const direction = start === 0 ? 1 : -1;
  const westRiverX = (z: number) => 2 + Math.sign(riverBend(z - Math.floor(size / 2)));
  for (let z = start; z !== junction.z + direction; z += direction) {
    const x = westRiverX(z);
    grid[z][x] = naturalWater();
    grid[z][x + 1] = naturalWater();
  }
  const endX = westRiverX(junction.z);
  if (junction.west > endX) drawArm(junction.west, endX, junction.z);
  const spurZ = start === 0 ? Math.floor(size / 3) : Math.floor(2 * size / 3);
  drawArm(westRiverX(spurZ), 0, spurZ);
}

export function expandCityLandscape(grid: GridCell[][]): GridCell[][] {
  const border = 5;
  const size = grid.length + 2 * border;
  const mid = Math.floor(size / 2);
  const expanded: GridCell[][] = Array.from({ length: size }, (_, z) =>
    Array.from({ length: size }, (_, x) => {
      const old = grid[z - border]?.[x - border];
      if (!old?.type) return { type: null, rotation: 0 };
      return {
        ...old,
        occupiedBy: old.occupiedBy && { x: old.occupiedBy.x + border, z: old.occupiedBy.z + border },
      };
    })
  );

  // Continue the natural river from its actual mouths, even if its original
  // course was shifted for an older city or now has a bridge at the edge.
  let continuedRiver = false;
  let hasSideArms = false;
  for (const sideways of [false, true]) {
    const at = (depth: number, across: number) => sideways ? expanded[across][depth] : expanded[depth][across];
    const wet = (depth: number, across: number) => {
      if (sideways) expanded[across][depth] = naturalWater();
      else expanded[depth][across] = naturalWater();
    };
    for (const direction of [-1, 1]) {
      const edge = direction === -1 ? border : size - border - 1;
      const mouth = grid.flatMap((_, index) => {
        const across = index + border;
        const cell = at(edge, across);
        return cell.naturalWater && hasCityWater(cell) ? [across] : [];
      });
      if (!mouth.length) continue;

      continuedRiver = true;
      hasSideArms ||= sideways;
      let previousShift = 0;
      for (let distance = 1; distance <= border; distance++) {
        const depth = edge + direction * distance;
        const bend = riverBend(depth - mid) - riverBend(edge - mid);
        const shift = Math.min(size - 1 - mouth[mouth.length - 1], Math.max(-mouth[0], bend));
        for (const start of mouth) {
          wet(depth, start + shift);
          if (previousShift !== shift) wet(depth, start + previousShift);
        }
        previousShift = shift;
      }
    }
  }

  // Even a map without an open river end gets water in the uncovered land.
  if (!continuedRiver) {
    for (let z = 0; z < size; z++) {
      const x = size - 4 + Math.sign(riverBend(z - mid));
      expanded[z][x] = naturalWater();
      expanded[z][x + 1] = naturalWater();
    }
  }

  if (!hasSideArms) addRiverBranches(expanded, border);

  return expanded;
}

export function countCityWater(grid: GridCell[][]) {
  return grid.reduce((total, row) => total + row.filter(hasCityWater).length, 0);
}
