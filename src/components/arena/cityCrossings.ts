export type UnderpassTile = { type: 'road-straight' | 'rail-track'; rotation: number; buildingId?: string };
type CrossingCell = { type: string | null; rotation: number; transportUnder?: UnderpassTile; waterUnderBridge?: true };

export const crossingBarrier = {
  across: 0.42, along: 0.461, width: 0.763, thickness: 0.025,
  pivotOffset: 0.031, postWidth: 0.064, postDepth: 0.061,
};

export function createCrossingSignalState() {
  return { requested: new Set<string>(), blocked: new Set<string>() };
}

export function isCityRoadBridge(type: string | null | undefined): type is 'road-bridge' | 'road-highway-bridge' {
  return type === 'road-bridge' || type === 'road-highway-bridge';
}

export function getUnderpassRailRotation(bridgeType: string, rotation: number) {
  // The local road span runs along Z at 0°, the highway span along X.
  return ((rotation + (bridgeType === 'road-highway-bridge' ? 90 : 0)) % 180 + 180) % 180;
}

export function getCrossingRoadRotation(railRotation: number) {
  return (railRotation + 90) % 180;
}

export function getCrossingRoad(cell: CrossingCell | undefined) {
  if (!cell || (cell.type !== 'rail-crossing' && cell.transportUnder?.type !== 'road-straight')) return null;
  return { type: 'road-straight', rotation: getCrossingRoadRotation(cell.rotation), gated: cell.type === 'rail-crossing' } as const;
}

export function getUnderpassRail(cell: CrossingCell | undefined) {
  if (!cell || !isCityRoadBridge(cell.type) || cell.transportUnder?.type !== 'rail-track') return null;
  return { type: 'rail-track', rotation: getUnderpassRailRotation(cell.type, cell.rotation) } as const;
}

export function getTransportOverlap(cell: CrossingCell, type: string) {
  if (cell.transportUnder || cell.waterUnderBridge) return null;
  if (cell.type === 'road-straight' && (type === 'rail-bridge' || type === 'rail-crossing')) return 'cover';
  if (cell.type === 'rail-track' && (isCityRoadBridge(type) || type === 'rail-crossing')) return 'cover';
  if (isCityRoadBridge(cell.type) && type === 'rail-track') return 'under';
  if (cell.type === 'rail-bridge' && type === 'road-straight') return 'under';
  return null;
}
