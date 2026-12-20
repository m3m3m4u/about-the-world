import { getRailCorridor, type RailLine, type RailTile } from './cityRail';
import { getRailLegSections, railPlatformDeckLength, railPlatformKey } from './cityRailPaths';

type Section = ReturnType<typeof getRailLegSections>[number];
type Point = Section['points'][number];
type Leg = { sections: Section[]; reverses: boolean };

const averageTrainSpeed = 0.84;
const stopTime = 1.65;
// Longest consist that fits the shortest line's two one-tile platforms.
export const trainPlatformLength = 1.98;
export const trainBlockLength = trainPlatformLength + 0.14;

function halfPlatform(tile: RailTile, end: Point, next: Point) {
  const { width, depth } = getRailCorridor(tile);
  return (Math.abs(end.x - next.x) > Math.abs(end.z - next.z) ? width : depth) / 2;
}

function makeRun(legs: Leg[], halfLength: number) {
  const points: Point[] = [];
  const distances: number[] = [];
  const crossings: { key: string; distance: number }[] = [];
  const blocks: { key: string; from: number; to: number }[] = [];
  const stops = [0];
  let length = 0;
  for (const { sections } of legs) {
    for (const { block, tile, points: samples } of sections) {
      const from = length;
      for (const point of samples.slice(points.length ? 1 : 0)) {
        const previous = points.at(-1);
        if (previous) length += Math.hypot(point.x - previous.x, point.y - previous.y, point.z - previous.z);
        points.push(point);
        distances.push(length);
      }
      blocks.push({ key: block, from, to: length });
      if (tile.type === 'rail-crossing') crossings.push({ key: tile.key, distance: (from + length) / 2 });
    }
    stops.push(length);
  }

  const firstTile = legs[0].sections[0].tile;
  const lastTile = legs.at(-1)!.sections.at(-1)!.tile;
  const start = Math.max(0, halfLength - halfPlatform(firstTile, points[0], points[1]));
  const end = length - Math.max(0, halfLength - halfPlatform(lastTile, points.at(-1)!, points.at(-2)!));
  // On short terminal platforms a long train stops further inside the line.
  // Cars can use the unused half of the platform, but do not continue past it.
  stops[0] = start;
  stops[stops.length - 1] = end;
  return { points, distances, crossings, stops, blocks };
}

export function makeTrainTimetable(line: RailLine, trainLength: number) {
  const sectionsByLeg = line.legs.map(getRailLegSections);
  const legs = sectionsByLeg.map((sections, index) => {
    const last = sections.at(-1)!.points.at(-1)!;
    const first = sectionsByLeg[(index + 1) % sectionsByLeg.length][0].points[0];
    return { sections, reverses: Math.hypot(last.x - first.x, last.z - first.z) > 0.08 };
  });
  const firstLeg = legs.findIndex(leg => leg.reverses) + 1;

  // Join through-stops into one path so the head and tail can sit on different legs.
  const runs: Leg[][] = [];
  let run: Leg[] = [];
  for (const leg of [...legs.slice(firstLeg), ...legs.slice(0, firstLeg)]) {
    run.push(leg);
    if (leg.reverses) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length) runs.push(run);

  let duration = 0;
  const trips = runs.flatMap(legs => {
    const path = makeRun(legs, trainLength / 2);
    return legs.map((leg, index) => {
      const from = path.stops[index];
      const to = path.stops[index + 1];
      const start = duration;
      const runTime = (to - from) / averageTrainSpeed;
      // Short hops use shorter ramps. The coast speed makes up the distance
      // lost while accelerating and braking, keeping the old timetable.
      const rampTime = Math.min(0.65, runTime * 0.22);
      const cruiseSpeed = runTime > 0 ? (to - from) / (runTime - rampTime) : 0;
      const arrival = start + runTime;
      duration = arrival + stopTime;
      // Terminal trains stop short of the center; the deck stays centered on the last rail sample.
      const platformCenter = index === legs.length - 1 ? path.distances.at(-1)! : to;
      const { tile, points } = leg.sections.at(-1)!;
      const corridor = getRailCorridor(tile);
      const end = points.at(-1)!;
      const angle = tile.rotation * Math.PI / 180;
      const side = (end.x - corridor.x - corridor.width / 2) * Math.sin(angle) +
        (end.z - corridor.z - corridor.depth / 2) * Math.cos(angle);
      const platformHalf = railPlatformDeckLength(tile) / 2;
      const platform = { key: railPlatformKey(tile.key, side), from: platformCenter - platformHalf, to: platformCenter + platformHalf };
      return { path, from, to, start, arrival, end: duration, rampTime, cruiseSpeed, platform,
        arrivesAtTerminus: leg.reverses, leavesTerminus: index === 0 };
    });
  });
  return { trips, duration };
}

export type TrainTimetable = ReturnType<typeof makeTrainTimetable>;
type TrainTrip = TrainTimetable['trips'][number];

export function trainDoorOpenness(trip: TrainTrip, time: number) {
  // Leave time after arrival and close before the terminal fade or the next departure.
  const progress = Math.max(0, Math.min(1, (time - trip.arrival - 0.12) / 0.30, (trip.end - 0.40 - time) / 0.28));
  return progress * progress * (3 - 2 * progress);
}

