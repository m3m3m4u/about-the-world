import { getBuildingSize } from '@/components/arena/digitalarena/buildingData';
import { getPlacedCityPlot } from '@/components/arena/civicPlots';
import type { BuildingType, GridCell } from '@/components/arena/digitalarena/types';
import { getDefaultCityRotation, hasCityWater } from './cityWater';
import { getCrossingRoad, getCrossingRoadRotation, isCityRoadBridge, type UnderpassTile } from '@/components/arena/cityCrossings';
import { getLegacyHighwaySize, isHighway, type HighwayType } from '@/components/arena/cityHighways';

type RoadKind = 'street' | 'highway' | 'transition' | 'entry' | 'exit' | 'dock';
type RoadExit = readonly [x: number, z: number, raised?: boolean, kind?: RoadKind];
export type RoadPort = { x: number; z: number; dx: number; dz: number; raised: boolean; kind: RoadKind; wide?: true };
type CityCell = { x: number; z: number };
export type RoadCell = Pick<GridCell, 'rotation' | 'occupiedBy' | 'footprintRotated' | 'isMainTile' | 'buildingId'> & { type: string | null; transportUnder?: UnderpassTile };
type RoadGrid = readonly (readonly RoadCell[])[];

export function isCityStreetFrontage(cell: RoadCell | undefined) {
  return Boolean((cell?.type?.startsWith('road-') && !isHighway(cell.type)) || getCrossingRoad(cell));
}

export const CITY_ROAD_TOOLS = [
  'road-straight', 'road-roundabout', 'road-split', 'road-curve',
  'road-crossing', 'road-slant', 'road-bridge',
] as const satisfies readonly BuildingType[];

const quarterTurns = [0, 90, 180, 270] as const;
const automaticModels = {
  'road-end': quarterTurns,
  'road-straight': [0, 90],
  'road-bend': quarterTurns,
  'road-intersection': quarterTurns,
  'road-crossroad': [0],
} as const;
type AutomaticRoadType = keyof typeof automaticModels;
type AutomaticModel = { type: AutomaticRoadType; rotation: number };

function isAutomaticRoad(type: string): type is AutomaticRoadType {
  return Object.hasOwn(automaticModels, type);
}

const straight = [[-0.5, 0], [0.5, 0]] as const;
const highwayThrough = [[-1, -0.5, false, 'highway'], [1, -0.5, false, 'highway']] as const;
const wideHighwayExits: Record<HighwayType, readonly RoadExit[]> = {
  'road-highway': [[-0.5, 0, false, 'highway'], [0.5, 0, false, 'highway']],
  'road-highway-curve': [[-1.5, -0.5, false, 'highway'], [0.5, 1.5, false, 'highway']],
  'road-highway-transition': [[-1, -0.5, false, 'transition'], [1, 0, false, 'highway']],
  'road-highway-junction': [
    [-2, 0, false, 'highway'], [2, 0, false, 'highway'],
    [0.5, 2, false, 'entry'], [-0.5, 2, false, 'exit'],
    [-0.5, -2, false, 'entry'], [0.5, -2, false, 'exit'],
  ],
  'road-highway-entry': [...highwayThrough, [-1, 1, false, 'entry']],
  'road-highway-exit': [...highwayThrough, [1, 1, false, 'exit']],
  'road-highway-ramp': [[-1, 0, false, 'highway'], [1, 0, true, 'highway']],
  'road-highway-bridge': [[-0.5, 0, true, 'highway'], [0.5, 0, true, 'highway']],
};
// Connections of the unrotated GLB models, relative to their centers.
const exits: Partial<Record<BuildingType, readonly RoadExit[]>> = {
  'road-straight': straight,
  'road-crossing': straight,
  'road-curve': [[-1, -0.5], [0.5, 1]],
  'road-bend': [[-0.5, 0], [0, 0.5]],
  'road-end': [[0.5, 0]],
  'road-intersection': [...straight, [0, 0.5]],
  'road-crossroad': [...straight, [0, -0.5], [0, 0.5]],
  'road-roundabout': [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]],
  'road-split': [[-0.5, -0.5], [-0.5, 0.5], [0.5, 0]],
  'road-slant': [[-0.5, 0], [0.5, 0, true]],
  'road-slant-down': [[-0.5, 0, true], [0.5, 0]],
  'road-bridge': [[0, -0.5, true], [0, 0.5, true]],
  'road-highway': [[-0.5, 0, false, 'highway'], [0.5, 0, false, 'highway']],
  'road-highway-curve': [[-1, -0.5, false, 'highway'], [0.5, 1, false, 'highway']],
  'road-highway-transition': [[-1, 0, false, 'transition'], [1, 0, false, 'highway']],
  'road-highway-junction': [
    [-2, 0, false, 'highway'], [2, 0, false, 'highway'],
    [0.5, 1.5, false, 'entry'], [-0.5, 1.5, false, 'exit'],
    [-0.5, -1.5, false, 'entry'], [0.5, -1.5, false, 'exit'],
  ],
  'road-highway-entry': [...highwayThrough, [-1, 0.5, false, 'entry']],
  'road-highway-exit': [...highwayThrough, [1, 0.5, false, 'exit']],
  'road-highway-ramp': [[-1, 0, false, 'highway'], [1, 0, true, 'highway']],
  'road-highway-bridge': [[-0.5, 0, true, 'highway'], [0.5, 0, true, 'highway']],
  'ferry-dock': [[0, -0.5, false, 'dock']],
};

