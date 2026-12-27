import type { BuildingType, GridCell } from '../arena/digitalarena/types';
import {
  buildingData,
  getBuildingCategory,
  getBuildingPoints,
  getBuildingPrice,
} from '../arena/digitalarena/buildingData';
import { createStarterGrid } from '../citybuilder/games/matharena/config';
import { getCityPlacementIssue, writeCityPlot } from '../citybuilder/games/matharena/cityPlacement';
import { getCityDemolitionRefund, removeCityTile } from '../citybuilder/games/matharena/cityWater';
import { isCityBuildingAnchor, countCityPopulation } from '../citybuilder/games/matharena/cityPopulation';
import { getCityNeighborhood } from '../citybuilder/games/matharena/cityNeighborhood';
import { getCityPower, getCityPowerIncomeLoss } from '../citybuilder/games/matharena/cityPower';
import type { FarmGridCell, FarmItemType, FarmFeedInventory } from '../farmarena/core/types';
import { createStarterFarmGrid } from '../farmarena/core/starterGrid';
import {
  FARM_CATALOG,
  getFarmItemPrice,
  getFarmItemSize,
  computeCropState,
} from '../farmarena/core/farmCatalog';
import {
  computeFarmSummary,
  computeFarmCropHarvestReward,
  isCellIrrigated,
  hasItemOnGrid,
} from '../farmarena/core/farmMath';
import { getFarmPlacementError, getStoredFarmItemCells } from '../farmarena/core/farmPlacement';
import { getBridgeRotation } from '../farmarena/core/farmWater';
import { computePastureClusters, getChickenStallRotation } from '../farmarena/core/farmPastures';
import { getFieldBuyCost, getPurchasedFieldCount, isAdjacentToOwned } from '../farmarena/core/farmTerritory';
import {
  DEFAULT_FEED_INVENTORY,
  computeFeedCapacity,
  addHarvestFeed,
  computeWeeklyFeedDemand,
  weeklyFeedSupply,
} from '../farmarena/core/farmFeed';
import { FARM_BASE_WEEKLY_INCOME } from '../farmarena/core/farmEconomy';

export const INITIAL_STARS = 3;
export const STREAK_FOR_STAR = 3;
export type Game = 'city' | 'farm';
type Base = { coins: number; turn: number; version: number; stars?: number; streak?: number };
export type World = Base &
  ({ game: 'city'; grid: GridCell[][] } | { game: 'farm'; grid: FarmGridCell[][]; feed: FarmFeedInventory });
export type Action = { tool: string; rotation: number; x: number; z: number };

export interface QuizOutcome {
  world: World;
  earnedStars: number;
  streak: number;
  completedStreak: boolean;
}

export function getStars(world: World): number {
  return typeof world.stars === 'number' ? world.stars : INITIAL_STARS;
}

export function getStreak(world: World): number {
  return typeof world.streak === 'number' && Number.isInteger(world.streak) && world.streak >= 0
    ? world.streak % STREAK_FOR_STAR
    : 0;
}

export function awardStars(world: World, earned: number): World {
  if (!Number.isInteger(earned) || earned <= 0) return world;
  return { ...world, version: world.version + 1, stars: getStars(world) + earned, streak: getStreak(world) };
}

export function recordQuizOutcome(world: World, correct: boolean): QuizOutcome {
  const prevStars = getStars(world);
  const prevStreak = getStreak(world);
  if (!correct) {
    if (prevStreak === 0) {
      return { world, earnedStars: 0, streak: 0, completedStreak: false };
    }
    return {
      world: { ...world, version: world.version + 1, stars: prevStars, streak: 0 },
      earnedStars: 0,
      streak: 0,
      completedStreak: false,
    };
  }
  const nextStreak = prevStreak + 1;
  if (nextStreak >= STREAK_FOR_STAR) {
    return {
      world: { ...world, version: world.version + 1, stars: prevStars + 1, streak: 0 },
      earnedStars: 1,
      streak: 0,
      completedStreak: true,
    };
  }
  return {
    world: { ...world, version: world.version + 1, stars: prevStars, streak: nextStreak },
    earnedStars: 0,
    streak: nextStreak,
    completedStreak: false,
  };
}

export function start(game: Game): World {
  const base = { version: 0, turn: 1, stars: INITIAL_STARS, streak: 0 };
  return game === 'city'
    ? { ...base, game, coins: 5000, grid: createStarterGrid() }
    : { ...base, game, coins: 1500, grid: createStarterFarmGrid(), feed: DEFAULT_FEED_INVENTORY };
}

