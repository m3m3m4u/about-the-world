/**
 * Berechnungsfunktionen für Bewässerung, Synergie-Erträge und Hof-Statistiken.
 */
import { computeCropState, FARM_CATALOG, getFarmItemSize } from './farmCatalog';
import { computeWeeklyFeedDemand, DEFAULT_FEED_INVENTORY, evaluateFeedCoverage } from './farmFeed';
import { computePastureClusters, getPastureAnimalType, isPastureTile, isStallTile } from './farmPastures';
import { FarmCategoryStats, FarmFeedInventory, FarmGridCell, FarmItemType, Season } from './types';
import { isWaterCell } from './farmWater';
import { FEED_CROPS } from './farmFeedCrops';
import { FARM_DAIRY_BONUS, FARM_FED_BONUS } from './farmEconomy';

/** Returns the strongest irrigation source covering a crop footprint. */
export function getCellIrrigationBonus(x: number, z: number, grid: FarmGridCell[][], type?: FarmItemType | null): number {
  const size = type ? getFarmItemSize(type, grid[z]?.[x]?.rotation ?? 0) : { width: 1, depth: 1 };
  let bonus = 0;
  for (let cz = Math.max(0, z - 4); cz <= Math.min(grid.length - 1, z + size.depth + 3); cz++) {
    for (let cx = Math.max(0, x - 4); cx <= Math.min((grid[cz]?.length || 0) - 1, x + size.width + 3); cx++) {
      const distance = Math.max(Math.max(x - cx, 0, cx - (x + size.width - 1)), Math.max(z - cz, 0, cz - (z + size.depth - 1)));
      const cell = grid[cz]?.[cx];
      if ((isWaterCell(cell) && distance <= 1) || ((cell?.type === 'building-well' || cell?.type === 'deco-pond') && distance <= 2)) bonus = Math.max(bonus, 0.15);
      if (((cell?.type === 'building-watertower' || cell?.type === 'building-windmill-pump') && distance <= 3) || (cell?.type === 'building-fountain' && distance <= 4)) bonus = 0.2;
    }
  }
  return bonus;
}

export function isCellIrrigated(x: number, z: number, grid: FarmGridCell[][], type?: FarmItemType | null): boolean {
  return getCellIrrigationBonus(x, z, grid, type) > 0;
}

