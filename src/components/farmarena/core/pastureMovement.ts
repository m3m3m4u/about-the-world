import { stepChicken } from './chickenMovement';

/** Walk only through shared edges of pasture cells, never diagonally across fences or stalls. */
export interface PastureWalkCell { x: number; z: number }
export interface PastureNavigation {
  cells: Map<string, PastureWalkCell>;
  neighbors: Map<string, string[]>;
}
const keyOf = ({ x, z }: PastureWalkCell) => `${x},${z}`;

/** Keep the chicken model and its movement footprint in proportion. */
export const CHICKEN_SCALE = 0.65;

export function createPastureNavigation(cells: PastureWalkCell[]): PastureNavigation {
  const byKey = new Map(cells.map(cell => [keyOf(cell), cell]));
  const neighbors = new Map<string, string[]>();
  for (const [key, { x, z }] of byKey) {
    neighbors.set(key, [{ x: x - 1, z }, { x: x + 1, z }, { x, z: z - 1 }, { x, z: z + 1 }]
      .map(keyOf).filter(next => byKey.has(next)));
  }
  return { cells: byKey, neighbors };
}

export function planPastureWalk(nav: PastureNavigation, start: PastureWalkCell, random: number): PastureWalkCell[] {
  const startKey = keyOf(start);
  if (!nav.cells.has(startKey)) return [];
  const parents = new Map<string, string | null>([[startKey, null]]);
  const queue = [startKey];
  for (let i = 0; i < queue.length; i++) {
    for (const next of nav.neighbors.get(queue[i]) || []) {
      if (parents.has(next)) continue;
      parents.set(next, queue[i]);
      queue.push(next);
    }
  }
  const destinations = queue.slice(1);
  if (!destinations.length) return [start];
  let target = destinations[Math.min(destinations.length - 1, Math.floor(Math.max(0, random) * destinations.length))];
  const route: PastureWalkCell[] = [];
  while (target !== startKey) {
    route.push(nav.cells.get(target)!);
    target = parents.get(target)!;
  }
  return [start, ...route.reverse()];
}

export interface PastureWalker {
  x: number;
  z: number;
  cell: PastureWalkCell;
  route: PastureWalkCell[];
  waypoint: number;
  pause: number;
  seed: number;
  speed: number;
  moving: number;
  distance: number;
  heading: number;
  wanderRadius: number;
  targetX: number;
  targetZ: number;
  chickenPath?: Array<{ x: number; z: number }>;
}

function randomFor(walker: PastureWalker) {
  walker.seed = (Math.imul(walker.seed, 1664525) + 1013904223) >>> 0;
  return walker.seed / 4294967296;
}

export function createPastureWalker(cell: PastureWalkCell, seed: number, speed: number): PastureWalker {
  const wanderRadius = speed > 0.32 ? 0.36 : speed > 0.25 ? 0.1 : 0.035;
  return { x: cell.x + 0.5 + Math.sin(seed) * wanderRadius, z: cell.z + 0.5 + Math.cos(seed) * wanderRadius,
    cell, route: [], waypoint: 0, wanderRadius,
    pause: (seed % 17) / 20, seed: seed >>> 0, speed, moving: 0, distance: 0, heading: seed % 6,
    targetX: cell.x + 0.5, targetZ: cell.z + 0.5 };
}

function chooseWalk(walker: PastureWalker, nav: PastureNavigation, herd: PastureWalker[]) {
  let bestScore = -Infinity;
  // Independent offsets spread grazing spots over the tile instead of one diagonal.
  for (let attempt = 0; attempt < 12; attempt++) {
    const route = planPastureWalk(nav, walker.cell, randomFor(walker));
    const last = route[route.length - 1];
    if (!last) return;
    const x = last.x + 0.5 + (randomFor(walker) * 2 - 1) * walker.wanderRadius;
    const z = last.z + 0.5 + (randomFor(walker) * 2 - 1) * walker.wanderRadius;
    let room = Infinity;
    for (const other of herd) {
      if (other === walker) continue;
      room = Math.min(room, Math.hypot(x - other.x, z - other.z),
        Math.hypot(x - other.targetX, z - other.targetZ));
    }
    const score = Math.min(room, 0.6) + Math.min(Math.hypot(x - walker.x, z - walker.z), 0.3) * 0.3;
    if (score > bestScore) {
      bestScore = score;
      walker.route = route;
      walker.targetX = x;
      walker.targetZ = z;
    }
  }
  walker.waypoint = 0;
}

