import type { FarmFeedInventory, FarmItemType } from './types';

/** Feed is stored for livestock, never sold for coins. Shared by harvests and all labels. */
export const FEED_CROPS: Partial<Record<FarmItemType, { yields: Partial<FarmFeedInventory>; animals: string }>> = {
  'crop-wheat': { yields: { grain: 6 }, animals: 'Hühner & Fische' },
  'crop-sunflower': { yields: { grain: 16 }, animals: 'Hühner & Fische' },
  'crop-clover': { yields: { hay: 4 }, animals: 'Schafe' },
  'crop-beet': { yields: { silage: 4 }, animals: 'Kühe' },
  'crop-corn': { yields: { grain: 6, silage: 6 }, animals: 'Hühner, Fische & Kühe' },
};

export function getFeedHarvestLabel(type: FarmItemType): string {
  const names = { grain: 'Körner', hay: 'Heu', silage: 'Silage' };
  return (['grain', 'hay', 'silage'] as const)
    .filter(feed => FEED_CROPS[type]?.yields[feed])
    .map(feed => `+${FEED_CROPS[type]!.yields[feed]} ${names[feed]}`).join(', ');
}
