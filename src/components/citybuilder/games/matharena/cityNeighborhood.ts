import { buildingData, getBuildingPoints, getBuildingSize } from '@/components/arena/digitalarena/buildingData';
import type { BuildingType, GridCell } from '@/components/arena/digitalarena/types';
import { getPlacedCityPlot } from '@/components/arena/civicPlots';
import { CITY_COIN_MULTIPLIER } from './cityEconomy';
import { isCityBuildingAnchor } from './cityPopulation';

type Service = { group: string; range: number; maxPercent: number };

export const cityServices: Readonly<Partial<Record<BuildingType, Service>>> = {
  'city-school': { group: 'education', range: 6, maxPercent: 40 },
  'city-f': { group: 'police', range: 8, maxPercent: 30 },
  'city-g': { group: 'fire', range: 7, maxPercent: 25 },
  'city-h': { group: 'health', range: 9, maxPercent: 35 },
  'city-library': { group: 'library', range: 5, maxPercent: 20 },
  'city-i': { group: 'library', range: 7, maxPercent: 25 },
  'park-playground': { group: 'playground', range: 4, maxPercent: 20 },
};

type Cell = { x: number; z: number };
type Plot = Cell & { type: string; width: number; depth: number };
type NeighborhoodPlot = Plot & { type: BuildingType };
type NeighborhoodCell = Omit<GridCell, 'type'> & { type: string | null };
type Contribution = { source: NeighborhoodPlot; percent: number };
type Change = { plot: NeighborhoodPlot; percent: number };

const plotKey = ({ x, z }: Cell) => `${x}:${z}`;
const isCatalogBuilding = (type: string): type is BuildingType => Object.hasOwn(buildingData, type);

export function getCityService(type: string | null) {
  return type && isCatalogBuilding(type) ? cityServices[type] : undefined;
}

export function getServicePercent(source: NeighborhoodPlot, target: NeighborhoodPlot): number {
  const service = cityServices[source.type];
  if (!service) return 0;
  // Measure between the nearest occupied cells, not the anchors or lot centers.
  const dx = Math.max(0, target.x - (source.x + source.width - 1), source.x - (target.x + target.width - 1));
  const dz = Math.max(0, target.z - (source.z + source.depth - 1), source.z - (target.z + target.depth - 1));
  const distanceSquared = dx * dx + dz * dz;
  if (distanceSquared === 0 || distanceSquared > service.range * service.range) return 0;
  const distance = Math.sqrt(distanceSquared);
  return Math.round(service.maxPercent * (service.range + 1 - distance) / service.range);
}

function getContributions(target: NeighborhoodPlot, sources: NeighborhoodPlot[]): Contribution[] {
  const strongest = new Map<string, Contribution>();
  for (const source of sources) {
    const service = cityServices[source.type]!;
    const percent = getServicePercent(source, target);
    if (percent > (strongest.get(service.group)?.percent ?? 0)) {
      strongest.set(service.group, { source, percent });
    }
  }
  return [...strongest.values()];
}

const totalPercent = (contributions: Contribution[]) => contributions.reduce((sum, item) => sum + item.percent, 0);
// Weighted points store hundredths; each full point earns 0.6 coins before the city multiplier.
const toIncome = (weightedPoints: number) => Math.floor(weightedPoints * 6 * CITY_COIN_MULTIPLIER / 1000);

export function getCityNeighborhood(grid: NeighborhoodCell[][]) {
  const sources: NeighborhoodPlot[] = [];
  const recipients: NeighborhoodPlot[] = [];
  let basePoints = 0;
  grid.forEach((row, z) => {
    if (!Array.isArray(row)) return;
    row.forEach((cell, x) => {
      if (!isCityBuildingAnchor(cell) || !isCatalogBuilding(cell.type)) return;
      const type = cell.type;
      const points = getBuildingPoints(type);
      if (!cityServices[type] && !points) return;
      basePoints += points;
      const { width, depth } = getPlacedCityPlot(grid, x, z, type, getBuildingSize(type));
      const plot = { x, z, type, width, depth };
      (cityServices[type] ? sources : recipients).push(plot);
    });
  });
  const bonuses = new Map<string, Contribution[]>();
  let weightedPoints = 0;
  for (const plot of recipients) {
    const contributions = getContributions(plot, sources);
    if (!contributions.length) continue;
    bonuses.set(plotKey(plot), contributions);
    weightedPoints += getBuildingPoints(plot.type) * totalPercent(contributions);
  }
  return { sources, recipients, bonuses, basePoints, weightedPoints, income: toIncome(weightedPoints) };
}

export type CityNeighborhood = ReturnType<typeof getCityNeighborhood>;

export function getNeighborhoodBonus(city: CityNeighborhood, cell: Cell) {
  const contributions = city.bonuses.get(plotKey(cell)) ?? [];
  return { percent: totalPercent(contributions), contributions };
}

export function getNeighborhoodPreview(city: CityNeighborhood, placement: Plot, moveFrom?: Cell) {
  const changes: Change[] = [];
  if (!isCatalogBuilding(placement.type)) return { changes, incomeDelta: 0 };
  const plot = { ...placement, type: placement.type };
  let weightedPoints = city.weightedPoints;
  if (cityServices[plot.type]) {
    const oldSource = moveFrom && city.sources.find(source => plotKey(source) === plotKey(moveFrom));
    const sources = [...city.sources.filter(source => source !== oldSource), plot];
    for (const target of city.recipients) {
      if (!getServicePercent(plot, target) && !(oldSource && getServicePercent(oldSource, target))) continue;
      const percent = totalPercent(getContributions(target, sources)) - getNeighborhoodBonus(city, target).percent;
      if (!percent) continue;
      changes.push({ plot: target, percent });
      weightedPoints += getBuildingPoints(target.type) * percent;
    }
  } else if (getBuildingPoints(plot.type)) {
    const percent = totalPercent(getContributions(plot, city.sources));
    const oldPercent = moveFrom ? getNeighborhoodBonus(city, moveFrom).percent : 0;
    if (percent) changes.push({ plot, percent });
    weightedPoints += getBuildingPoints(plot.type) * (percent - oldPercent);
  }
  return { changes, incomeDelta: toIncome(weightedPoints) - city.income };
}
