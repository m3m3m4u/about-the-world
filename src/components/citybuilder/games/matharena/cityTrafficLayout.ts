import { getBuildingSize } from '@/components/arena/digitalarena/buildingData';
import { getPlacedCityPlot } from '@/components/arena/civicPlots';
import { getCrossingRoad } from '@/components/arena/cityCrossings';
import { isCityBuildingAnchor } from './cityPopulation';
import { getAutomaticRoadModel, hasRoadExits, matchRoadPorts, roadPorts } from './cityRoads';
import { canDriveTo, makeRoadJourney, type TrafficRoad } from './cityRoadPaths';

function searchRoads(start: TrafficRoad) {
  const queue = [start];
  const before = new Map<TrafficRoad, TrafficRoad>();
  const reached = new Set([start]);
  for (const road of queue) {
    for (const neighbor of road.neighbors.keys()) {
      if (reached.has(neighbor)) continue;
      reached.add(neighbor);
      before.set(neighbor, road);
      queue.push(neighbor);
    }
  }
  function pathTo(end: TrafficRoad) {
    const path = [];
    for (let road: TrafficRoad | undefined = end; road; road = before.get(road)) path.push(road);
    return path;
  }
  return { roads: queue, before, pathTo };
}

// Keep separate arrivals at a junction: passing a ramp can be legal from one
// direction but not from the other.
function searchDrivableEnds(start: TrafficRoad) {
  type Arrival = { road: TrafficRoad; from?: Arrival };
  const queue: Arrival[] = [{ road: start }];
  const entries = new Map<TrafficRoad, Set<TrafficRoad>>();
  let end: Arrival | undefined;
  for (const arrival of queue) {
    const { road, from } = arrival;
    if (road !== start && road.neighbors.size === 1) end = arrival;
    for (const neighbor of road.neighbors.keys()) {
      if (neighbor === start || !canDriveTo(road, neighbor, from?.road)) continue;
      const seen = entries.get(neighbor);
      if (seen?.has(road)) continue;
      if (seen) seen.add(road);
      else entries.set(neighbor, new Set([road]));
      queue.push({ road: neighbor, from: arrival });
    }
  }
  const path = [];
  for (let step = end; step; step = step.from) path.push(step.road);
  return path.reverse();
}

function isDrivable(path: TrafficRoad[], closed: boolean) {
  return path.every((road, index) => {
    const next = path[index + 1] ?? (closed ? path[0] : undefined);
    const previous = path[index - 1] ?? (closed ? path.at(-1) : undefined);
    return !next || canDriveTo(road, next, previous);
  });
}

function findLoop(network: ReturnType<typeof searchRoads>) {
  for (const road of network.roads) {
    for (const neighbor of road.neighbors.keys()) {
      if (network.before.get(road) === neighbor || network.before.get(neighbor) === road) continue;
      const fromRoad = network.pathTo(road);
      const fromNeighbor = network.pathTo(neighbor);
      while (fromRoad.at(-2) && fromRoad.at(-2) === fromNeighbor.at(-2)) {
        fromRoad.pop();
        fromNeighbor.pop();
      }
      const path = [...fromRoad, ...fromNeighbor.slice(0, -1).reverse()];
      if (isDrivable(path, true)) return path;
      const reverse = path.reverse();
      if (isDrivable(reverse, true)) return reverse;
    }
  }
  return [];
}

function buildJourney(path: TrafficRoad[], closed: boolean, center: number) {
  return makeRoadJourney(path.map((road, index) => ({
    road,
    previous: index > 0 ? path[index - 1] : closed ? path.at(-1) : undefined,
    next: index + 1 < path.length ? path[index + 1] : closed ? path[0] : undefined,
  })), closed, center);
}

type RoadGrid = Parameters<typeof getAutomaticRoadModel>[0];

