import type { BuildingType, GridCell } from '@/components/arena/digitalarena/types';
import { buildingData } from '@/components/arena/digitalarena/buildingData';
import { getTransportOverlap, isCityRoadBridge, type UnderpassTile } from '@/components/arena/cityCrossings';

type TerrainCell<Type extends string = string> = Omit<GridCell, 'type'> & { type: Type | null };

export function isCityBridge(type: string | null | undefined) {
  return isCityRoadBridge(type) || type === 'rail-bridge';
}

export function hasCityWater(cell: TerrainCell | undefined) {
  return cell?.type === 'water' || (cell?.waterUnderBridge === true && isCityBridge(cell.type));
}

export const WATER_DEMOLITION_MESSAGE = 'Wasserflächen können nicht entfernt werden.';

export function canDemolishCityTile(type: string | null | undefined) {
  return Boolean(type && type !== 'water');
}

export function getRoadBridgeSpan(cell: TerrainCell | undefined, plannedRail?: boolean) {
  if (plannedRail || cell?.type === 'rail-track' || cell?.transportUnder?.type === 'rail-track') return 'overland';
  return hasCityWater(cell) ? 'water' : 'ground';
}

export function canUseCityCell(cell: TerrainCell | undefined, type: string) {
  return cell?.type === null
    || (isCityBridge(type) && cell?.type === 'water')
    || (type === 'water' && isCityBridge(cell?.type) && !cell?.transportUnder && !hasCityWater(cell));
}

export function placeCityTile<Type extends string>(
  previous: TerrainCell<Type>,
  tile: TerrainCell<Type>,
): TerrainCell<Type> {
  const overlap = tile.type && getTransportOverlap(previous, tile.type);
  if (overlap) {
    const upper = overlap === 'cover' ? tile : previous;
    const lower: TerrainCell = overlap === 'cover' ? previous : tile;
    const { type, rotation, buildingId } = lower;
    if (type === 'road-straight' || type === 'rail-track') {
      return { ...upper, transportUnder: { type, rotation, buildingId } };
    }
  }
  if (tile.type === 'water' && isCityBridge(previous.type)) {
    return { ...previous, waterUnderBridge: true };
  }
  if (isCityBridge(tile.type) && previous.type === 'water') {
    return { ...tile, waterUnderBridge: true, ...(previous.naturalWater && { naturalWater: true }) };
  }
  return tile;
}

export function removeCityTile(cell: TerrainCell): UnderpassTile | TerrainCell<'water'> {
  if (cell.type === 'water') return { ...cell, type: 'water' };
  if (cell.transportUnder) return { ...cell.transportUnder };
  if (isCityBridge(cell.type) && cell.waterUnderBridge) {
    return { type: 'water', rotation: 0, ...(cell.naturalWater && { naturalWater: true }) };
  }
  return { type: null, rotation: 0 };
}

export function getCityDemolitionRefund(cell: GridCell) {
  if (!cell.type || cell.type === 'water') return 0;
  return Math.round((buildingData[cell.type]?.price ?? 0) * 0.5);
}

export function getDefaultCityRotation(type: BuildingType | null) {
  // The bridge model runs along Z at 0°, whereas the ramps and straight road run along X.
  return type === 'road-bridge' ? 90 : 0;
}
