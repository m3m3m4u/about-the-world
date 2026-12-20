'use client';

import React from 'react';
import { FarmItemType } from '../core/types';
import BeeHive3D from './BeeHive3D';
import PastureGround3D from './PastureGround3D';
import StallModels3D from './StallModels3D';
import { FishFarm3D } from './WaterStructures3D';

interface AnimalModels3DProps {
  type: FarmItemType;
  isPreview?: boolean;
}

/**
 * Modulares Routing für Weiden, Ställe und Hoftiere:
 * - PastureGround3D (Erweiterbare 1x1 Weideflächen für Hühner, Schafe, Kühe)
 * - StallModels3D (Stallgebäude für Hühner, Schafe, Kühe)
 * - BeeHive3D (Bienenstock)
 */
export default function AnimalModels3D({ type, isPreview = false }: AnimalModels3DProps) {
  if (type === 'animal-fishfarm') return <FishFarm3D isPreview={isPreview} />;
  if (type === 'animal-chicken' || type === 'animal-sheep' || type === 'animal-cow') {
    return <PastureGround3D type={type} isPreview={isPreview} />;
  }

  if (type === 'stall-chicken' || type === 'stall-sheep' || type === 'stall-cow') {
    return <StallModels3D type={type} isPreview={isPreview} />;
  }

  if (type === 'animal-bees') {
    return <BeeHive3D isPreview={isPreview} />;
  }

  return null;
}
