import { isRailStop } from "@/components/arena/cityRailTypes";
import { oppositeRailDirection, railEndpoint, railVectors, type CityRailwayLayout, type RailTile } from "./cityRail";
import { railBlockKey } from "./cityRailPaths";

export type RailSignal = { block: string; x: number; z: number; yaw: number };

function isStraightTrack(tile: RailTile) {
  const [first, second] = tile.connections;
  return tile.type === "rail-track" && tile.connections.length === 2 && oppositeRailDirection(first) === second;
}

export function getRailSignals(tiles: CityRailwayLayout["tiles"]) {
  const signals: RailSignal[] = [];
  for (const tile of tiles.values()) {
    const pointwork = tile.type === "rail-track" && tile.connections.length > 1 && !isStraightTrack(tile);
    if (!isRailStop(tile.type) && !pointwork) continue;
    for (const entry of tile.connections) {
      const direction = railVectors[entry];
      const edge = railEndpoint(tile, entry);
      const approachX = Math.floor(edge.x + direction.x * 0.2);
      const approachZ = Math.floor(edge.z + direction.z * 0.2);
      const approach = tiles.get(`${approachX}:${approachZ}`);
      // Only use a level straight approach, away from platforms, ramps and road lanes.
      if (!approach || !isStraightTrack(approach) || !approach.connections.includes(oppositeRailDirection(entry))) continue;
      const exit = tile.connections.find(direction => direction !== entry) ?? oppositeRailDirection(entry);
      signals.push({
        block: railBlockKey(tile, entry, exit),
        x: edge.x + direction.x * 0.13 + direction.z * 0.355,
        z: edge.z + direction.z * 0.13 - direction.x * 0.355,
        yaw: Math.atan2(direction.x, direction.z),
      });
    }
  }
  return signals;
}