export function getCityTrafficLayout(grid: RoadGrid) {
  const roads = new Map<string, TrafficRoad>();
  const crossings: { x: number; z: number; rotation: number }[] = [];
  const center = grid.length / 2;
  for (let z = 0; z < grid.length; z++) {
    for (let x = 0; x < grid[z].length; x++) {
      const cell = grid[z][x];
      if (!isCityBuildingAnchor(cell)) continue;
      const crossing = getCrossingRoad(cell);
      if (crossing) {
        const id = `${x}:${z}`;
        roads.set(id, { id, type: crossing.type, x: x + 0.5, z: z + 0.5,
          ports: roadPorts(crossing.type, x, z, crossing.rotation), gated: crossing.gated, neighbors: new Map() });
        continue;
      }
      if (!hasRoadExits(cell.type)) continue;
      const { type, rotation = 0 } = cell;
      const { width, depth, fitScale, legacyHighway } = getPlacedCityPlot(grid, x, z, type, getBuildingSize(type));
      // An old split squeezed into an unrotated lot does not reach these ports.
      if (fitScale < 1) continue;
      const model = getAutomaticRoadModel(grid, { x, z }, rotation, type) ?? { type, rotation };
      const ports = roadPorts(model.type, x, z, model.rotation, legacyHighway);
      const id = `${x}:${z}`;
      roads.set(id, { id, type: model.type, x: x + width / 2, z: z + depth / 2, ports, neighbors: new Map() });
      if (type === 'road-crossing') crossings.push({ x: x + 0.5 - center, z: z + 0.5 - center, rotation });
    }
  }

  for (const road of roads.values()) {
    for (const port of road.ports) {
      // Sample both sides of a port on a cell seam, as at the stem of a split.
      for (const along of [-0.25, 0.25]) {
        const x = Math.floor(port.x + port.dx * 0.1 + port.dz * along);
        const z = Math.floor(port.z + port.dz * 0.1 + port.dx * along);
        const anchor = grid[z]?.[x]?.occupiedBy ?? { x, z };
        const neighbor = roads.get(`${anchor.x}:${anchor.z}`);
        if (!neighbor || neighbor === road || road.neighbors.has(neighbor)) continue;
        const opposite = neighbor.ports.find(other => matchRoadPorts(port, other));
        if (!opposite) continue;
        road.neighbors.set(neighbor, port);
        neighbor.neighbors.set(road, opposite);
      }
    }
  }

  const visited = new Set<TrafficRoad>();
  const paths: { path: TrafficRoad[]; closed: boolean }[] = [];
  for (const road of roads.values()) {
    if (visited.has(road)) continue;
    const network = searchRoads(road);
    for (const member of network.roads) visited.add(member);
    const ends = network.roads.filter(member => member.neighbors.size === 1);
    let path: TrafficRoad[] = [];
    for (const start of ends.reverse()) {
      path = searchDrivableEnds(start);
      if (path.length) break;
    }
    if (path.length) {
      const reverse = searchDrivableEnds(path.at(-1)!);
      paths.push({ path: reverse.length >= path.length ? reverse : path, closed: false });
      continue;
    }
    const loop = findLoop(network);
    if (loop.length >= 3) paths.push({ path: loop, closed: true });
  }
  paths.sort((a, b) => b.path.length - a.path.length);
  const makeRoute = ({ path, closed }: (typeof paths)[number]) => ({
    id: path[0].id,
    tiles: path.length,
    journey: buildJourney(path, closed, center),
    returnJourney: path.length >= (closed ? 5 : 3) && isDrivable([...path].reverse(), closed)
      ? buildJourney([...path].reverse(), closed, center) : null,
  });
  const journeys = paths.map(makeRoute);
  const routes = journeys.slice(0, 4);
  const busRoutes = journeys.filter(route => route.tiles >= 3).map((route, index) => ({ ...route, lineNumber: index + 1 }));

  return { roads, center, routes, busRoutes, crossings: crossings.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, 6) };
}

export type CityTrafficLayout = ReturnType<typeof getCityTrafficLayout>;