export function trainDistanceAtTime(trip: TrainTrip, time: number) {
  const { from, to, start, arrival, rampTime, cruiseSpeed } = trip;
  if (time <= start) return from;
  if (time >= arrival) return to;
  const elapsed = time - start;
  const remaining = arrival - time;
  if (elapsed < rampTime) return from + cruiseSpeed * elapsed ** 2 / (2 * rampTime);
  if (remaining < rampTime) return to - cruiseSpeed * remaining ** 2 / (2 * rampTime);
  return from + cruiseSpeed * (elapsed - rampTime / 2);
}

// Invert the same profile when the train enters or leaves a reserved block.
function trainTimeAtDistance(trip: TrainTrip, distance: number) {
  const { from, to, start, arrival, rampTime, cruiseSpeed } = trip;
  if (distance <= from) return start;
  if (distance >= to) return arrival;
  const travelled = distance - from;
  const remaining = to - distance;
  const rampDistance = cruiseSpeed * rampTime / 2;
  if (travelled < rampDistance) return start + Math.sqrt(2 * rampTime * travelled / cruiseSpeed);
  if (remaining < rampDistance) return arrival - Math.sqrt(2 * rampTime * remaining / cruiseSpeed);
  return start + rampTime / 2 + travelled / cruiseSpeed;
}

export function trainBlocksCrossing(distance: number, trainLength: number, crossing: number) {
  const halfLength = trainLength / 2;
  return crossing >= distance - halfLength - 0.6 && crossing <= distance + halfLength + 1.1;
}

export function collectOccupiedTrainBlocks(path: TrainTrip['path'], distance: number, trainLength: number, occupied: Set<string>) {
  const { blocks } = path;
  const rear = distance - trainLength / 2;
  const front = distance + trainLength / 2;
  let low = 0;
  let high = blocks.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (blocks[mid].to < rear) low = mid + 1;
    else high = mid;
  }
  for (let i = low; i < blocks.length && blocks[i].from <= front; i++) occupied.add(blocks[i].key);
}

export function getTrainBlockReservations(schedule: TrainTimetable, trainLength: number) {
  const halfLength = trainLength / 2;
  const reservations = new Map<string, { start: number; end: number }[]>();
  for (const trip of schedule.trips) {
    for (const block of trip.path.blocks) {
      const first = block.from - halfLength;
      const last = block.to + halfLength;
      if (first > trip.to || last < trip.from) continue;
      const start = trainTimeAtDistance(trip, first);
      const end = last >= trip.to ? trip.end : trainTimeAtDistance(trip, last);
      const visits = reservations.get(block.key) ?? [];
      const previous = visits.at(-1);
      if (previous && start <= previous.end + 1e-8) previous.end = Math.max(end, previous.end);
      else visits.push({ start, end });
      reservations.set(block.key, visits);
    }
  }
  return reservations;
}

const linePlans = new WeakMap<RailLine, { schedule: TrainTimetable; offsets: number[] }>();

export function getTrainLinePlan(line: RailLine) {
  const existing = linePlans.get(line);
  if (existing) return existing;

  // Keep the terminal stops far enough inside the platforms for any consist.
  const schedule = makeTrainTimetable(line, trainPlatformLength);
  // An even grid includes the exact half-cycle on a symmetric two-track line.
  const slots = Math.max(2, 2 * Math.ceil(schedule.duration * 2));
  const tick = schedule.duration / slots;
  const conflicts = new Int32Array(slots + 1);
  // Compare visits to the same block. Their overlap gives a range of forbidden
  // phase differences, including waits at stations and shared turnouts.
  for (const visits of getTrainBlockReservations(schedule, trainBlockLength).values()) {
    for (const a of visits) {
      for (const b of visits) {
        const first = Math.floor((b.start - a.end) / tick + 1e-8) + 1;
        const last = Math.ceil((b.end - a.start) / tick - 1e-8) - 1;
        for (const cycle of [0, slots]) {
          const low = Math.max(0, first + cycle);
          const high = Math.min(slots - 1, last + cycle);
          if (low > high) continue;
          conflicts[low]++;
          conflicts[high + 1]--;
        }
      }
    }
  }
  for (let i = 1; i < slots; i++) conflicts[i] += conflicts[i - 1];

  const phases = [0];
  // Pick the widest remaining headway first so even a partial fleet is spread out.
  const nearest = new Float64Array(slots).fill(Infinity);
  for (let phase = 0; phase >= 0;) {
    let best = -1;
    for (let candidate = 1; candidate < slots; candidate++) {
      const gap = Math.abs(candidate - phase);
      if (conflicts[gap]) nearest[candidate] = 0;
      nearest[candidate] = Math.min(nearest[candidate], gap, slots - gap);
      if (nearest[candidate] > (best < 0 ? 0 : nearest[best])) best = candidate;
    }
    if (best >= 0) phases.push(best);
    phase = best;
  }
  const plan = { schedule, offsets: phases.map(phase => phase * tick) };
  linePlans.set(line, plan);
  return plan;
}
