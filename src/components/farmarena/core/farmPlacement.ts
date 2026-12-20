import { FARM_CATALOG, getFarmItemSize } from './farmCatalog';
import { isPastureTile, isStallTile, validateStallPlacement } from './farmPastures';
import { waterSiteError } from './farmWater';
import { FarmGridCell, FarmItemType } from './types';

const isReplaceablePath = (type?: FarmItemType | null) => type === 'road-dirt' || type === 'road-stone' || type === 'fence-wood';
const isRoad = (type?: FarmItemType | null) => type === 'road-dirt' || type === 'road-stone' || type === 'road-bridge';

/** The saved cells are authoritative, including legacy saves with an incorrect rotated footprint. */
export function getStoredFarmItemCells(grid: FarmGridCell[][], x: number, z: number): Array<{ x: number; z: number }> {
  const main = grid[z]?.[x];
  if (!main?.type) return [];
  const result: Array<{ x: number; z: number }> = [];
  for (let cz = 0; cz < grid.length; cz++) for (let cx = 0; cx < grid[cz].length; cx++) {
    const cell = grid[cz][cx];
    if (cell.type !== main.type) continue;
    if ((main.buildingId ? cell.buildingId === main.buildingId : cell.occupiedBy?.x === x && cell.occupiedBy?.z === z) || (cx === x && cz === z)) result.push({ x: cx, z: cz });
  }
  return result;
}

/** One placement rule for the preview and the actual purchase. */
export function getFarmPlacementError(grid: FarmGridCell[][], x: number, z: number, type: FarmItemType, rotation = 0): string | null {
  const def = FARM_CATALOG[type];
  if (!def) return 'Dieses Objekt ist unbekannt.';
  if (def.maxCount && grid.reduce((sum, row) => sum + row.filter(cell => cell.type === type && cell.isMainTile).length, 0) >= def.maxCount) {
    return `${def.name} kann nur einmal je Hof gebaut werden.`;
  }
  const size = getFarmItemSize(type, rotation);
  for (let dz = 0; dz < size.depth; dz++) for (let dx = 0; dx < size.width; dx++) {
    const cell = grid[z + dz]?.[x + dx];
    if (!cell?.owned) return 'Kaufe zuerst alle benötigten Felder.';
    if (cell.type && !(isReplaceablePath(type) && isReplaceablePath(cell.type) && cell.isMainTile)) return 'Diese Baufläche ist bereits belegt.';
    const terrainError = waterSiteError(grid, x + dx, z + dz, type, rotation);
    if (terrainError) return terrainError;
  }
  if (type === 'animal-fishfarm' || def.category === 'crop' || def.category === 'road' || def.category === 'decoration') return null;
  if (isStallTile(type)) {
    const check = validateStallPlacement(grid, x, z, type, grid.length, rotation);
    return check.valid ? null : check.reason || 'Der Stall braucht eine passende Weide.';
  }
  for (let dz = -1; dz <= size.depth; dz++) for (let dx = -1; dx <= size.width; dx++) {
    if (dx >= 0 && dx < size.width && dz >= 0 && dz < size.depth) continue;
    const neighbor = grid[z + dz]?.[x + dx];
    if (!neighbor?.owned) continue;
    if (isRoad(neighbor.type)) return null;
    // A new pasture joins its enclosure through a shared edge, without needing another road.
    if (isPastureTile(type) && Math.abs(dx) + Math.abs(dz) === 1 && neighbor.type === type) return null;
  }
  return isPastureTile(type) ? 'Die Weide braucht einen angrenzenden Weg oder eine direkt anschließende Weide derselben Tierart.'
    : 'Das Hofgebäude braucht einen angrenzenden Feldweg, Steinweg oder eine Brücke.';
}
