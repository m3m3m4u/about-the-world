import { buildingData, getBuildingSize } from '@/components/arena/digitalarena/buildingData';
import type { BuildingType, GridCell } from '@/components/arena/digitalarena/types';
import { canUseCityCell, hasCityWater, isCityBridge, placeCityTile, removeCityTile } from './cityWater';
import { isCityBuildingAnchor } from './cityPopulation';
import { getPortPlacementIssue, isCityPort } from './cityShipping';
import { getPlacedCityPlot } from '@/components/arena/civicPlots';
import { isPrestigeBuildingType, prestigeBuildings } from '@/components/arena/cityPrestige';
import { getTransportOverlap, getUnderpassRailRotation } from '@/components/arena/cityCrossings';
import { getRoadConnections, isCityStreetFrontage, type RoadCell } from './cityRoads';
import { getGroundRailDirections } from './cityRail';

type Plot = { x: number; z: number };

export function canMoveCityType(type: BuildingType) {
  const category = buildingData[type]?.category;
  return category === 'building' || category === 'port' || (category === 'rail' && type !== 'rail-crossing') || (category === 'decoration' && type !== 'light-square');
}

export function getCityMoveSource(grid: GridCell[][], { x, z }: Plot) {
  const main = grid[z]?.[x];
  if (!isCityBuildingAnchor(main) || main.transportUnder || !canMoveCityType(main.type)) return null;
  const { width, depth, legacyCivic } = getPlacedCityPlot(grid, x, z, main.type, getBuildingSize(main.type));
  const cleared = [...grid];
  for (let dz = 0; dz < depth; dz++) {
    if (!grid[z + dz]) return null;
    const row = [...grid[z + dz]];
    for (let dx = 0; dx < width; dx++) {
      const cell = row[x + dx];
      if (cell?.type !== main.type) return null;
      const pointsToAnchor = cell.occupiedBy?.x === x && cell.occupiedBy.z === z;
      const sharesId = Boolean(main.buildingId && cell.buildingId === main.buildingId);
      if ((dx || dz) && (cell.isMainTile || (!pointsToAnchor && !sharesId))) return null;
      row[x + dx] = removeCityTile(cell);
    }
    cleared[z + dz] = row;
  }
  return { main, cleared, width, depth, legacyCivic };
}

// Call only after validation on the same grid snapshot.
export function writeCityPlot(grid: GridCell[][], { x, z }: Plot, type: BuildingType, rotation: number, buildingId?: string, legacyCivic = false) {
  const { width, depth } = getBuildingSize(type, rotation, legacyCivic);
  const footprintRotated = rotation % 180 !== 0 && width !== depth;
  const result = [...grid];
  for (let dz = 0; dz < depth; dz++) {
    const row = [...grid[z + dz]];
    for (let dx = 0; dx < width; dx++) {
      row[x + dx] = placeCityTile(row[x + dx], {
        type, rotation, buildingId, isMainTile: dx === 0 && dz === 0, occupiedBy: { x, z },
        ...(footprintRotated && { footprintRotated: true }),
      });
    }
    result[z + dz] = row;
  }
  return result;
}

export function moveCityPlot(grid: GridCell[][], source: Plot, target: Plot, rotation: number, original: GridCell) {
  const move = getCityMoveSource(grid, source);
  if (!move || move.main !== original || getCityPlotIssue(move.cleared, target.x, target.z, move.main.type, rotation, move.legacyCivic)) return null;
  return writeCityPlot(move.cleared, target, move.main.type, rotation, move.main.buildingId, move.legacyCivic);
}

export function hasCityRoadNeighbor(grid: readonly (readonly RoadCell[])[], x: number, z: number, size: { width: number; depth: number }) {
  // Ein Gebäude braucht eine echte Straßenkante. Diagonal angrenzende
  // Felder und Laternen zählen nicht als Straßenanschluss.
  const edges = [
    ...Array.from({ length: size.width }, (_, offset) => ({ x: x + offset, z: z - 1 })),
    ...Array.from({ length: size.width }, (_, offset) => ({ x: x + offset, z: z + size.depth })),
    ...Array.from({ length: size.depth }, (_, offset) => ({ x: x - 1, z: z + offset })),
    ...Array.from({ length: size.depth }, (_, offset) => ({ x: x + size.width, z: z + offset })),
  ];
  return edges.some(({ x: edgeX, z: edgeZ }) => isCityStreetFrontage(grid[edgeZ]?.[edgeX]));
}

export function getCityCellPlacementIssue(grid: readonly (readonly RoadCell[])[], x: number, z: number, type: string, rotation: number) {
  const cell = grid[z]?.[x];
  if (canUseCityCell(cell, type)) return null;
  const overlap = cell && getTransportOverlap(cell, type);
  if (overlap === 'under') return null;
  if (overlap === 'cover') {
    const alongX = getUnderpassRailRotation(type, rotation) === 0;
    const aligned = cell.type === 'road-straight'
      ? getRoadConnections(grid, 'road-straight', { x, z }, cell.rotation).every(port => Boolean(port.dz) === alongX)
      : getGroundRailDirections(grid, { x, z }).every(direction => (direction % 2 === 0) === alongX);
    return aligned ? null : 'Drehe das Bauteil. Die vorhandene Strecke muss gerade durch die Kreuzung führen.';
  }
  if (type !== 'water' && !isCityBridge(type) && hasCityWater(cell)) return 'Über Wasser kannst du nur Brückenteile bauen.';
  if (type === 'water' && hasCityWater(cell)) return 'Hier ist bereits Wasser.';
  return 'Mindestens ein Feld ist bereits belegt.';
}

export function getPrestigePlacementIssue(grid: readonly (readonly RoadCell[])[], type: string) {
  if (!isPrestigeBuildingType(type)) return null;
  if (!grid.some(row => row.some(cell => isCityBuildingAnchor(cell) && cell.type === type))) return null;
  return `„${prestigeBuildings[type].name}“ steht bereits in dieser Stadt.`;
}

export function getCityPlacementIssue(grid: readonly (readonly RoadCell[])[], x: number, z: number, type: BuildingType, rotation: number) {
  return getPrestigePlacementIssue(grid, type) ?? getCityPlotIssue(grid, x, z, type, rotation);
}

// Moving an existing plot does not create another building, even in older cities with duplicates.
export function getCityPlotIssue(grid: readonly (readonly RoadCell[])[], x: number, z: number, type: BuildingType, rotation: number, legacyCivic = false) {
  const size = getBuildingSize(type, rotation, legacyCivic);
  if (x < 0 || z < 0 || x + size.width > grid.length || z + size.depth > grid.length) {
    return 'Das Bauteil ragt über den Kartenrand.';
  }

  for (let dz = 0; dz < size.depth; dz++) {
    for (let dx = 0; dx < size.width; dx++) {
      const issue = getCityCellPlacementIssue(grid, x + dx, z + dz, type, rotation);
      if (issue) return issue;
    }
  }

  const category = buildingData[type]?.category;
  if (isCityPort(type)) return getPortPlacementIssue(grid, { x, z }, type, rotation);
  if (category === 'road' || category === 'rail' || category === 'decoration' || category === 'terrain') return null;
  return hasCityRoadNeighbor(grid, x, z, size) ? null : 'Straßenanschluss fehlt. Wähle einen Bauplatz neben einer Straße.';
}
