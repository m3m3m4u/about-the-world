import { hasItemOnGrid } from './farmMath';
import { computePastureClusters, PastureCluster } from './farmPastures';
import { FarmFeedInventory, FarmFeedStatus, FarmGridCell, FarmItemType } from './types';
import { countFishFarms, FISH_FEED_PER_WEEK } from './farmWater';
import { FEED_CROPS } from './farmFeedCrops';

export const DEFAULT_FEED_INVENTORY: FarmFeedInventory = {
  grain: 12,
  hay: 8,
  silage: 6,
};

export const BASE_FEED_CAPACITY = 30;

export function getFeedShortages(inventory: FarmFeedInventory, demand: FarmFeedInventory): string[] {
  const feeds = [
    { key: 'grain', name: 'Körnerfutter' },
    { key: 'hay', name: 'Heu' },
    { key: 'silage', name: 'Silage' },
  ] as const;
  return feeds.flatMap(({ key, name }) => {
    const missing = demand[key] - inventory[key];
    return missing > 0 ? [`${name}: ${missing} ${missing === 1 ? 'Einheit fehlt' : 'Einheiten fehlen'}`] : [];
  });
}

/** Require enough room for every product of a crop; never silently discard an overflow. */
export function getFeedHarvestStorageWarning(inventory: FarmFeedInventory, type: FarmItemType, grid: FarmGridCell[][]): string | null {
  if (!FEED_CROPS[type]) return null;
  const capacity = computeFeedCapacity(grid);
  const names = { grain: 'Körner', hay: 'Heu', silage: 'Silage' };
  const shortages = (['grain', 'hay', 'silage'] as const).flatMap(feed => {
    const amount = FEED_CROPS[type]?.yields[feed] ?? 0;
    const free = Math.max(0, capacity - inventory[feed]);
    return amount > free ? [`${names[feed]}: ${inventory[feed]}/${capacity} belegt, ${free} frei – für diese Ernte werden ${amount} freie Plätze benötigt.`] : [];
  });
  if (!shortages.length) return null;
  const upgrades = [
    !hasItemOnGrid(grid, 'building-silo') ? 'Silo (+50)' : '',
    !hasItemOnGrid(grid, 'building-feedmill') ? 'Futtermühle (+30)' : '',
    !hasItemOnGrid(grid, 'building-barn') ? 'Scheune (+20)' : '',
  ].filter(Boolean);
  return `Nicht genug Platz im Futterlager. ${shortages.join(' ')} Diese Futterernte bleibt auf dem Beet. Lass deine Tiere beim Wochenwechsel Futter verbrauchen${upgrades.length ? ` oder baue mehr Lagerplätze je Sorte: ${upgrades.join(', ')}` : ''}.`;
}

export function addHarvestFeed(inventory: FarmFeedInventory, type: FarmItemType, capacity: number): FarmFeedInventory {
  const result = { ...inventory };
  for (const feed of ['grain', 'hay', 'silage'] as const) {
    result[feed] += Math.min(FEED_CROPS[type]?.yields[feed] ?? 0, Math.max(0, capacity - result[feed]));
  }
  return result;
}

/** Berechnet die Gesamtkapazität der Futterlager (Basis 30, Getreidesilo +50, Futtermühle +30, Scheune +20) */
export function computeFeedCapacity(grid: FarmGridCell[][]): number {
  let cap = BASE_FEED_CAPACITY;
  if (hasItemOnGrid(grid, 'building-silo')) cap += 50;
  if (hasItemOnGrid(grid, 'building-feedmill')) cap += 30;
  if (hasItemOnGrid(grid, 'building-barn')) cap += 20;
  return cap;
}

/** Berechnet den wöchentlichen Futterbedarf der aktuellen Tierherden */
export function computeWeeklyFeedDemand(clusters: PastureCluster[], grid?: FarmGridCell[][]): {
  grain: number;
  hay: number;
  silage: number;
} {
  let grain = 0;
  let hay = 0;
  let silage = 0;

  for (const cl of clusters) {
    if (cl.animalCount <= 0) continue;
    if (cl.animalType === 'chicken') {
      // 1 Körnerfutter je 2 Hühner (mind. 1 bei Hühnerhaltung)
      grain += Math.max(1, Math.ceil(cl.animalCount / 2));
    } else if (cl.animalType === 'sheep') {
      // 1 Wiesenheu je Schaf
      hay += cl.animalCount;
    } else if (cl.animalType === 'cow') {
      // 1 Silage & Kraftfutter je Milchkuh
      silage += cl.animalCount;
    }
  }

  if (grid) grain += countFishFarms(grid) * FISH_FEED_PER_WEEK;
  return { grain, hay, silage };
}

/** Prüft, welche Tierarten für die laufende Woche ausreichend Futter haben */
export function evaluateFeedCoverage(
  inventory: FarmFeedInventory,
  demand: { grain: number; hay: number; silage: number }
): {
  chickenFed: boolean;
  sheepFed: boolean;
  cowFed: boolean;
  allFed: boolean;
} {
  const chickenFed = demand.grain === 0 || inventory.grain >= demand.grain;
  const sheepFed = demand.hay === 0 || inventory.hay >= demand.hay;
  const cowFed = demand.silage === 0 || inventory.silage >= demand.silage;
  return {
    chickenFed,
    sheepFed,
    cowFed,
    allFed: chickenFed && sheepFed && cowFed,
  };
}

/** Vollständiger Statusbericht für HUD und Futterkammer-Modal */
export function computeFeedStatus(
  grid: FarmGridCell[][],
  inventory: FarmFeedInventory = DEFAULT_FEED_INVENTORY
): FarmFeedStatus {
  const clusters = computePastureClusters(grid, grid.length);
  const weeklyDemand = computeWeeklyFeedDemand(clusters, grid);
  const feedCoverage = evaluateFeedCoverage(inventory, weeklyDemand);
  const capacity = computeFeedCapacity(grid);
  const hasFeedMill = hasItemOnGrid(grid, 'building-feedmill');
  const hasSilo = hasItemOnGrid(grid, 'building-silo');

  return {
    fishFarmCount: countFishFarms(grid),
    inventory,
    capacity,
    weeklyDemand,
    feedCoverage,
    hasFeedMill,
    hasSilo,
  };
}

export function weeklyFeedSupply(hasFeedMill: boolean, _hasSilo: boolean): FarmFeedInventory {
  void _hasSilo; // Legacy callers still pass the storage flag; storage creates no feed.
  return {
    grain: hasFeedMill ? 2 : 0,
    hay: hasFeedMill ? 1 : 0,
    silage: hasFeedMill ? 1 : 0,
  };
}

/** Full weeks of feeding; supply arrives after the animals have eaten. */
export function getFeedWeeksLeft(stock: number, demand: number, weeklySupply = 0): number | null {
  if (demand <= 0) return null;
  if (stock < demand) return 0;
  if (weeklySupply >= demand) return Infinity;
  return 1 + Math.floor((stock - demand) / (demand - weeklySupply));
}
