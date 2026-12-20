import civicFootprints from './civicFootprints.json';
import { getLegacyHighwaySize } from './cityHighways';

type Size = { width: number; depth: number };
type Tile = {
  type: string | null;
  rotation: number;
  buildingId?: string;
  isMainTile?: boolean;
  occupiedBy?: { x: number; z: number };
  footprintRotated?: true;
};
type Grid = readonly (readonly Tile[])[];

const enlargedLots: Readonly<Partial<Record<string, Size>>> = {
  ...civicFootprints,
  'rail-station': { width: 2, depth: 2 },
  'rail-ramp': { width: 2, depth: 1 },
};

export function getLegacyCivicSize(type: string, rotation = 0): Size | undefined {
  if (!Object.hasOwn(enlargedLots, type)) return;
  if (type === 'rail-station') return rotation % 180 === 0 ? { width: 2, depth: 1 } : { width: 1, depth: 2 };
  if (type === 'rail-ramp') return { width: 1, depth: 1 };
  if (type !== 'city-n') return { width: 2, depth: 2 };
  return rotation % 180 === 0 ? { width: 3, depth: 2 } : { width: 2, depth: 3 };
}

function ownsPlotCorner(grid: Grid, x: number, z: number, size: Size) {
  const anchor = grid[z]?.[x];
  const cell = grid[z + size.depth - 1]?.[x + size.width - 1];
  return Boolean(anchor && cell && cell.type === anchor.type && !cell.isMainTile && (
    (cell.occupiedBy?.x === x && cell.occupiedBy.z === z) ||
    (anchor.buildingId && cell.buildingId === anchor.buildingId)
  ));
}

// Saved cities already record which cells belong to each building. Keep that
// footprint rather than resizing old buildings into adjacent streets or lots.
export function getPlacedCivicPlot(grid: Grid, x: number, z: number, type: string) {
  const anchor = grid[z]?.[x];
  const oldSize = getLegacyCivicSize(type);
  if (!anchor || !oldSize) return;
  const base = enlargedLots[type]!;
  const size = type === 'rail-ramp' && anchor.rotation % 180 !== 0 ? { width: base.depth, depth: base.width } : base;
  if (ownsPlotCorner(grid, x, z, size)) return { ...size, legacyCivic: false, fitScale: 1 };
  const turned = anchor.rotation % 180 !== 0;
  const rotatedSize = getLegacyCivicSize(type, anchor.rotation)!;
  const occupied = turned && ownsPlotCorner(grid, x, z, rotatedSize) ? rotatedSize : oldSize;
  const fitScale = Math.min(1, occupied.width / rotatedSize.width, occupied.depth / rotatedSize.depth);
  return { ...occupied, legacyCivic: true, fitScale };
}

type PlacedCityPlot = Size & { legacyCivic: boolean; fitScale: number; legacyHighway?: true };

export function getPlacedCityPlot(grid: Grid, x: number, z: number, type: string, base: Size): PlacedCityPlot {
  const civic = getPlacedCivicPlot(grid, x, z, type);
  if (civic) return civic;

  const anchor = grid[z]?.[x];
  const oldHighway = getLegacyHighwaySize(type, anchor?.rotation);
  if (anchor && oldHighway) {
    const size = anchor.rotation % 180 === 0 ? base : { width: base.depth, depth: base.width };
    return ownsPlotCorner(grid, x, z, size)
      ? { ...size, legacyCivic: false, fitScale: 1 }
      : { ...oldHighway, legacyCivic: false, fitScale: 1, legacyHighway: true };
  }
  if (!anchor || base.width === base.depth || anchor.rotation % 180 === 0) {
    return { ...base, legacyCivic: false, fitScale: 1 };
  }
  const turned = { width: base.depth, depth: base.width };
  if (anchor.footprintRotated || ownsPlotCorner(grid, x, z, turned)) {
    return { ...turned, legacyCivic: false, fitScale: 1 };
  }
  return { ...base, legacyCivic: false, fitScale: Math.min(base.width / turned.width, base.depth / turned.depth) };
}