export function hasRoadExits(type: string | null): type is BuildingType {
  return type !== null && Object.hasOwn(exits, type);
}

export function roadPorts(type: BuildingType, x: number, z: number, rotation: number, legacyHighway = false): RoadPort[] {
  const { width, depth } = (legacyHighway && getLegacyHighwaySize(type, rotation)) || getBuildingSize(type, rotation);
  const baseWidth = ((legacyHighway && getLegacyHighwaySize(type)) || getBuildingSize(type)).width;
  const wide = isHighway(type) && !legacyHighway;
  const turn = Math.round(rotation / 90);
  const cos = [1, 0, -1, 0][((turn % 4) + 4) % 4];
  const sin = [0, 1, 0, -1][((turn % 4) + 4) % 4];
  return (wide ? wideHighwayExits[type] : exits[type] ?? []).map(([localX, localZ, raised = false, kind = 'street']) => {
    const sideX = Math.abs(localX) === baseWidth / 2 ? Math.sign(localX) : 0;
    const sideZ = sideX ? 0 : Math.sign(localZ);
    return {
      x: x + width / 2 + localX * cos + localZ * sin,
      z: z + depth / 2 + localZ * cos - localX * sin,
      dx: sideX * cos + sideZ * sin,
      dz: sideZ * cos - sideX * sin,
      raised,
      kind,
      ...(wide && kind === 'highway' && { wide: true }),
    };
  });
}

export function matchRoadPorts(port: RoadPort, other: RoadPort) {
  if (port.raised !== other.raised || port.dx !== -other.dx || port.dz !== -other.dz) return false;
  if (port.dx ? port.x !== other.x : port.z !== other.z) return false;
  if (port.kind === 'dock' || other.kind === 'dock') {
    return (port.kind === 'street' || other.kind === 'street') && port.x === other.x && port.z === other.z;
  }
  if (port.kind === 'highway' || other.kind === 'highway') {
    return port.kind === other.kind && port.wide === other.wide && port.x === other.x && port.z === other.z;
  }
  const distance = Math.abs(port.x - other.x) + Math.abs(port.z - other.z);
  return port.kind === 'street' && other.kind === 'street'
    ? distance <= 0.5 // The older street split can reach a slightly offset road.
    : distance === 0 && (port.kind === 'street' || other.kind === 'street');
}

function connectedPort(grid: RoadGrid, port: RoadPort): boolean {
  // The wide end of the split is centered on the seam between two cells.
  return [-0.25, 0.25].some(along => {
    const x = Math.floor(port.x + port.dx * 0.1 + port.dz * along);
    const z = Math.floor(port.z + port.dz * 0.1 + port.dx * along);
    const cell = grid[z]?.[x];
    const crossing = getCrossingRoad(cell);
    if (crossing) return roadPorts(crossing.type, x, z, crossing.rotation)
      .some(other => other.x === port.x && other.z === port.z && matchRoadPorts(port, other));
    if (!cell || !hasRoadExits(cell.type)) return false;
    const type = cell.type;
    const anchor = cell.occupiedBy ?? { x, z };
    const main = grid[anchor.z]?.[anchor.x];
    if (!main || main.type !== type) return false;
    // Regular streets, including older pre-shaped pieces, can open on any ground-level side.
    if (isAutomaticRoad(type)) return roadPorts('road-crossroad', x, z, 0).some(other => matchRoadPorts(port, other));
    // Older rectangular roads could rotate visually without rotating their lot.
    const plot = getPlacedCityPlot(grid, anchor.x, anchor.z, type, getBuildingSize(type));
    if (plot.fitScale < 1) return false;
    return roadPorts(type, anchor.x, anchor.z, main.rotation, plot.legacyHighway).some(other => matchRoadPorts(port, other));
  });
}

