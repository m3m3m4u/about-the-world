import type { TrainModel } from "./cityTransit";
import type { TrainTimetable } from "./cityTrainMotion";

export const railPlatformBoard = {
  stationX: 0.595,
  stopX: 0.194,
  y: 0.248,
  z: 0.431,
  width: 0.228,
  height: 0.076,
  depth: 0.018,
};

export type PlatformReport = {
  model: TrainModel;
  state: "approach" | "stopped";
  eta: number;
};

export function reportTrainAtPlatform(reports: Map<string, PlatformReport>, trip: TrainTimetable["trips"][number],
  model: TrainModel, time: number) {
  const eta = trip.arrival - time;
  if (eta > 2.4 || time < trip.start || time >= trip.end) return;
  const key = trip.platform.key;
  // A train on the platform takes priority, otherwise show the earliest arrival.
  const previous = reports.get(key);
  if (previous && previous.eta <= eta) return;
  reports.set(key, { model, state: eta > 0 ? "approach" : "stopped", eta });
}
