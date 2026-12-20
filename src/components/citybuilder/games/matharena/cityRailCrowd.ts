import { isRailStop } from "@/components/arena/cityRailTypes";
import { getRailCorridor, type CityRailwayLayout } from "./cityRail";
import { railPlatformKey } from "./cityRailPaths";
import type { TrainTimetable } from "./cityTrainMotion";
import type { TrainModel } from "./cityTransit";

export const travellerStyles = [
  { coat: "#995047", pants: "#383b45", skin: "#c18a65", hair: "#382b29", accent: "#e4b46b", gear: "case" },
  { coat: "#416b78", pants: "#344654", skin: "#efba91", hair: "#694736", accent: "#d2aca0", gear: "backpack" },
  { coat: "#727b50", pants: "#474044", skin: "#9e684e", hair: "#30302e", accent: "#e4d7ae", gear: "scarf" },
  { coat: "#a88761", pants: "#35434d", skin: "#deaa7a", hair: "#453226", accent: "#516475", gear: "case" },
  { coat: "#665272", pants: "#424451", skin: "#efd0a9", hair: "#a57652", accent: "#c2af81", gear: "backpack" },
] as const;

export type RailTraveller = { platform: string; x: number; z: number; facing: number; idle: number; scale: number };

export function getRailTravellerBatches(tiles: CityRailwayLayout["tiles"],
  trains: readonly { model: TrainModel; schedule: TrainTimetable }[]) {
  const served = new Set<string>();
  for (const { model, schedule } of trains) {
    if (model === "freightTrain") continue;
    for (const trip of schedule.trips) served.add(trip.platform.key);
  }
  const batches: RailTraveller[][] = travellerStyles.map(() => []);
  if (!served.size) return batches;

  for (const tile of tiles.values()) {
    if (!isRailStop(tile.type)) continue;
    const station = tile.type === "rail-station";
    const legacyHall = station && (tile.width !== 2 || tile.depth !== 2);
    const track = getRailCorridor(tile);
    const centerX = track.x + track.width / 2;
    const centerZ = track.z + track.depth / 2;
    const angle = tile.rotation * Math.PI / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (const side of [-1, 1]) {
      const platform = railPlatformKey(tile.key, side);
      if (!served.has(platform)) continue;
      const slots = !station ? [-0.225, 0.105]
        : legacyHall && side > 0 ? [-0.20, 0.17, 0.53] : [-0.61, -0.26, 0.16, 0.54];
      for (const [index, along] of slots.entries()) {
        const seed = tile.x * 17 + tile.z * 31 + (side + 1) * 7 + index * 3;
        const across = side * (0.337 + (seed % 3) * 0.005);
        const facing = angle + (side > 0 ? Math.PI : 0);
        batches[seed % travellerStyles.length].push({ platform,
          x: centerX + along * cos + across * sin,
          z: centerZ - along * sin + across * cos,
          facing, idle: facing + (seed % 7 - 3) * 0.19,
          scale: 0.91 + seed % 5 * 0.027,
        });
      }
    }
  }
  return batches;
}