export function getRoadConnections(grid: RoadGrid, type: BuildingType, cell: CityCell, rotation: number) {
  const existing = grid[cell.z]?.[cell.x];
  const legacyHighway = existing?.type === type
    && getPlacedCityPlot(grid, cell.x, cell.z, type, getBuildingSize(type)).legacyHighway;
  const ports = isAutomaticRoad(type)
    ? roadPorts('road-crossroad', cell.x, cell.z, 0)
    : roadPorts(type, cell.x, cell.z, rotation, legacyHighway);
  return ports.filter(port => connectedPort(grid, port));
}

function portMask(ports: RoadPort[]) {
  return ports.reduce((mask, { dx, dz }) => mask | (dx === 1 ? 1 : dz === 1 ? 2 : dx === -1 ? 4 : 8), 0);
}

const modelByPorts = new Map<number, AutomaticModel>();
for (const type of Object.keys(automaticModels) as AutomaticModel['type'][]) {
  for (const rotation of automaticModels[type]) {
    modelByPorts.set(portMask(roadPorts(type, 0, 0, rotation)), { type, rotation });
  }
}

// Keep saved IDs unchanged, even for roads placed before automatic connections existed.
export function getAutomaticRoadModel(grid: RoadGrid, cell: CityCell, rotation: number, type: string = 'road-straight'): AutomaticModel | null {
  if (!isAutomaticRoad(type)) return null;
  const overhead = grid[cell.z]?.[cell.x];
  if (type === 'road-straight' && overhead?.type === 'rail-bridge') {
    return { type, rotation: getCrossingRoadRotation(overhead.rotation) };
  }
  const ports = getRoadConnections(grid, type, cell, rotation);
  return modelByPorts.get(portMask(ports)) ?? { type, rotation };
}

export function getRoadPlacementRotation(
  grid: RoadGrid, type: BuildingType, cell: CityCell, canFit: (rotation: number) => boolean,
) {
  const initial = getDefaultCityRotation(type);
  if (!exits[type] || isAutomaticRoad(type)) return initial;

  let best = initial;
  let bestScore = -1;
  for (const turn of quarterTurns) {
    const rotation = (initial + turn) % 360;
    if (!canFit(rotation)) continue;
    const score = getRoadConnections(grid, type, cell, rotation).length;
    if (score > bestScore) {
      best = rotation;
      bestScore = score;
    }
  }
  return best;
}

export function hasCityRiverCrossing(grid: GridCell[][]) {
  function reachesLand(start: RoadPort, bridgeType: BuildingType) {
    let port = start;
    while (true) {
      const x = Math.floor(port.x + port.dx * 0.1);
      const z = Math.floor(port.z + port.dz * 0.1);
      const next = grid[z]?.[x];
      const anchor = next?.occupiedBy ?? { x, z };
      const main = grid[anchor.z]?.[anchor.x];
      if (!main?.type || main.type !== next?.type) return false;
      const { legacyHighway } = getPlacedCityPlot(grid, anchor.x, anchor.z, main.type, getBuildingSize(main.type));
      const ends = roadPorts(main.type, anchor.x, anchor.z, main.rotation, legacyHighway);
      if (!ends.some(end => matchRoadPorts(port, end))) return false;
      if (main.type === bridgeType) {
        port = ends.find(end => end.dx === port.dx && end.dz === port.dz)!;
        continue;
      }
      const foot = ends.find(end => !end.raised && end.kind === port.kind);
      if (!foot) return false;
      const land = grid[Math.floor(foot.z + foot.dz * 0.1)]?.[Math.floor(foot.x + foot.dx * 0.1)];
      return Boolean(land && !hasCityWater(land));
    }
  }

  return grid.some((row, z) => row.some((cell, x) => {
    const type = cell?.type;
    if (!isCityRoadBridge(type) || !hasCityWater(cell)) return false;
    const anchor = cell.occupiedBy ?? { x, z };
    const { legacyHighway } = getPlacedCityPlot(grid, anchor.x, anchor.z, type, getBuildingSize(type));
    return roadPorts(type, anchor.x, anchor.z, cell.rotation, legacyHighway)
      .every(port => reachesLand(port, type));
  }));
}
