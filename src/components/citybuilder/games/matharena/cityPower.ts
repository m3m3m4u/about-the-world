import { getBuildingPower } from '@/components/arena/digitalarena/buildingData';
import { isCityBuildingAnchor, type CityPopulationCell } from './cityPopulation';

export const CITY_POWER_FREE_RESIDENTS = 20;
export const CITY_RESIDENTS_PER_ENERGY = 5;
export const CITY_MAX_POWER_PENALTY = 75;

export function getCityPower(grid: readonly (readonly CityPopulationCell[])[], population: number) {
  let production = 0;
  for (const row of grid) {
    if (!Array.isArray(row)) continue;
    for (const cell of row) {
      if (isCityBuildingAnchor(cell)) production += getBuildingPower(cell.type);
    }
  }

  const demand = Math.ceil(Math.max(0, population - CITY_POWER_FREE_RESIDENTS) / CITY_RESIDENTS_PER_ENERGY);
  const shortage = Math.max(0, demand - production);
  const reserve = Math.max(0, production - demand);
  const penaltyPercent = shortage > 0 ? Math.ceil(CITY_MAX_POWER_PENALTY * shortage / demand) : 0;
  return { production, demand, shortage, reserve, penaltyPercent };
}

export type CityPower = ReturnType<typeof getCityPower>;

export function getCityPowerIncomeLoss(cityIncome: number, power: CityPower) {
  return Math.round(cityIncome * power.penaltyPercent / 100);
}
