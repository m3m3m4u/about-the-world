import { CubicBezierCurve3, LineCurve3, Vector3, type Curve } from 'three';
import type { RoadPort } from './cityRoads';

export type TrafficRoad = {
  id: string;
  type: string;
  x: number;
  z: number;
  ports: RoadPort[];
  neighbors: Map<TrafficRoad, RoadPort>;
  gated?: boolean;
};

export type RoadIndicator = 'turn-left' | 'turn-right';

const laneOffset = 0.17;
const roadHeight = 0.029;
const roundaboutRadius = 0.76;
const quarterCircleHandle = 4 * (Math.SQRT2 - 1) / 3;

export function canDriveTo(road: TrafficRoad, next: TrafficRoad, previous?: TrafficRoad) {
  const entry = previous && road.neighbors.get(previous);
  const exit = road.neighbors.get(next)!;
  const incoming = next.neighbors.get(road)!;
  if (exit.kind === 'entry' || incoming.kind === 'exit') return false;
  if (road.type === 'road-highway-junction' && entry && (entry.kind === 'entry' || exit.kind === 'exit')) {
    // On a full junction, ramps only connect to their right-hand carriageway.
    // The signed cross product works for any placement rotation.
    return entry.dx * exit.dz - entry.dz * exit.dx === -1;
  }
  return !entry || entry.dx !== exit.dx || entry.dz !== exit.dz;
}

export function canTurnAround(road: TrafficRoad, previous: TrafficRoad) {
  return [road.neighbors.get(previous), previous.neighbors.get(road)]
    .every(port => port?.kind === 'street' || port?.kind === 'dock');
}

function roadDirection(port: RoadPort, sign: number) {
  return new Vector3(port.dx * sign, 0, port.dz * sign);
}

function laneAt(road: TrafficRoad, neighbor: TrafficRoad, direction: Vector3) {
  const port = road.neighbors.get(neighbor)!;
  const opposite = neighbor.neighbors.get(road)!;
  // Old split layouts can meet an off-center street. Bring both lanes
  // toward the middle of the shared pavement at that narrow seam.
  const offset = port.wide ? 0.60 : port.kind === 'highway' ? 0.30
    : port.x === opposite.x && port.z === opposite.z ? laneOffset : 0.045;
  return new Vector3(
    (port.x + opposite.x) / 2 - direction.z * offset,
    roadHeight + (port.raised ? 0.5 : 0),
    (port.z + opposite.z) / 2 + direction.x * offset,
  );
}

function cubic(start: Vector3, end: Vector3, forward: Vector3, onward: Vector3, firstHandle: number, lastHandle: number) {
  const curve = new CubicBezierCurve3(start, start.clone().addScaledVector(forward, firstHandle),
    end.clone().addScaledVector(onward, -lastHandle), end);
  curve.arcLengthDivisions = 32;
  return curve;
}

function roundabout(road: TrafficRoad, start: Vector3, end: Vector3, entry: RoadPort, exit: RoadPort) {
  // Angles decrease in the XZ plane in right-hand traffic. Enter a little
  // past the mouth and leave a little before it, tangent to the circle.
  const mergeAngle = 0.5;
  const entryAngle = Math.atan2(entry.dz, entry.dx) - mergeAngle;
  const exitAngle = Math.atan2(exit.dz, exit.dx) + mergeAngle;
  const sweep = (entryAngle - exitAngle + 2 * Math.PI) % (2 * Math.PI);
  const sections = Math.ceil(sweep / (Math.PI / 2));
  const pointAt = (angle: number) => new Vector3(
    road.x + roundaboutRadius * Math.cos(angle), roadHeight, road.z + roundaboutRadius * Math.sin(angle),
  );
  const headingAt = (angle: number) => new Vector3(Math.sin(angle), 0, -Math.cos(angle));
  const curves = [cubic(start, pointAt(entryAngle), roadDirection(entry, -1), headingAt(entryAngle), 0.38, 0.32)];
  for (let index = 0; index < sections; index++) {
    const from = entryAngle - sweep * index / sections;
    const to = entryAngle - sweep * (index + 1) / sections;
    const handle = roundaboutRadius * 4 / 3 * Math.tan((from - to) / 4);
    curves.push(cubic(pointAt(from), pointAt(to), headingAt(from), headingAt(to), handle, handle));
  }
  curves.push(cubic(pointAt(exitAngle), end, headingAt(exitAngle), roadDirection(exit, 1), 0.32, 0.38));
  return curves;
}

