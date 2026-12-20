import { getBuildingPopulation } from '@/components/arena/digitalarena/buildingData';

export const CITY_POPULATION_VERSION = 1;
export type CityPopulationCell = { type: string | null; isMainTile?: boolean; occupiedBy?: unknown } | null | undefined;

export function isCityBuildingAnchor<Cell extends { type: string | null; isMainTile?: boolean; occupiedBy?: unknown }>(
  cell: Cell | null | undefined,
): cell is Cell & { type: NonNullable<Cell['type']> } {
  // Current maps mark an anchor explicitly. Legacy single-tile entries may have neither field.
  return Boolean(cell?.type && (cell.isMainTile ?? !cell.occupiedBy));
}

export function countCityPopulation(grid: readonly (readonly CityPopulationCell[])[]): number {
  let population = 0;
  for (const row of grid) {
    if (!Array.isArray(row)) continue;
    for (const cell of row) {
      if (isCityBuildingAnchor(cell)) population += getBuildingPopulation(cell.type);
    }
  }
  return population;
}