/** Mutable animation state avoids React renders and per-frame pathfinding. */
export function stepPastureWalker(walker: PastureWalker, nav: PastureNavigation, delta: number, herd: PastureWalker[] = []) {
  if (walker.speed > 0.32) { stepChicken(walker, nav, delta, herd); return; }
  const dt = Math.min(Math.max(delta, 0), 0.1);
  walker.moving = 0;
  if (walker.pause > 0) { walker.pause -= dt; return; }
  if (walker.waypoint >= walker.route.length) {
    chooseWalk(walker, nav, herd);
    // The first waypoint gently brings an animal back to its cell center after grazing.
    walker.waypoint = 0;
  }
  const target = walker.route[walker.waypoint];
  if (!target) return;
  const isLast = walker.waypoint === walker.route.length - 1;
  const dx = (isLast ? walker.targetX : target.x + 0.5) - walker.x;
  const dz = (isLast ? walker.targetZ : target.z + 0.5) - walker.z;
  const remaining = Math.hypot(dx, dz);
  // Stop near the grazing spot; insisting on an exact point makes crowded birds
  // fight separation forever. Intermediate waypoints retain precise fence routing.
  const arrivalRadius = isLast && walker.speed > 0.32 ? 0.09 : 0.001;
  if (remaining <= arrivalRadius) {
    walker.cell = target;
    walker.waypoint++;
    if (isLast) walker.pause = walker.speed > 0.32 ? 1.5 + randomFor(walker) * 3 : 0.6 + randomFor(walker) * 2.2;
    return;
  }
  const step = Math.min(remaining, walker.speed * dt);
  if (remaining > 0.001) {
    walker.x += dx / remaining * step;
    walker.z += dz / remaining * step;
    walker.heading = Math.atan2(dx, dz);
    walker.distance += step;
    walker.moving = 1;
  }
  if (remaining <= walker.speed * dt + 0.001) {
    walker.cell = target;
    walker.waypoint++;
    if (walker.waypoint >= walker.route.length) walker.pause = walker.speed > 0.32 ? 1.5 + randomFor(walker) * 3 : 0.6 + randomFor(walker) * 2.2;
  }
}

function hasClearance(nav: PastureNavigation, x: number, z: number, radius: number) {
  if (!nav.cells.has(`${Math.floor(x)},${Math.floor(z)}`)) return false;
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    if (!nav.cells.has(`${Math.floor(x + Math.cos(angle) * radius)},${Math.floor(z + Math.sin(angle) * radius)}`)) return false;
  }
  return true;
}

/** Gentle separation prevents herds from piling up at shared cell centers. */
export function separatePastureWalkers(walkers: PastureWalker[], nav: PastureNavigation, delta: number) {
  const maxPush = Math.min(Math.max(delta, 0), 0.1) * 0.7;
  for (let i = 0; i < walkers.length; i++) {
    for (let j = i + 1; j < walkers.length; j++) {
      const a = walkers[i], b = walkers[j];
      const clearance = a.speed > 0.32 ? 0.19 * CHICKEN_SCALE : a.speed > 0.25 ? 0.32 : 0.42;
      const spacing = a.speed > 0.32 ? 0.28 * CHICKEN_SCALE : a.speed > 0.25 ? 0.46 : 0.64;
      const dx = a.x - b.x, dz = a.z - b.z;
      const distance = Math.hypot(dx, dz);
      if (distance >= spacing) continue;
      const ux = distance > 0.0001 ? dx / distance : Math.sin(i + j);
      const uz = distance > 0.0001 ? dz / distance : Math.cos(i + j);
      const push = Math.min(maxPush, (spacing - distance) * 0.5);
      // Radial separation adds no circular force around a shared destination.
      const sx = ux * push, sz = uz * push;
      if (hasClearance(nav, a.x + sx, a.z + sz, clearance)) { a.x += sx; a.z += sz; }
      if (hasClearance(nav, b.x - sx, b.z - sz, clearance)) { b.x -= sx; b.z -= sz; }
    }
  }
}