export function hasItemOnGrid(grid: FarmGridCell[][], itemType: FarmItemType): boolean {
  for (let z = 0; z < grid.length; z++) {
    const row = grid[z];
    for (let x = 0; x < row.length; x++) {
      const cell = row[x];
      if (cell?.type === itemType && cell.isMainTile) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Verkaufserlös von Marktfrüchten inklusive Boni; Futterpflanzen werden nur eingelagert.
 */
export function computeCropHarvestReward(
  type: FarmItemType,
  options: {
    isIrrigated: boolean;
    hasWindmill: boolean;
    hasBakery?: boolean;
    hasCidery?: boolean;
    irrigationBonus?: number;
    season: Season;
  }
): number {
  const def = FARM_CATALOG[type];
  if (FEED_CROPS[type]) return 0;
  const base = def?.harvestReward || 0;
  if (base <= 0) return 0;

  let multiplier = 1;
  if (options.isIrrigated) {
    multiplier += options.irrigationBonus ?? 0.15;
  }
  if (options.hasCidery && ['crop-apple-tree', 'crop-pear-tree', 'crop-plum-tree', 'crop-cherry-tree', 'crop-strawberry'].includes(type)) multiplier += 0.35;

  return Math.round(base * multiplier);
}

/** Identical bonuses for the item inspector, individual harvest and bulk harvest. */
export function computeFarmCropHarvestReward(type: FarmItemType, x: number, z: number, grid: FarmGridCell[][], season: Season): number {
  const irrigationBonus = getCellIrrigationBonus(x, z, grid, type);
  return computeCropHarvestReward(type, { season, isIrrigated: irrigationBonus > 0, irrigationBonus,
    hasWindmill: hasItemOnGrid(grid, 'building-windmill'), hasBakery: hasItemOnGrid(grid, 'building-bakery'), hasCidery: hasItemOnGrid(grid, 'building-cidery') });
}

export interface FarmSummary {
  categoryStats: FarmCategoryStats;
  farmValue: number;
  weeklyPassiveIncome: number;
  ripeCount: number;
  witheredCount: number;
  growingCount: number;
  hasWindmill: boolean;
  hasGreenhouse: boolean;
  hasMarket: boolean;
  allFedBonus?: boolean;
}

/**
 * Aggregiert Hofwert, wöchentliches Nebeneinkommen inkl. Synergien (Hofladen,
 * Fütterung und Käserei) sowie aktuelle Ernte- und Verwelkungs-Zähler für das HUD.
 */
export function computeFarmSummary(
  grid: FarmGridCell[][],
  week: number,
  _season: Season,
  feedInventory: FarmFeedInventory = DEFAULT_FEED_INVENTORY
): FarmSummary {
  const pastureClusters = computePastureClusters(grid, grid.length);
  const coverage = evaluateFeedCoverage(feedInventory, computeWeeklyFeedDemand(pastureClusters, grid));
  const hasFedCows = coverage.cowFed && pastureClusters.some(cluster => cluster.animalType === 'cow' && cluster.animalCount > 0);
  const isFed = (type: FarmItemType) => {
    if (type === 'animal-fishfarm') return coverage.chickenFed;
    const animal = getPastureAnimalType(type);
    return animal === 'chicken' ? coverage.chickenFed
      : animal === 'sheep' ? coverage.sheepFed
      : animal === 'cow' ? coverage.cowFed : true;
  };
  const fedAnimalCount = pastureClusters.reduce((sum, cluster) => {
    const type = cluster.animalType === 'chicken' ? 'animal-chicken'
      : cluster.animalType === 'sheep' ? 'animal-sheep' : 'animal-cow';
    return sum + (isFed(type) ? cluster.animalCount : 0);
  }, 0);
  const productiveStalls = new Set(pastureClusters.filter(cluster => cluster.animalCount > 0).flatMap(cluster => cluster.stallCells.map(cell => `${cell.x},${cell.z}`)));
  let fedCowIncome = 0;
  const categoryStats: FarmCategoryStats = { crops: 0, animals: 0, buildings: 0 };
  let farmValue = 0;
  let passiveIncome = 0;
  let ripeCount = 0;
  let witheredCount = 0;
  let growingCount = 0;
  let hasWindmill = false;
  let hasGreenhouse = false;
  let hasMarket = false;
  let hasDairy = false;
  let hasManor = false;
  let hasPavilion = false;

  for (let z = 0; z < grid.length; z++) {
    const row = grid[z];
    for (let x = 0; x < row.length; x++) {
      const cell = row[x];
      if (!cell?.type || !cell.isMainTile) continue;

      const def = FARM_CATALOG[cell.type];
      if (!def) continue;

      farmValue += def.farmValue;
      if (isFed(cell.type) && (cell.type !== 'building-dairy' || hasFedCows) && (!isStallTile(cell.type) || productiveStalls.has(`${x},${z}`))) passiveIncome += def.weeklyIncome;
      if (cell.type === 'animal-cow' && isFed(cell.type)) fedCowIncome += def.weeklyIncome;

      if (cell.type === 'building-windmill') hasWindmill = true;
      if (cell.type === 'building-greenhouse') hasGreenhouse = true;
      if (cell.type === 'building-market') hasMarket = true;
      if (cell.type === 'building-dairy') hasDairy = true;
      if (cell.type === 'building-manor') hasManor = true;
      if (cell.type === 'building-pavilion') hasPavilion = true;

      if (def.category === 'crop') {
        categoryStats.crops += 1;
        const irrigated = isCellIrrigated(x, z, grid, cell.type);
        const state = computeCropState(cell, week, irrigated);
        if (state === 'ripe') {
          ripeCount += 1;
        } else if (state === 'withered') {
          witheredCount += 1;
        } else {
          growingCount += 1;
        }
      } else if (def.category === 'animal') {
        if (isStallTile(cell.type)) categoryStats.buildings += 1;
        if (!isPastureTile(cell.type) && !isStallTile(cell.type)) {
          categoryStats.animals += 1;
        }
      } else if (def.category === 'building') {
        categoryStats.buildings += 1;
      }
    }
  }

  // Weide-Cluster berechnen: Tiere summieren und Stall-Bonus anwenden
  for (const cluster of pastureClusters) {
    categoryStats.animals += cluster.animalCount;
    const pastureType = cluster.animalType === 'chicken' ? 'animal-chicken'
      : cluster.animalType === 'sheep' ? 'animal-sheep' : 'animal-cow';
    if (isFed(pastureType) && cluster.hasStall && cluster.stallBonus > 0) {
      const pastureBaseIncome = cluster.pastureCells.reduce((sum, c) => {
        const cell = grid[c.z]?.[c.x];
        const def = cell?.type ? FARM_CATALOG[cell.type] : null;
        return sum + (def?.weeklyIncome || 0);
      }, 0);
      passiveIncome += Math.round(pastureBaseIncome * cluster.stallBonus);
    }
  }

  if (hasDairy) passiveIncome += Math.round(fedCowIncome * FARM_DAIRY_BONUS);

  if (
    hasMarket &&
    categoryStats.crops > 0 &&
    fedAnimalCount > 0 &&
    categoryStats.buildings > 0
  ) {
    passiveIncome += 40;
  }

  // Prestige-Gebäude Boni
  if (hasManor) {
    passiveIncome += 80;
  }
  if (hasPavilion) {
    passiveIncome += 45;
  }

  // Tierfütterungs-Bonus (+15 % Erlös auf alle Weiden, wenn Vorräte für alle Tiere reichen)
  let allFedBonus = false;
  if (feedInventory && categoryStats.animals > 0) {
    allFedBonus = coverage.allFed;
    if (coverage.allFed) {
      const totalPastureIncome = pastureClusters.reduce((acc, cl) => {
        return (
          acc +
          cl.pastureCells.reduce((sub, c) => {
            const cell = grid[c.z]?.[c.x];
            const def = cell?.type ? FARM_CATALOG[cell.type] : null;
            return sub + (def?.weeklyIncome || 0);
          }, 0)
        );
      }, 0);
      passiveIncome += Math.round(totalPastureIncome * FARM_FED_BONUS);
    }
  }

  return {
    categoryStats,
    farmValue,
    weeklyPassiveIncome: passiveIncome,
    ripeCount,
    witheredCount,
    growingCount,
    hasWindmill,
    hasGreenhouse,
    hasMarket,
    allFedBonus,
  };
}
