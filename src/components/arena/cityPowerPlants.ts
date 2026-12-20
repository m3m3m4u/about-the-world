import plants from "./cityPowerPlants-data.json";

export type PowerPlantType = keyof typeof plants;
export const powerPlantTypes = Object.keys(plants) as PowerPlantType[];

export const powerPlantBuildings = Object.fromEntries(
  powerPlantTypes.map(type => [type, { ...plants[type], category: "building", points: 0 }]),
) as Record<PowerPlantType, (typeof plants)[PowerPlantType] & { category: "building"; points: number }>;

export const powerPlantModels = Object.fromEntries(
  powerPlantTypes.map(type => [type, `/citybuilder/models/${type}.glb`]),
) as Record<PowerPlantType, string>;

export const powerPlantPreviews = Object.fromEntries(
  powerPlantTypes.map(type => [type, `/citybuilder/previews/${type}.png`]),
) as Record<PowerPlantType, string>;

