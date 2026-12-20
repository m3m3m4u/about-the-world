import type { BuildingType, GridCell } from '@/components/arena/digitalarena/types';
import { addInitialCityWater } from './cityLandscape';
import { getBuildingSize as getCityTileSize } from '@/components/arena/digitalarena/buildingData';
export function createStarterGrid(size = 40, { includeHomes = true } = {}): GridCell[][] {
  const grid: GridCell[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => ({ type: null, rotation: 0 }))
  );
  const mid = Math.floor(size / 2);
  // Saubere, durchgehende Hauptstraße im Zentrum (6 Felder gerade Straße ohne Sackgassen-Kreuzung)
  for (let dx = -3; dx <= 2; dx++) {
    const x = mid + dx;
    if (!grid[mid]?.[x]) continue;
    grid[mid][x] = {
      type: 'road-straight',
      rotation: 0,
      isMainTile: true,
      buildingId: `starter-road-${dx + 4}`,
      occupiedBy: { x, z: mid },
    };
  }

  if (includeHomes) {
    const homes = [
      { type: 'type-a', x: mid - 3, z: mid - 2, rotation: 0 },
      { type: 'type-b', x: mid, z: mid - 2, rotation: 0 },
      { type: 'type-c', x: mid - 1, z: mid + 1, rotation: 180 },
    ] satisfies { type: BuildingType; x: number; z: number; rotation: number }[];

    for (const { type, x, z, rotation } of homes) {
      const { width, depth } = getCityTileSize(type, rotation);
      if (x < 0 || z < 0 || x + width > size || z + depth > size) continue;

      for (let dz = 0; dz < depth; dz++) {
        for (let dx = 0; dx < width; dx++) {
          grid[z + dz][x + dx] = {
            type,
            rotation,
            buildingId: `starter-home-${type}`,
            isMainTile: dx === 0 && dz === 0,
            occupiedBy: { x, z },
          };
        }
      }
    }
  }
  return addInitialCityWater(grid);
}

