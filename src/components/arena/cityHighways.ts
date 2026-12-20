import catalog from './cityHighways-data.json';

export type HighwayType = keyof typeof catalog;
export const highwayTypes = Object.keys(catalog) as HighwayType[];

const legacySizes: Record<HighwayType, { width: number; depth: number }> = {
  'road-highway': { width: 1, depth: 1 },
  'road-highway-curve': { width: 2, depth: 2 },
  'road-highway-transition': { width: 2, depth: 1 },
  'road-highway-junction': { width: 4, depth: 3 },
  'road-highway-entry': { width: 2, depth: 2 },
  'road-highway-exit': { width: 2, depth: 2 },
  'road-highway-ramp': { width: 2, depth: 1 },
  'road-highway-bridge': { width: 1, depth: 1 },
};

export function getLegacyHighwaySize(type: string, rotation = 0) {
  if (!isHighway(type)) return;
  const { width, depth } = legacySizes[type];
  return rotation % 180 === 0 ? { width, depth } : { width: depth, depth: width };
}

export function isHighway(type: string | null | undefined): type is HighwayType {
  return Boolean(type && Object.hasOwn(catalog, type));
}

export const highwayBuildings = Object.fromEntries(highwayTypes.map(type => [
  type, { ...catalog[type], category: 'road', points: 0 },
])) as Record<HighwayType, (typeof catalog)[HighwayType] & { category: 'road'; points: 0 }>;

export const highwayModelPaths = Object.fromEntries(highwayTypes.map(type => [
  type, `/citybuilder/models/${type}.glb`,
])) as Record<HighwayType, string>;

export const highwayPreviewPaths = Object.fromEntries(highwayTypes.map(type => [
  type, `/citybuilder/previews/${type}.png`,
])) as Record<HighwayType, string>;

