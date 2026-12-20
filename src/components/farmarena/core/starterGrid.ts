/**
 * Erzeugt den initialen 30×30-Startbauernhof für neue Spielstände und beim Zurücksetzen.
 * Enthält Bauernhaus, Brunnen, einen Feldweg, 4 Karottenbeete (2 bereits reif) und eine Eiche.
 */
import { getFarmItemSize, getStarterUnlockedItems } from './farmCatalog';
import { FarmGridCell, FarmItemType } from './types';
import { FARM_TERRAIN_VERSION, terrainAtWorld } from './farmWater';

function placeStarterEntry(
  grid: FarmGridCell[][],
  x: number,
  z: number,
  type: FarmItemType,
  buildingId: string,
  extra: Partial<FarmGridCell> = {}
) {
  const size = getFarmItemSize(type);
  for (let dz = 0; dz < size.depth; dz++) {
    for (let dx = 0; dx < size.width; dx++) {
      const tx = x + dx;
      const tz = z + dz;
      if (grid[tz]?.[tx]) {
        grid[tz][tx] = {
          type,
          rotation: 0,
          buildingId,
          isMainTile: dx === 0 && dz === 0,
          occupiedBy: { x, z },
          owned: true,
          terrain: 'land',
          terrainVersion: FARM_TERRAIN_VERSION,
          ...extra,
        };
      }
    }
  }
}

/** Erstellt das befüllte Start-Grid (`gridSize × gridSize`) rund um die Hofmitte. */
export function createStarterFarmGrid(gridSize = 40): FarmGridCell[][] {
  const center = Math.floor(gridSize / 2);
  const ownedRadius = 4; // 9×9 Kernbesitz = 81 Felder

  const grid: FarmGridCell[][] = Array.from({ length: gridSize }, (_, z) =>
    Array.from({ length: gridSize }, (_, x) => {
      const isOwned =
        x >= center - ownedRadius &&
        x <= center + ownedRadius &&
        z >= center - ownedRadius &&
        z <= center + ownedRadius;
      return { type: null, rotation: 0, owned: isOwned, terrainVersion: FARM_TERRAIN_VERSION, terrain: terrainAtWorld(x - gridSize / 2, z - gridSize / 2) };
    })
  );

  // Durchgehender Feldweg durch die Hofmitte (6 Felder)
  for (let dx = -3; dx <= 2; dx++) {
    placeStarterEntry(grid, center + dx, center, 'road-dirt', `starter-road-${center + dx}`);
  }

  // Bauernhaus (2x2) nördlich des Weges
  placeStarterEntry(grid, center - 2, center - 2, 'building-farmhouse', 'starter-farmhouse');

  // Hofbrunnen (1x1) direkt neben dem Bauernhaus am Weg
  placeStarterEntry(grid, center, center - 1, 'building-well', 'starter-well');

  // 4 Start-Karottenbeete im 2-Felder-Umkreis des Brunnens (2 bereits erntereif!)
  placeStarterEntry(grid, center - 1, center + 1, 'crop-carrot', 'starter-carrot-1', {
    plantedWeek: 0,
    cropState: 'ripe',
  });
  placeStarterEntry(grid, center, center + 1, 'crop-carrot', 'starter-carrot-2', {
    plantedWeek: 0,
    cropState: 'ripe',
  });
  placeStarterEntry(grid, center + 1, center + 1, 'crop-carrot', 'starter-carrot-3', {
    plantedWeek: 1,
    cropState: 'seedling',
  });
  placeStarterEntry(grid, center + 2, center + 1, 'crop-carrot', 'starter-carrot-4', {
    plantedWeek: 1,
    cropState: 'seedling',
  });

  // Hof-Eiche als ruhiger Akzent
  placeStarterEntry(grid, center + 1, center - 2, 'deco-oak', 'starter-oak');

  return grid;
}

/** Objektzähler passend zu `createStarterFarmGrid` für Kaufpreis-Skalierung. */
export function getStarterFarmCounts(): Record<string, number> {
  return {
    'road-dirt': 6,
    'building-farmhouse': 1,
    'building-well': 1,
    'crop-carrot': 4,
    'deco-oak': 1,
  };
}

/** Initial freigeschaltete Bau- und Saat-Typen beim Start. */
export function getStarterFarmUnlocks(): FarmItemType[] {
  return getStarterUnlockedItems();
}
