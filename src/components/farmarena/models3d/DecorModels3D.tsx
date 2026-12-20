'use client';

import React from 'react';
import DuckPondCraft from './DuckPondCraft3D';
import DetailedTree3D from './DetailedTree3D';
import { DovecoteCraft } from './FarmEstateCraft3D';
import { CampfireCraft, HarvestMonumentCraft, HayBalesCraft } from './FarmRusticCraft3D';
import FlowerPatch3D from './FlowerPatch3D';
import { FarmItemType } from '../core/types';
import { SeasonTheme } from '../core/farmThemes';

interface DecorModels3DProps {
  type: FarmItemType;
  seasonTheme: SeasonTheme;
  isPreview?: boolean;
}

/**
 * 3D-Modelle für Wege, Zäune, Bäume, Heuballen und den Ententeich
 * mit hohem Detailgrad, natürlichen Proportionen und saisonalen Anpassungen.
 */
export default function DecorModels3D({
  type,
  seasonTheme,
  isPreview = false,
}: DecorModels3DProps) {
  switch (type) {
    case 'deco-oak':
    case 'deco-pine':
      return <DetailedTree3D type={type} primary={seasonTheme.foliagePrimary} secondary={seasonTheme.foliageSecondary} />;

    case 'deco-haybale':
      return <HayBalesCraft />;

    case 'deco-pond':
      return <DuckPondCraft isPreview={isPreview} foliage={seasonTheme.foliagePrimary} />;

    case 'deco-flowerbed':
      return <FlowerPatch3D foliage={seasonTheme.foliagePrimary} />;

    case 'deco-campfire':
      return <CampfireCraft />;

    case 'deco-dovecove':
      return <DovecoteCraft />;

    case 'deco-statue':
      return <HarvestMonumentCraft />;

    default:
      return null;
  }
}
