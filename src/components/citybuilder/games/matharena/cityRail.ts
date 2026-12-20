import { getBuildingSize } from "@/components/arena/digitalarena/buildingData";
import { isRailBuilding, isRailStop, type RailBuildingType } from "@/components/arena/cityRailTypes";
import { getUnderpassRail, type UnderpassTile } from "@/components/arena/cityCrossings";
import { hasCityWater, placeCityTile } from "./cityWater";
import { getPlacedCityPlot } from "@/components/arena/civicPlots";
import { isCityBuildingAnchor } from "./cityPopulation";

type Cell = { x: number; z: number };
type RailCell = { type: string | null; rotation: number; isMainTile?: boolean; occupiedBy?: Cell; transportUnder?: UnderpassTile; waterUnderBridge?: true };
type Grid = readonly (readonly RailCell[])[];
export type RailDirection = 0 | 1 | 2 | 3;
export const railDirections = [0, 1, 2, 3] as const;
export const railVectors = [{ x: 1, z: 0 }, { x: 0, z: 1 }, { x: -1, z: 0 }, { x: 0, z: -1 }] as const;
export const oppositeRailDirection = (direction: RailDirection) => (direction ^ 2) as RailDirection;
export const RAIL_BRIDGE_HEIGHT = 0.5;

export type RailTile = Cell & {
  key: string;
  type: RailBuildingType;
  rotation: number;
  width: number;
  depth: number;
  connections: RailDirection[];
  fixedAxis?: boolean;
  overRoad?: boolean;
  overWater?: boolean;
};

export type RailLine = {
  id: string;
  fields: number;
  stations: number;
  stops: number;
  bonus: number;
  branched: boolean;
  legs: RailTile[][];
};

function railKey({ x, z }: Cell) {
  return `${x}:${z}`;
}

export function createRailTile(cell: Cell, type: RailBuildingType, rotation: number, size = getBuildingSize(type, rotation)): RailTile {
  return { ...cell, key: railKey(cell), type, rotation, width: size.width, depth: size.depth, connections: [] };
}

function readRailTile(grid: Grid, cell: Cell, type: RailBuildingType, rotation: number) {
  const atCell = grid[cell.z]?.[cell.x];
  const underpass = getUnderpassRail(atCell);
  if (underpass) return { ...createRailTile(cell, underpass.type, underpass.rotation), fixedAxis: true };
  const size = getPlacedCityPlot(grid, cell.x, cell.z, type, getBuildingSize(type));
  return {
    ...createRailTile(cell, type, rotation, size),
    overRoad: type === "rail-bridge" && atCell?.transportUnder?.type === "road-straight",
    overWater: type === "rail-bridge" && hasCityWater(atCell),
  };
}

// The square station reserves one row for rail and the other for its building.
// The occupied track row follows the station around when it is rotated.
export function getRailCorridor(tile: RailTile) {
  const { x, z, width, depth } = tile;
  if (tile.type !== "rail-station" || width !== 2 || depth !== 2) return { x, z, width, depth };
  const angle = ((tile.rotation % 360) + 360) % 360;
  const horizontal = angle % 180 === 0;
  return { x: x + Number(angle === 270), z: z + Number(angle === 180), width: horizontal ? 2 : 1, depth: horizontal ? 1 : 2 };
}

function railAxis({ rotation }: RailTile): [RailDirection, RailDirection] {
  return rotation % 180 === 0 ? [0, 2] : [1, 3];
}

function ports(tile: RailTile) {
  return tile.type === "rail-track" && !tile.fixedAxis ? railDirections : railAxis(tile);
}

export function railEndpoint(tile: RailTile, direction: RailDirection) {
  const vector = railVectors[direction];
  const { x, z, width, depth } = getRailCorridor(tile);
  // The unrotated ramp climbs toward +X; a positive model rotation turns +X toward -Z.
  const rampTop = ((-Math.round(tile.rotation / 90) % 4) + 4) % 4;
  const elevated = tile.type === "rail-bridge" || (tile.type === "rail-ramp" && direction === rampTop);
  return {
    x: x + width / 2 * (1 + vector.x),
    y: elevated ? RAIL_BRIDGE_HEIGHT : 0,
    z: z + depth / 2 * (1 + vector.z),
  };
}

function getRailLinks(grid: Grid, tile: RailTile) {
  return ports(tile).flatMap(direction => {
    const edge = railEndpoint(tile, direction);
    const vector = railVectors[direction];
    const x = Math.floor(edge.x + vector.x * 0.01);
    const z = Math.floor(edge.z + vector.z * 0.01);
    const neighbor = grid[z]?.[x];
    if (!neighbor) return [];
    const underpass = getUnderpassRail(neighbor);
    const type = underpass?.type ?? neighbor.type;
    if (!isRailBuilding(type)) return [];
    const anchor = underpass ? { x, z } : neighbor.occupiedBy ?? { x, z };
    const next = readRailTile(grid, anchor, type, neighbor.rotation);
    const opposite = oppositeRailDirection(direction);
    if (!ports(next).includes(opposite)) return [];
    const pair = railEndpoint(next, opposite);
    return edge.x === pair.x && edge.z === pair.z && edge.y === pair.y ? [{ direction, key: next.key }] : [];
  });
}

export function getGroundRailDirections(grid: Grid, cell: Cell) {
  return getRailLinks(grid, createRailTile(cell, "rail-track", 0)).map(link => link.direction);
}

