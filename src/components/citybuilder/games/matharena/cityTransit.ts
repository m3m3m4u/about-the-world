import type { CityRailwayLayout } from './cityRail';
import type { CityTrafficLayout } from './cityTrafficLayout';
import type { WaterRoute } from './cityShipping';
import { getTrainLinePlan } from './cityTrainMotion';

export const transitKinds = {
  train: { label: 'Züge', needsRoute: 'Ein Zug braucht zwei verbundene Bahnstationen.' },
  bus: { label: 'Busse', needsRoute: 'Ein Bus braucht mindestens drei verbundene Straßenteile.' },
  ship: { label: 'Frachtschiffe', needsRoute: 'Baue zwei Frachthäfen, die durch einen Wasserweg verbunden sind.' },
  ferry: { label: 'Autofähren', needsRoute: 'Baue zwei Fähranleger mit Straßenzufahrt an einem gemeinsamen Wasserweg.' },
} as const;

export const transitVehicles = {
  regional: { kind: 'train', label: 'Regionalzug', design: 'Lok + 1 Personenwagen', price: 180, paint: '#ad382e', cars: ['regionalEngine', 'regionalCoach'] },
  express: { kind: 'train', label: 'Expresszug', design: 'Stromlinienzug · 2 Teile', price: 260, paint: '#146981', cars: ['expressFront', 'expressRear'] },
  commuter: { kind: 'train', label: 'S-Bahn', design: 'Nahverkehrszug · 3 Teile', price: 280, paint: '#298258', cars: ['commuterFront', 'commuterCoach', 'commuterRear'] },
  intercity: { kind: 'train', label: 'Intercity', design: 'Lok + 3 Personenwagen', price: 330, paint: '#8b234c', cars: ['intercityEngine', 'intercityCoach', 'intercityCoach', 'intercityCoach'] },
  freightTrain: { kind: 'train', label: 'Güterzug', design: 'Diesellok + 4 Güterwagen', price: 390, paint: '#d88d29', cars: ['dieselEngine', 'containerWagon', 'tankWagon', 'containerWagonAlt', 'tankWagon'] },
  cityBus: { kind: 'bus', label: 'Stadtbus', design: 'Niederflur-Doppeldecker', price: 90, paint: '#208575', shape: 'bus' },
  expressBus: { kind: 'bus', label: 'Überlandbus', design: 'Panorama-Reisebus', price: 140, paint: '#d48730', shape: 'coach' },
  cargoShip: { kind: 'ship', label: 'Frachtschiff', design: 'Küstenfrachter mit Containerdeck', price: 220 },
  carFerry: { kind: 'ferry', label: 'Autofähre', design: 'Bringt Autos ans andere Ufer', price: 160 },
} as const;

export type TransitVehicle = keyof typeof transitVehicles;
type TransitKind = keyof typeof transitKinds;
export const transitModels = { train: ['regional', 'express', 'commuter', 'intercity', 'freightTrain'], bus: ['cityBus', 'expressBus'], ship: ['cargoShip'], ferry: ['carFerry'] } as const;
export type TrainModel = (typeof transitModels.train)[number];
export type BusModel = (typeof transitModels.bus)[number];
export type TransitFleet = Record<TransitVehicle, number>;
export const sandboxTransitBudget = 1000;

export function readSandboxTransitCoins(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= sandboxTransitBudget
    ? value : sandboxTransitBudget;
}

export function readTransitFleet(value: unknown): TransitFleet {
  const fleet = value as Partial<Record<TransitVehicle | TransitKind, unknown>> | null | undefined;
  const count = (amount: unknown) => typeof amount === 'number' && Number.isSafeInteger(amount) && amount > 0 ? amount : 0;
  return {
    regional: count(fleet?.regional ?? fleet?.train),
    express: count(fleet?.express),
    commuter: count(fleet?.commuter),
    intercity: count(fleet?.intercity),
    freightTrain: count(fleet?.freightTrain),
    cityBus: count(fleet?.cityBus ?? fleet?.bus),
    expressBus: count(fleet?.expressBus),
    cargoShip: count(fleet?.cargoShip),
    carFerry: count(fleet?.carFerry),
  };
}

export const emptyTransitFleet = readTransitFleet(undefined);

function dispatch<Route, Model extends TransitVehicle>(routes: Route[], models: readonly Model[], fleet: TransitFleet) {
  let index = 0;
  return models.flatMap(model => {
    const assigned = routes.slice(index, index + fleet[model]);
    index += assigned.length;
    return assigned.map(route => ({ route, model }));
  });
}

export function getTransitService(railway: CityRailwayLayout, traffic: CityTrafficLayout, fleet: TransitFleet, shipping: WaterRoute[] = [], ferryRoutes: WaterRoute[] = []) {
  const lines = [...railway.lines].sort((a, b) => b.bonus - a.bonus)
    .map(route => ({ route, plan: getTrainLinePlan(route) }));
  const trainSlots = lines.flatMap(({ route, plan }) => plan.offsets.map((offset, slot) => ({ route, slot, offset })))
    .sort((a, b) => a.slot - b.slot);
  const trains = dispatch(trainSlots, transitModels.train, fleet)
    .map(({ route: slot, model }) => ({ ...slot, model }));
  const buses = dispatch(traffic.busRoutes, transitModels.bus, fleet);
  const ships = dispatch([...shipping].sort((a, b) => b.bonus - a.bonus), transitModels.ship, fleet);
  const ferries = dispatch([...ferryRoutes].sort((a, b) => b.bonus - a.bonus), transitModels.ferry, fleet);
  const servedLines = new Set(trains.map(({ route }) => route));
  return {
    trains,
    buses,
    ships,
    ferries,
    capacity: { train: trainSlots.length, bus: traffic.busRoutes.length, ship: shipping.length, ferry: ferryRoutes.length },
    bonus: [...servedLines].reduce((sum, route) => sum + route.bonus, 0) + buses.reduce((sum, { route }) => sum + route.tiles * 2 + 8, 0),
    freightBonus: ships.reduce((sum, { route }) => sum + route.bonus, 0),
    trafficBonus: ferries.reduce((sum, { route }) => sum + route.bonus, 0),
  };
}

export type TransitService = ReturnType<typeof getTransitService>;

export function countTransitFleet(fleet: TransitFleet, kind: TransitKind) {
  return transitModels[kind].reduce((sum, model) => sum + fleet[model], 0);
}

export function buyTransitVehicle(fleet: TransitFleet, model: TransitVehicle, capacity: TransitService['capacity'], coins: number) {
  const { price, kind } = transitVehicles[model];
  const remaining = coins - price;
  if (!Number.isFinite(remaining) || remaining < 0 || countTransitFleet(fleet, kind) >= capacity[kind]) return null;
  return { fleet: { ...fleet, [model]: fleet[model] + 1 }, coins: remaining };
}
