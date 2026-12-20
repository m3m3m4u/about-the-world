export const CITY_COIN_MULTIPLIER = 2;

export function getCityStarterBonus(year: number, startingYear = 1): number {
  const completedYears = year - startingYear;
  return completedYears >= 0 && completedYears < 10 ? 1000 : 0;
}
