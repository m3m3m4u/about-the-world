import { getBuildingSize } from '@/components/arena/digitalarena/buildingData';
import { isCityBuildingAnchor } from './cityPopulation';
import { hasCityWater } from './cityWater';
import { getRoadConnections, type RoadCell } from './cityRoads';

type Cell = { x: number; z: number };
type Grid = readonly (readonly (RoadCell & { waterUnderBridge?: true })[])[];

export type WaterRoute = { id: string; points: Cell[]; bonus: number };
export const portDescriptions = {
  'cargo-port': 'Baue am Ufer. Die Kaiseite mit den Pollern muss am Wasser liegen.',
  'ferry-dock': 'Die Rampe zeigt zum Wasser, die Zufahrt schließt hinten an eine Straße an.',
};
type PortType = keyof typeof portDescriptions;

export function isCityPort(type: string | null | undefined): type is PortType {
  return Boolean(type && Object.hasOwn(portDescriptions, type));
}

const directions = [{ x: 0, z: 1 }, { x: 1, z: 0 }, { x: 0, z: -1 }, { x: -1, z: 0 }];
const cellKey = ({ x, z }: Cell) => `${x}:${z}`;

export function getPortPlacementRotation(canPlace: (rotation: number) => boolean) {
  return [0, 90, 180, 270].find(canPlace) ?? 0;
}

export function getPortBerth(grid: Grid, { x, z }: Cell, rotation: number) {
  const { width, depth } = getBuildingSize('cargo-port', rotation);
  const direction = directions[((rotation % 360 + 360) % 360) / 90];
  if (!direction) return null;
  const alongX = direction.z !== 0;
  const edgeX = direction.x === 1 ? x + width : x + direction.x;
  const edgeZ = direction.z === 1 ? z + depth : z + direction.z;
  let coveredBerth = null;
  for (let offset = 0; offset < (alongX ? width : depth); offset++) {
    const cell = {
      x: edgeX + (alongX ? offset : 0),
      z: edgeZ + (alongX ? 0 : offset),
    };
    const tile = grid[cell.z]?.[cell.x];
    if (!hasCityWater(tile)) continue;
    const berth = { cell, dock: { x: cell.x + 0.5 - direction.x * 0.2, z: cell.z + 0.5 - direction.z * 0.2 } };
    if (tile?.type === 'water') return berth;
    coveredBerth ??= berth;
  }
  return coveredBerth;
}

function getFerryBerth(grid: Grid, { x, z }: Cell, rotation: number) {
  const direction = directions[((rotation % 360 + 360) % 360) / 90];
  if (!direction) return null;
  const cell = { x: x + direction.x, z: z + direction.z };
  if (grid[cell.z]?.[cell.x]?.type !== 'water') return null;
  return { cell, dock: { x: cell.x + 0.5 - direction.x * 0.17, z: cell.z + 0.5 - direction.z * 0.17 } };
}

export function getPortPlacementIssue(grid: Grid, cell: Cell, type: PortType, rotation: number) {
  if (type === 'cargo-port') {
    return getPortBerth(grid, cell, rotation) ? null : 'Die Kaiseite des Hafens muss am Wasser liegen.';
  }
  if (!getFerryBerth(grid, cell, rotation)) return 'Die Rampe des Fähranlegers muss an freiem Wasser liegen.';
  if (!getRoadConnections(grid, type, cell, rotation).length) return 'Hinter dem Fähranleger fehlt eine passende Straßenzufahrt.';
  return null;
}

type Berth = NonNullable<ReturnType<typeof getPortBerth>> & { id: string };

// Find the closest unserved berth through connected water, including under bridges.
function findWaterRoute(grid: Grid, source: Berth, waiting: Map<string, Berth[]>, bonusForLength: (length: number) => number) {
  const queue = [{ ...source.cell, previous: -1 }];
  const seen = new Set([cellKey(source.cell)]);
  for (let index = 0; index < queue.length; index++) {
    const cell = queue[index];
    const destination = waiting.get(cellKey(cell))?.[0];
    if (destination) {
      const waterway: Cell[] = [];
      for (let step = index; step !== -1; step = queue[step].previous) {
        waterway.push({ x: queue[step].x + 0.5, z: queue[step].z + 0.5 });
      }
      const route: WaterRoute = {
        id: [source.id, destination.id].sort().join('-'),
        points: [source.dock, ...waterway.reverse(), destination.dock],
        bonus: bonusForLength(waterway.length),
      };
      return { route, destination };
    }
    for (const dir of directions) {
      const next = { x: cell.x + dir.x, z: cell.z + dir.z };
      const key = cellKey(next);
      if (seen.has(key) || !hasCityWater(grid[next.z]?.[next.x])) continue;
      seen.add(key);
      queue.push({ ...next, previous: index });
    }
  }
  return null;
}

function getWaterRoutes(grid: Grid, type: PortType, getBerth: typeof getPortBerth, bonusForLength: (length: number) => number) {
  const berths: Berth[] = [];
  const waiting = new Map<string, Berth[]>();
  grid.forEach((row, z) => row.forEach((tile, x) => {
    if (tile.type !== type || !isCityBuildingAnchor(tile)) return;
    const berth = getBerth(grid, { x, z }, tile.rotation);
    if (!berth) return;
    const port = { ...berth, id: cellKey({ x, z }) };
    berths.push(port);
    const key = cellKey(port.cell);
    const atCell = waiting.get(key) ?? [];
    atCell.push(port);
    waiting.set(key, atCell);
  }));

  const routes: WaterRoute[] = [];
  for (const berth of berths) {
    let source = berth;
    while (waiting.size) {
      const key = cellKey(source.cell);
      const atCell = waiting.get(key);
      if (!atCell?.includes(source)) break;
      if (atCell.length === 1) waiting.delete(key);
      else waiting.set(key, atCell.filter(port => port !== source));
      if (!waiting.size) break;
      const link = findWaterRoute(grid, source, waiting, bonusForLength);
      if (!link) break;
      routes.push(link.route);
      source = link.destination;
    }
  }
  return routes;
}

export function getCityShipping(grid: Grid) {
  return getWaterRoutes(grid, 'cargo-port', getPortBerth, length => 18 + Math.min(length, 20) * 2);
}

export function getCityFerryRoutes(grid: Grid) {
  return getWaterRoutes(grid, 'ferry-dock', (terrain, cell, rotation) => {
    const berth = getFerryBerth(terrain, cell, rotation);
    return berth && getRoadConnections(terrain, 'ferry-dock', cell, rotation).length ? berth : null;
  }, length => 26 + Math.min(length, 12) * 2);
}
