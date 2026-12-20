import landmarks from "./cityPrestige-data.json";

export type PrestigeBuildingType = keyof typeof landmarks;
export const prestigeBuildingTypes = Object.keys(landmarks) as PrestigeBuildingType[];

export function isPrestigeBuildingType(type: string): type is PrestigeBuildingType {
  return Object.hasOwn(landmarks, type);
}

export const prestigeBuildings = Object.fromEntries(
  prestigeBuildingTypes.map(type => [type, { ...landmarks[type], category: "building", subcategory: "prestige", points: 0 }]),
) as Record<PrestigeBuildingType, (typeof landmarks)[PrestigeBuildingType] & {
  category: "building";
  subcategory: "prestige";
  points: number;
}>;

export const prestigeModelPaths = Object.fromEntries(
  prestigeBuildingTypes.map(type => [type, `/citybuilder/models/${type}.glb`]),
) as Record<PrestigeBuildingType, string>;

export const prestigePreviewPaths = Object.fromEntries(
  prestigeBuildingTypes.map(type => [type, `/citybuilder/previews/${type}.png`]),
) as Record<PrestigeBuildingType, string>;

