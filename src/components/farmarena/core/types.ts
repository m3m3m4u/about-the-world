/** Legacy palette identifiers; the playable landscape now stays constant. */
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

/** Wachstums- und Erntezustand einer Feldfrucht. */
export type CropGrowthState = 'seedling' | 'growing' | 'ripe' | 'withered';

export type FarmItemCategory = 'crop' | 'animal' | 'building' | 'road' | 'decoration';

export type FarmItemType =
  | 'road-bridge'
  | 'animal-fishfarm'
  | 'crop-carrot'
  | 'crop-strawberry'
  | 'crop-wheat'
  | 'crop-potato'
  | 'crop-corn'
  | 'crop-sunflower'
  | 'crop-pumpkin'
  | 'crop-clover'
  | 'crop-beet'
  | 'crop-apple-tree'
  | 'crop-cherry-tree'
  | 'crop-pear-tree'
  | 'crop-plum-tree'
  | 'crop-walnut-tree'
  | 'animal-chicken'
  | 'stall-chicken'
  | 'animal-bees'
  | 'animal-sheep'
  | 'stall-sheep'
  | 'animal-cow'
  | 'stall-cow'
  | 'building-well'
  | 'building-silo'
  | 'building-feedmill'
  | 'building-barn'
  | 'building-windmill'
  | 'building-greenhouse'
  | 'building-market'
  | 'building-farmhouse'
  | 'building-tractor'
  | 'building-watertower'
  | 'building-bakery'
  | 'building-cidery'
  | 'building-dairy'
  | 'building-windmill-pump'
  | 'building-pavilion'
  | 'building-fountain'
  | 'building-manor'
  | 'building-grand-orangerie'
  | 'building-riding-hall'
  | 'building-farm-castle'
  | 'road-dirt'
  | 'road-stone'
  | 'fence-wood'
  | 'deco-oak'
  | 'deco-pine'
  | 'deco-haybale'
  | 'deco-pond'
  | 'deco-flowerbed'
  | 'deco-statue'
  | 'deco-dovecove'
  | 'deco-campfire';

/** Repräsentiert eine Rasterzelle auf dem Bauernhof; größere Objekte nutzen `isMainTile` und `occupiedBy`. */
export interface FarmGridCell {
  /** Gelände bleibt auch nach dem Abreißen eines Bauwerks erhalten. */
  terrain?: 'land' | 'stream' | 'lake' | 'rock';
  terrainVersion?: number;
  type: FarmItemType | null;
  rotation: number;
  buildingId?: string;
  isMainTile?: boolean;
  occupiedBy?: { x: number; z: number };
  plantedWeek?: number;
  lastHarvestedWeek?: number;
  cropState?: CropGrowthState;
  /** Gibt an, ob dieses Feld vom Spieler freigeschaltet/gekauft wurde. */
  owned?: boolean;
}

/** Statische Katalog-Definition eines platzierbaren Hofobjekts oder einer Feldfrucht. */
export interface FarmItemDef {
  type: FarmItemType;
  name: string;
  category: FarmItemCategory;
  price: number;
  size: { width: number; depth: number };
  farmValue: number;
  weeklyIncome: number;
  starterUnlocked: boolean;
  description: string;
  growthWeeks?: number;
  /** Abstand zwischen zwei Ernten nach der ersten Baumreife. */
  harvestIntervalWeeks?: number;
  maxCount?: number;
  witherAfterWeeks?: number;
  harvestReward?: number;
  isPerennial?: boolean;
  unlockCost?: number;
}

export type CheckFarmItemAffordability = (type: FarmItemType) => {
  canAfford: boolean;
  price: number;
  reason?: string;
};

export interface FarmCategoryStats {
  crops: number;
  animals: number;
  buildings: number;
}

/** Vorräte der selbst erzeugten Futtermittel für Tiere. */
export interface FarmFeedInventory {
  /** Körnerfutter für Hühner (aus Weizen, Sonnenblumen, Mais) */
  grain: number;
  /** Wiesenheu für Schafe (aus Futterklee, Luzerne, Stroh) */
  hay: number;
  /** Silage & Kraftfutter für Kühe (aus Futterrüben, Mais, Schrot) */
  silage: number;
}

/** Status der Futterversorgung und Wochenbedarf. */
export interface FarmFeedStatus {
  fishFarmCount: number;
  inventory: FarmFeedInventory;
  capacity: number;
  weeklyDemand: {
    grain: number;
    hay: number;
    silage: number;
  };
  feedCoverage: {
    chickenFed: boolean;
    sheepFed: boolean;
    cowFed: boolean;
    allFed: boolean;
  };
  hasFeedMill: boolean;
  hasSilo: boolean;
}
