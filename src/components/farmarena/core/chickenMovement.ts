import type { PastureNavigation, PastureWalker } from './pastureMovement';

type Point = { x: number; z: number };
type Spot = Point & { key: string; neighbors: string[] };
const BODY_RADIUS = 0.125;
// Includes the beak and tail at the current model scale, not just the torso.
const PERSONAL_SPACE = 0.25;
const SPOTS_PER_SIDE = 6;
const graphs = new WeakMap<PastureNavigation, Map<string, Spot>>();

function spotsFor(nav: PastureNavigation) {
  let spots = graphs.get(nav);
  if (spots) return spots;
  spots = new Map();
  for (const cell of nav.cells.values()) {
    for (let j = 0; j < SPOTS_PER_SIDE; j++) for (let i = 0; i < SPOTS_PER_SIDE; i++) {
      const gx = cell.x * SPOTS_PER_SIDE + i, gz = cell.z * SPOTS_PER_SIDE + j;
      const key = `${gx},${gz}`;
      spots.set(key, { key, x: cell.x + 0.14 + i * 0.144, z: cell.z + 0.14 + j * 0.144,
        neighbors: [-1, 0, 1].flatMap(dx => [-1, 0, 1].filter(dz => dx !== 0 || dz !== 0).map(dz => `${gx + dx},${gz + dz}`)) });
    }
  }
  graphs.set(nav, spots);
  return spots;
}

function random(walker: PastureWalker) {
  walker.seed = (Math.imul(walker.seed, 1664525) + 1013904223) >>> 0;
  return walker.seed / 4294967296;
}

function clearPoint(point: Point, walker: PastureWalker, nav: PastureNavigation, herd: PastureWalker[]) {
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    if (!nav.cells.has(`${Math.floor(point.x + Math.cos(angle) * BODY_RADIUS)},${Math.floor(point.z + Math.sin(angle) * BODY_RADIUS)}`)) return false;
  }
  return herd.every(other => other === walker || Math.hypot(point.x - other.x, point.z - other.z) >= PERSONAL_SPACE - 1e-8);
}

function clearSegment(from: Point, to: Point, walker: PastureWalker, nav: PastureNavigation, herd: PastureWalker[]) {
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.04));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!clearPoint({ x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t }, walker, nav, herd)) return false;
  }
  return true;
}

/** Choose separate starting places rather than spawning the flock on a shared ring. */
export function initializeChickenHerd(walkers: PastureWalker[], nav: PastureNavigation) {
  const placed: PastureWalker[] = [];
  for (const walker of walkers) {
    if (walker.speed <= 0.32) continue;
    const spots = [0.2, 0.5, 0.8].flatMap(x => [0.2, 0.5, 0.8].map(z => ({ x: walker.cell.x + x, z: walker.cell.z + z })));
    spots.sort((a, b) => Math.hypot(a.x - walker.x, a.z - walker.z) - Math.hypot(b.x - walker.x, b.z - walker.z));
    const spot = spots.find(candidate => clearPoint(candidate, walker, nav, placed));
    if (spot) { walker.x = spot.x; walker.z = spot.z; }
    walker.targetX = walker.x; walker.targetZ = walker.z;
    placed.push(walker);
  }
}

function planWalk(walker: PastureWalker, nav: PastureNavigation, herd: PastureWalker[]) {
  const spots = spotsFor(nav);
  const starts = [...spots.values()].filter(spot => Math.floor(spot.x) === Math.floor(walker.x) && Math.floor(spot.z) === Math.floor(walker.z))
    .sort((a, b) => Math.hypot(a.x - walker.x, a.z - walker.z) - Math.hypot(b.x - walker.x, b.z - walker.z));
  const start = starts.find(spot => clearSegment(walker, spot, walker, nav, herd));
  if (!start) return [];
  const parents = new Map<string, string | null>([[start.key, null]]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    for (const key of queue[i].neighbors) {
      if (parents.has(key)) continue;
      const next = spots.get(key);
      if (!next || !clearSegment(queue[i], next, walker, nav, herd)) continue;
      parents.set(key, queue[i].key);
      queue.push(next);
    }
  }
  const destinations = queue.filter(spot => Math.hypot(spot.x - walker.x, spot.z - walker.z) > 0.08
    && herd.every(other => other === walker || Math.hypot(spot.x - other.targetX, spot.z - other.targetZ) >= PERSONAL_SPACE));
  if (!destinations.length) return [];
  const target = destinations[Math.floor(random(walker) * destinations.length)];
  walker.targetX = target.x; walker.targetZ = target.z;
  const route: Point[] = [];
  let key: string | null = target.key;
  while (key !== null) { route.push(spots.get(key)!); key = parents.get(key)!; }
  route.reverse();
  // Straighten the small navigation grid so birds walk naturally across open grass.
  const path: Point[] = [];
  let from: Point = walker;
  for (let i = 0; i < route.length;) {
    let last = i;
    while (last + 1 < route.length && clearSegment(from, route[last + 1], walker, nav, herd)) last++;
    path.push(route[last]); from = route[last]; i = last + 1;
  }
  return path;
}

/** Check the space ahead before moving. A blocked bird waits and picks a new route. */
export function stepChicken(walker: PastureWalker, nav: PastureNavigation, delta: number, herd: PastureWalker[]) {
  const dt = Math.min(Math.max(delta, 0), 0.1);
  walker.moving = 0;
  if (walker.pause > 0) { walker.pause = Math.max(0, walker.pause - dt); return; }
  if (!walker.chickenPath?.length) {
    walker.chickenPath = planWalk(walker, nav, herd);
    if (!walker.chickenPath.length) {
      walker.targetX = walker.x; walker.targetZ = walker.z;
      walker.pause = 0.8 + random(walker) * 1.2;
      return;
    }
  }
  const target = walker.chickenPath[0];
  const dx = target.x - walker.x, dz = target.z - walker.z;
  const remaining = Math.hypot(dx, dz);
  if (remaining < 0.001) { walker.chickenPath.shift(); return; }
  const step = Math.min(remaining, walker.speed * dt);
  const next = { x: walker.x + dx / remaining * step, z: walker.z + dz / remaining * step };
  if (!clearSegment(walker, next, walker, nav, herd)) {
    // Keep the current heading while waiting; never chase a blocked point in circles.
    walker.chickenPath = [];
    walker.targetX = walker.x; walker.targetZ = walker.z;
    walker.pause = 0.6 + random(walker) * 1.4;
    return;
  }
  walker.x = next.x; walker.z = next.z;
  walker.cell = { x: Math.floor(next.x), z: Math.floor(next.z) };
  walker.heading = Math.atan2(dx, dz);
  walker.distance += step; walker.moving = 1;
  if (remaining <= step + 0.001) {
    walker.chickenPath.shift();
    if (!walker.chickenPath.length) walker.pause = 2 + random(walker) * 4;
  }
}