function cityIncome(grid: GridCell[][]) {
  let residential = 0;
  let commercial = 0;
  let industrial = 0;
  let prestigeIncome = 0;
  let buildingCount = 0;
  let decoCount = 0;

  grid.forEach((row) => {
    row.forEach((cell) => {
      if (isCityBuildingAnchor(cell)) {
        const category = getBuildingCategory(cell.type);
        const points = getBuildingPoints(cell.type);

        switch (category) {
          case 'residential':
            residential += points;
            buildingCount++;
            break;
          case 'commercial':
            commercial += points;
            buildingCount++;
            break;
          case 'industrial':
            industrial += points;
            buildingCount++;
            break;
          case 'prestige':
            prestigeIncome += buildingData[cell.type].yearlyIncome ?? 0;
            break;
        }

        if (buildingData[cell.type]?.greenery) {
          decoCount++;
        }
      }
    });
  });

  const baseIncome = Math.floor((residential + commercial + industrial) * 0.6);
  const minPoints = Math.min(residential, commercial, industrial);
  const balanceBonus = minPoints > 0 ? Math.floor(minPoints * 0.4) : 0;

  // Grünanlagen-Quote: mind. 3 Gebäude und mind. 1 Grünfläche pro 4 Gebäude (Quote >= 25%)
  const neededGreen = Math.ceil(buildingCount * 0.25);
  const isGreen = buildingCount >= 3 && decoCount >= neededGreen;
  const greenBonus = isGreen ? Math.max(5, Math.floor(baseIncome * 0.15)) : 0;
  return (baseIncome + balanceBonus + greenBonus) * 2 + prestigeIncome;
}

export function stats(world: World) {
  if (world.game === 'city') {
    const population = countCityPopulation(world.grid);
    const power = getCityPower(world.grid, population);
    const gross = cityIncome(world.grid) + getCityNeighborhood(world.grid).income;
    return { population, power, income: 240 + gross - getCityPowerIncomeLoss(gross, power) };
  }
  const summary = computeFarmSummary(world.grid, world.turn, 'spring', world.feed);
  return { ripe: summary.ripeCount, income: FARM_BASE_WEEKLY_INCOME + summary.weeklyPassiveIncome };
}

export function prices(world: World): Record<string, number> {
  const counts = new Map<string, number>();
  for (const row of world.grid)
    for (const cell of row) {
      if (cell.type && cell.isMainTile) counts.set(cell.type, (counts.get(cell.type) ?? 0) + 1);
    }
  const catalog = world.game === 'city' ? buildingData : FARM_CATALOG;
  return Object.fromEntries(
    Object.keys(catalog).map((key) => [
      key,
      world.game === 'city'
        ? getBuildingPrice(key as BuildingType, counts.get(key))
        : getFarmItemPrice(key as FarmItemType, counts.get(key)),
    ]),
  );
}

function nextFeed(grid: FarmGridCell[][], feed: FarmFeedInventory) {
  const demand = computeWeeklyFeedDemand(computePastureClusters(grid, grid.length), grid);
  const supply = weeklyFeedSupply(
    hasItemOnGrid(grid, 'building-feedmill'),
    hasItemOnGrid(grid, 'building-silo'),
  );
  const cap = computeFeedCapacity(grid);
  const next = { ...feed };
  for (const key of Object.keys(feed) as (keyof FarmFeedInventory)[]) {
    const remaining = Math.max(0, feed[key] - demand[key]);
    next[key] = remaining + Math.min(supply[key], Math.max(0, cap - remaining));
  }
  return next;
}

