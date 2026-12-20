'use client';

import React from 'react';
import { FarmItemType } from '../core/types';
import { SeasonTheme } from '../core/farmThemes';
import MajorBuildings3D from './MajorBuildings3D';
import UtilityBuildings3D from './UtilityBuildings3D';
import ArtisanBuildings3D from './ArtisanBuildings3D';
import PrestigeBuildings3D from './PrestigeBuildings3D';

interface BuildingModels3DProps {
  type: FarmItemType;
  seasonTheme: SeasonTheme;
  isPreview?: boolean;
}

/**
 * Modulares Routing für alle 16 Hof- & Prestigegebäude:
 * - UtilityBuildings3D: Brunnen, Getreidesilo, Traktorschuppen, Gewächshaus
 * - MajorBuildings3D: Rote Holzscheune, Bauernhaus, Windmühle, Hofladen
 * - ArtisanBuildings3D: Wasserturm, Bäckerei, Mosterei, Käserei
 * - PrestigeBuildings3D: Windkraft-Pumpe, Orangerie-Pavillon, Barock-Springbrunnen, Herrensitz-Gutshaus
 */
export default function BuildingModels3D({
  type,
  isPreview = false,
}: BuildingModels3DProps) {
  if (
    type === 'building-well' ||
    type === 'building-silo' ||
    type === 'building-tractor' ||
    type === 'building-greenhouse'
  ) {
    return <UtilityBuildings3D type={type} isPreview={isPreview} />;
  }

  if (
    type === 'building-barn' ||
    type === 'building-farmhouse' ||
    type === 'building-windmill' ||
    type === 'building-market'
  ) {
    return <MajorBuildings3D type={type} isPreview={isPreview} />;
  }

  if (
    type === 'building-watertower' ||
    type === 'building-bakery' ||
    type === 'building-cidery' ||
    type === 'building-dairy' ||
    type === 'building-feedmill'
  ) {
    return <ArtisanBuildings3D type={type} isPreview={isPreview} />;
  }

  if (
    type === 'building-windmill-pump' ||
    type === 'building-pavilion' ||
    type === 'building-fountain' ||
    type === 'building-manor' ||
    type === 'building-grand-orangerie' ||
    type === 'building-riding-hall' ||
    type === 'building-farm-castle'
  ) {
    return <PrestigeBuildings3D type={type} isPreview={isPreview} />;
  }

  return (
    <mesh castShadow receiveShadow position={[0, 0.25, 0]}>
      <boxGeometry args={[0.7, 0.5, 0.7]} />
      <meshStandardMaterial color="#94a3b8" />
    </mesh>
  );
}