function roadLane(road: TrafficRoad, previous?: TrafficRoad, next?: TrafficRoad): Curve<Vector3>[] {
  const entry = previous && road.neighbors.get(previous)!;
  const exit = next && road.neighbors.get(next)!;
  if (!previous || !next || !entry || !exit) {
    const port = (entry ?? exit)!;
    const out = roadDirection(port, 1);
    const edge = laneAt(road, (previous ?? next)!, roadDirection(port, previous ? -1 : 1));
    const setback = road.type === 'road-highway-junction' && port.kind === 'highway' ? 2
      : road.type === 'road-highway-ramp' || road.type === 'road-highway-transition' ? 1
      : port.kind === 'entry' || port.kind === 'exit' ? 0.25 : road.type === 'road-roundabout' ? 0.4 : 0.5;
    const midpoint = edge.clone().addScaledVector(out, -setback);
    // Terminate on the approach; ramps still end at their actual grade.
    midpoint.y = roadHeight + road.ports.filter(port => port.raised).length / road.ports.length * 0.5;
    return [previous ? new LineCurve3(edge, midpoint) : new LineCurve3(midpoint, edge)];
  }

  const forward = roadDirection(entry, -1);
  const onward = roadDirection(exit, 1);
  const start = laneAt(road, previous, forward);
  const end = laneAt(road, next, onward);
  if (road.type === 'road-roundabout') return roundabout(road, start, end, entry, exit);
  if (previous === next) return [cubic(start, end, forward, onward, 0.5, 0.5)];

  const delta = end.clone().sub(start);
  if (forward.dot(onward) === 0) {
    // A quarter-circle fillet joins the two lanes with no change of
    // heading at tile boundaries, just like the railway curves.
    return [cubic(start, end, forward, onward, delta.dot(forward) * quarterCircleHandle,
      delta.dot(onward) * quarterCircleHandle)];
  }
  const run = delta.dot(forward);
  if (Math.abs(delta.x * forward.z - delta.z * forward.x) < 1e-8) return [new LineCurve3(start, end)];
  const handle = run * (entry.kind === 'entry' || exit.kind === 'exit' ? 0.4 : 1 / 3);
  return [cubic(start, end, forward, onward, handle, handle)];
}

export function makeRoadJourney(legs: { road: TrafficRoad; previous?: TrafficRoad; next?: TrafficRoad }[], closed: boolean, center: number) {
  const segments: { curve: Curve<Vector3>; start: number; end: number }[] = [];
  const gates: { id: string; distance: number }[] = [];
  const turns: { from: number; to: number; indicator: RoadIndicator }[] = [];
  let length = 0;
  for (const { road, previous, next } of legs) {
    const start = length;
    for (const curve of roadLane(road, previous, next)) {
      if (curve instanceof LineCurve3) curve.arcLengthDivisions = 1;
      const end = length + curve.getLength();
      segments.push({ curve, start: length, end });
      length = end;
    }
    if (road.gated) gates.push({ id: road.id, distance: (start + length) / 2 });
    if (!previous || !next) continue;
    if (road.type === 'road-roundabout') {
      // Only signal the exit, not the circular carriageway.
      turns.push({ from: segments.at(-1)!.start - 0.16, to: length + 0.20, indicator: 'turn-right' });
    } else if (road.type === 'road-intersection' || road.type === 'road-crossroad') {
      const entry = road.neighbors.get(previous)!;
      const exit = road.neighbors.get(next)!;
      const turn = entry.dz * exit.dx - entry.dx * exit.dz;
      if (turn) turns.push({ from: start - 0.42, to: length + 0.16, indicator: turn > 0 ? 'turn-right' : 'turn-left' });
    }
  }
  return { segments, gates, turns, length, closed, center };
}

export type RoadJourney = ReturnType<typeof makeRoadJourney>;

export function busIndicatorAtDistance({ turns = [], length, closed }: RoadJourney, distance: number) {
  // A turn near the loop seam can start on the preceding lap or finish on the next.
  return turns.find(({ from, to }) => (distance >= from && distance < to) || (closed &&
    ((distance + length >= from && distance + length < to) || (distance - length >= from && distance - length < to))))?.indicator;
}

export function sampleRoadJourney(journey: RoadJourney, distance: number, point: Vector3, direction?: Vector3) {
  const { closed, length, segments, center } = journey;
  const along = closed ? ((distance % length) + length) % length : Math.max(0, Math.min(distance, length));
  let low = 0;
  let high = segments.length - 1;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (segments[mid].end < along) low = mid + 1;
    else high = mid;
  }
  const { curve, start, end } = segments[low];
  const t = (along - start) / (end - start);
  curve.getPointAt(t, point);
  if (direction) curve.getTangentAt(t, direction);
  // At open route ends, keep the two axle samples on the same heading
  // instead of clamping one of them and skewing the vehicle before it fades.
  if (!closed && along !== distance) point.addScaledVector(direction ?? curve.getTangentAt(t), distance - along);
  point.x -= center;
  point.z -= center;
}

export function positionRoadVehicle(journey: RoadJourney, distance: number, wheelbase: number, position: Vector3, direction: Vector3,
  frontTangent?: Vector3) {
  sampleRoadJourney(journey, distance - wheelbase / 2, position);
  sampleRoadJourney(journey, distance + wheelbase / 2, direction, frontTangent);
  position.lerp(direction, 0.5);
  direction.sub(position).normalize();
  if (!frontTangent) return 0;
  // The angle between the axle chord and the front tangent is half the heading
  // change along a circular turn. Use only its horizontal component on ramps.
  const across = frontTangent.x * direction.z - frontTangent.z * direction.x;
  const along = frontTangent.x * direction.x + frontTangent.z * direction.z;
  return 2 * Math.atan2(across, along) / wheelbase;
}