// Both local and authenticated worlds use the same rules. Only actions cross the API.
export function play(
  world: World,
  action: Action,
): World | 'invalid' | 'poor' | 'road' | 'land' | 'unripe' | 'stall' | 'noStars' {
  const { x, z, tool, rotation } = action;
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(z) ||
    !world.grid[z]?.[x] ||
    ![0, 90, 180, 270].includes(rotation) ||
    typeof tool !== 'string'
  )
    return 'invalid';
  const version = world.version + 1;
  const stars = getStars(world);
  const streak = getStreak(world);
  const buildingId = 'plot-' + version;
  if (tool === 'next') {
    if (stars < 1) return 'noStars';
    const base = { version, turn: world.turn + 1, coins: world.coins + stats(world).income, stars: stars - 1, streak };
    return world.game === 'city'
      ? { ...world, ...base }
      : { ...world, ...base, feed: nextFeed(world.grid, world.feed) };
  }
  if (world.game === 'city') {
    const cell = world.grid[z][x];
    if (tool === 'remove') {
      if (!cell.type || cell.type === 'water') return 'invalid';
      const grid = world.grid.map((row) =>
        row.map((c) =>
          c === cell || (cell.buildingId && c.buildingId === cell.buildingId) ? removeCityTile(c) : c,
        ),
      );
      return { ...world, grid, version, stars, streak, coins: world.coins + getCityDemolitionRefund(cell) };
    }
    if (!Object.hasOwn(buildingData, tool)) return 'invalid';
    const type = tool as BuildingType;
    const issue = getCityPlacementIssue(world.grid, x, z, type, rotation);
    if (issue) return issue.includes('Straßenanschluss') ? 'road' : 'invalid';
    const coins = world.coins - prices(world)[type];
    if (coins < 0) return 'poor';
    return {
      ...world,
      version,
      stars,
      streak,
      coins,
      grid: writeCityPlot(world.grid, { x, z }, type, rotation, buildingId),
    };
  }

  const grid = world.grid.map((row) => row.slice());
  const cell = grid[z][x];
  if (tool === 'buy') {
    if (!isAdjacentToOwned(x, z, grid, grid.length)) return 'land';
    const coins = world.coins - getFieldBuyCost(getPurchasedFieldCount(grid));
    if (coins < 0) return 'poor';
    grid[z][x] = { ...cell, owned: true };
    return { ...world, version, stars, streak, grid, coins };
  }
  if (!cell.owned) return 'land';
  if (tool === 'remove' || tool === 'harvest') {
    const anchor = cell.occupiedBy ?? { x, z };
    const main = grid[anchor.z][anchor.x];
    if (!main.type) return 'invalid';
    const def = FARM_CATALOG[main.type];
    const harvest = tool === 'harvest';
    if (
      harvest &&
      (def.category !== 'crop' ||
        computeCropState(main, world.turn, isCellIrrigated(anchor.x, anchor.z, grid, main.type)) !== 'ripe')
    )
      return 'unripe';
    const reward = harvest
      ? computeFarmCropHarvestReward(main.type, anchor.x, anchor.z, grid, 'spring')
      : Math.floor(def.price / 2);
    const feed = harvest ? addHarvestFeed(world.feed, main.type, computeFeedCapacity(grid)) : world.feed;
    for (const pos of getStoredFarmItemCells(grid, anchor.x, anchor.z)) {
      const old = grid[pos.z][pos.x];
      grid[pos.z][pos.x] =
        harvest && def.isPerennial
          ? { ...old, lastHarvestedWeek: world.turn }
          : {
              type: null,
              owned: true,
              rotation: 0,
              terrain: old.terrain,
              terrainVersion: old.terrainVersion,
            };
    }
    return { ...world, version, stars, streak, grid, feed, coins: world.coins + reward };
  }
  if (!Object.hasOwn(FARM_CATALOG, tool)) return 'invalid';
  const type = tool as FarmItemType;
  const issue = getFarmPlacementError(grid, x, z, type, rotation);
  if (issue) {
    if (issue.includes('Kaufe')) return 'land';
    if (type.startsWith('stall-')) return 'stall';
    return issue.includes('Weg') || issue.includes('Feldweg') ? 'road' : 'invalid';
  }
  const coins = world.coins - prices(world)[type];
  if (coins < 0) return 'poor';
  const angle =
    type === 'road-bridge'
      ? getBridgeRotation(grid, x, z, rotation)
      : type === 'stall-chicken'
        ? getChickenStallRotation(grid, x, z, rotation)
        : rotation;
  const size = getFarmItemSize(type, angle);
  for (let dz = 0; dz < size.depth; dz++)
    for (let dx = 0; dx < size.width; dx++) {
      grid[z + dz][x + dx] = {
        ...grid[z + dz][x + dx],
        type,
        rotation: angle,
        buildingId,
        occupiedBy: { x, z },
        isMainTile: !dx && !dz,
        ...(FARM_CATALOG[type].category === 'crop' && { plantedWeek: world.turn }),
      };
    }
  return { ...world, version, stars, streak, grid, coins };
}