export function getRailPlacementRotation(grid: Grid, cell: Cell, type: RailBuildingType, canPlace: (rotation: number) => boolean, legacy = false) {
  if (type === "rail-track") return { rotation: 0, connected: getRailLinks(grid, createRailTile(cell, type, 0)).length > 0 };
  const angles = type === "rail-ramp" || (type === "rail-station" && !legacy) ? [0, 90, 180, 270] : [0, 90];
  let best = { rotation: 0, count: -1 };
  for (const rotation of angles) {
    if (!canPlace(rotation)) continue;
    const tile = createRailTile(cell, type, rotation, getBuildingSize(type, rotation, legacy));
    const count = getRailLinks(grid, tile).length;
    if (count > best.count) best = { rotation, count };
  }
  return { rotation: best.rotation, connected: best.count > 0 };
}

export function railShapePairs(tile: RailTile): [RailDirection, RailDirection][] {
  if (tile.type !== "rail-track" || tile.fixedAxis || !tile.connections.length) return [railAxis(tile)];
  if (tile.connections.length === 1) return [[tile.connections[0], oppositeRailDirection(tile.connections[0])]];
  return tile.connections.flatMap((first, index) =>
    tile.connections.slice(index + 1).map((second): [RailDirection, RailDirection] => [first, second]));
}

// Keep only the corridors that actually connect stops. Unused spurs and unused
// shortcuts do not earn income. The train calls at every stop on the corridor.
function makeLine(root: RailTile, stops: RailTile[], parents: Map<string, RailTile>): RailLine {
  const active = new Map<string, RailTile>([[root.key, root]]);
  const children = new Map<string, RailTile[]>();
  for (const stop of stops) {
    let node = stop;
    while (!active.has(node.key)) {
      active.set(node.key, node);
      const parent = parents.get(node.key)!;
      const siblings = children.get(parent.key) ?? [];
      siblings.push(node);
      children.set(parent.key, siblings);
      node = parent;
    }
  }
  const stations = stops.filter(stop => stop.type === "rail-station").length;
  const halts = stops.length - stations;
  const fields = [...active.values()].reduce((sum, node) => {
    const { width, depth } = getRailCorridor(node);
    return sum + width * depth;
  }, 0);
  const branched = [...children].some(([key, nodes]) => nodes.length + Number(key !== root.key) > 2);
  const legs: RailTile[][] = [];
  let leg = [root];
  const stack = [{ tile: root, next: 0 }];
  while (stack.length) {
    const frame = stack[stack.length - 1];
    const child = children.get(frame.tile.key)?.[frame.next++];
    if (child) stack.push({ tile: child, next: 0 });
    else stack.pop();
    const next = (child ?? stack.at(-1)?.tile);
    if (!next) break;
    leg.push(next);
    if (isRailStop(next.type)) {
      legs.push(leg);
      leg = [next];
    }
  }
  return { id: root.key, fields, stations, stops: halts, bonus: fields * 2 + stations * 18 + halts * 9, branched, legs };
}

export function getCityRailway(grid: Grid) {
  const tiles = new Map<string, RailTile>();
  const links = new Map<string, ReturnType<typeof getRailLinks>>();
  grid.forEach((row, z) => row?.forEach((cell, x) => {
    const underpass = getUnderpassRail(cell);
    if (!underpass && !isCityBuildingAnchor(cell)) return;
    const type = underpass?.type ?? cell.type;
    if (!isRailBuilding(type)) return;
    const tile = readRailTile(grid, { x, z }, type, cell.rotation);
    const neighbors = getRailLinks(grid, tile);
    tile.connections = neighbors.map(({ direction }) => direction);
    tiles.set(tile.key, tile);
    links.set(tile.key, neighbors);
  }));

  const lines: RailLine[] = [];
  const visited = new Set<string>();
  for (const tile of tiles.values()) {
    if (!isRailStop(tile.type) || visited.has(tile.key)) continue;
    const queue = [tile];
    const stops = [tile];
    const parents = new Map<string, RailTile>();
    visited.add(tile.key);
    for (let i = 0; i < queue.length; i++) {
      const from = queue[i];
      for (const { key } of links.get(from.key) ?? []) {
        const next = tiles.get(key);
        if (!next || visited.has(key)) continue;
        visited.add(key);
        queue.push(next);
        parents.set(key, from);
        if (isRailStop(next.type)) stops.push(next);
      }
    }
    if (stops.length >= 2) lines.push(makeLine(tile, stops, parents));
  }
  return {
    tiles,
    lines,
    fields: lines.reduce((sum, line) => sum + line.fields, 0),
    stations: lines.reduce((sum, line) => sum + line.stations + line.stops, 0),
    bonus: lines.reduce((sum, line) => sum + line.bonus, 0),
  };
}

export type CityRailwayLayout = ReturnType<typeof getCityRailway>;

export function getCityRailPreview(grid: Grid, tile: RailTile) {
  const simulated = [...grid];
  for (let z = tile.z; z < tile.z + tile.depth; z++) {
    const row = [...grid[z]];
    for (let x = tile.x; x < tile.x + tile.width; x++) {
      row[x] = placeCityTile(row[x], { type: tile.type, rotation: tile.rotation, isMainTile: x === tile.x && z === tile.z, occupiedBy: { x: tile.x, z: tile.z } });
    }
    simulated[z] = row;
  }
  return getCityRailway(simulated);
}
