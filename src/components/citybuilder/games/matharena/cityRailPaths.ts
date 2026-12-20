import { getRailCorridor, oppositeRailDirection, railEndpoint, railVectors, type RailDirection, type RailTile } from "./cityRail";

export const RAIL_LANE_OFFSET = 0.145;
export const RAIL_SURFACE = 0.063;
export const RAIL_HALF_GAUGE = 0.043;

export function railPlatformDeckLength(tile: RailTile) {
  return tile.type === "rail-station" ? 1.76 : 0.78;
}

export function railPlatformKey(tileKey: string, side: number) {
  return `${tileKey}:${side > 0 ? 1 : 2}`;
}

export function railBlockKey(tile: RailTile, entry: RailDirection, exit: RailDirection) {
  return tile.connections.length > 2 || oppositeRailDirection(entry) !== exit ? tile.key : `${tile.key}:${entry}`;
}

type Point = { x: number; y: number; z: number };
type Sample = Point & { dx: number; dz: number; slope: number };

// Cubic fillets let parallel tracks meet at the edges with the same tangent,
// so the inner and outer rails stay parallel even through a bend.
export function getRailCurve(tile: RailTile, entry: RailDirection, exit: RailDirection): Sample[] {
  const outerFirst = railEndpoint(tile, entry);
  const outerLast = railEndpoint(tile, exit);
  const straight = oppositeRailDirection(entry) === exit;
  const a = railVectors[entry];
  const d = railVectors[exit];
  // A turnout shares a straight throat before its routes fan out.
  const inset = !straight && tile.connections.length > 2 ? 0.10 : 0;
  const first = { x: outerFirst.x - a.x * inset, z: outerFirst.z - a.z * inset };
  const last = { x: outerLast.x - d.x * inset, z: outerLast.z - d.z * inset };
  const length = Math.hypot(last.x - first.x, last.z - first.z);
  const rise = outerLast.y - outerFirst.y;
  const segments = straight && !rise ? Math.round(length * 8) : 16;
  const handle = straight ? length / 3 : (0.5 - inset) * 0.552284;
  const middleA = { x: first.x - a.x * handle, z: first.z - a.z * handle };
  const middleB = { x: last.x - d.x * handle, z: last.z - d.z * handle };

  const curve = Array.from({ length: segments + 1 }, (_, step) => {
    const t = step / segments;
    const s = 1 - t;
    const dx = s * s * (middleA.x - first.x) + 2 * s * t * (middleB.x - middleA.x) + t * t * (last.x - middleB.x);
    const dz = s * s * (middleA.z - first.z) + 2 * s * t * (middleB.z - middleA.z) + t * t * (last.z - middleB.z);
    const norm = Math.hypot(dx, dz);
    return {
      x: s ** 3 * first.x + 3 * s * s * t * middleA.x + 3 * s * t * t * middleB.x + t ** 3 * last.x,
      // Ease into and out of the grade so both ends meet level track.
      y: outerFirst.y + rise * t * t * (3 - 2 * t),
      z: s ** 3 * first.z + 3 * s * s * t * middleA.z + 3 * s * t * t * middleB.z + t ** 3 * last.z,
      dx: dx / norm, dz: dz / norm, slope: rise * 6 * t * s / length,
    };
  });
  return inset ? [
    { ...outerFirst, dx: -a.x, dz: -a.z, slope: 0 },
    ...curve,
    { ...outerLast, dx: d.x, dz: d.z, slope: 0 },
  ] : curve;
}

export function offsetRail(sample: Sample, distance: number): Point {
  return { x: sample.x - sample.dz * distance, y: sample.y, z: sample.z + sample.dx * distance };
}

function directionTo(first: RailTile, next: RailTile): RailDirection {
  const a = getRailCorridor(first);
  const b = getRailCorridor(next);
  const dx = b.x + b.width / 2 - (a.x + a.width / 2);
  const dz = b.z + b.depth / 2 - (a.z + a.depth / 2);
  if (dx) return dx > 0 ? 0 : 2;
  return dz > 0 ? 1 : 3;
}

export function getRailLegSections(leg: RailTile[]) {
  return leg.map((tile, index) => {
    const before = leg[index - 1];
    const after = leg[index + 1];
    const entry = before ? directionTo(tile, before) : oppositeRailDirection(directionTo(tile, after));
    const exit = after ? directionTo(tile, after) : oppositeRailDirection(entry);
    const path = getRailCurve(tile, entry, exit);
    // Both termini are the stopping point in the middle of the platform.
    const mid = Math.floor(path.length / 2);
    const points = path.slice(before ? 0 : mid, after ? undefined : mid + 1)
      .map(sample => offsetRail(sample, RAIL_LANE_OFFSET));
    // At turnouts the lanes can cross. At tight bends long cars can overhang
    // the neighboring track, so reserve both lanes on those pieces as well.
    return { block: railBlockKey(tile, entry, exit), tile, points };
  });
}

export function getRailLegPoints(leg: RailTile[]): Point[] {
  return getRailLegSections(leg).flatMap(({ points }, index) => points.slice(index === 0 ? 0 : 1));
}
