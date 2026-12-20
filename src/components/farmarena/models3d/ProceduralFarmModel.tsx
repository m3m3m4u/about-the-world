'use client';

/**
 * Prozedurales 3D-Modell-Routing: wählt je nach Item-Kategorie das passende Three.js-Teilmodell
 * und überschreibt im Vorschau-Modus Transparenz sowie Gültigkeits-Einfärbung.
 */

import React, { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { FARM_CATALOG } from '../core/farmCatalog';
import { SeasonTheme } from '../core/farmThemes';
import { CropGrowthState, FarmItemType } from '../core/types';
import AnimalModels3D from './AnimalModels3D';
import BuildingModels3D from './BuildingModels3D';
import CropModels3D from './CropModels3D';
import DecorModels3D from './DecorModels3D';
import PathModels3D from './PathModels3D';
import { FarmGridCell } from '../core/types';
import { getChickenStallRotation } from '../core/farmPastures';
import { getBridgeRotation } from '../core/farmWater';

interface ProceduralFarmModelProps {
  type: FarmItemType;
  position: [number, number, number];
  rotation: number;
  cropState?: CropGrowthState;
  seasonTheme: SeasonTheme;
  isPreview?: boolean;
  isInvalid?: boolean;
  isPedestalPreview?: boolean;
  gridData?: FarmGridCell[][];
  gridX?: number;
  gridZ?: number;
  onRightClick?: (e: import('@react-three/fiber').ThreeEvent<MouseEvent>) => void;
}

export default function ProceduralFarmModel({
  type,
  position,
  rotation,
  cropState = 'seedling',
  seasonTheme,
  isPreview = false,
  isInvalid = false,
  isPedestalPreview = false,
  gridData,
  gridX,
  gridZ,
  onRightClick,
}: ProceduralFarmModelProps) {
  const groupRef = useRef<THREE.Group>(null);
  const def = FARM_CATALOG[type];
  const category = def?.category;
  const facing = type === 'stall-chicken' && gridData && gridX !== undefined && gridZ !== undefined
    ? getChickenStallRotation(gridData, gridX, gridZ, rotation)
    : type === 'road-bridge' && gridData && gridX !== undefined && gridZ !== undefined
    ? getBridgeRotation(gridData, gridX, gridZ, rotation)
    : rotation;

  useLayoutEffect(() => {
    if (!isPreview || !groupRef.current) return;
    const previewMaterials: Array<{ mesh: THREE.Mesh; original: THREE.Material; preview: THREE.MeshStandardMaterial; castShadow: boolean; receiveShadow: boolean }> = [];
    const tint = new THREE.Color(isInvalid ? '#df6758' : '#9fe4f2');

    groupRef.current.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const original = mesh.material;
        if (Array.isArray(original) || !(original instanceof THREE.MeshStandardMaterial)) return;
        // Animals share materials across the herd; the placement ghost needs its own copy.
        const mat = original.clone();
        mesh.material = mat;
        previewMaterials.push({ mesh, original, preview: mat, castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow });
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mat.transparent = true;
        mat.opacity = 0.72;
        mat.depthWrite = false;
        mat.color.lerp(tint, isInvalid ? 0.65 : 0.22);
        mat.emissive.copy(tint);
        mat.emissiveIntensity = 0.12;
        mat.needsUpdate = true;
      }
    });
    return () => {
      for (const { mesh, original, preview, castShadow, receiveShadow } of previewMaterials) {
        mesh.material = original;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
        preview.dispose();
      }
    };
  }, [isPreview, isInvalid, type, cropState, facing, gridX, gridZ]);

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={[0, (facing * Math.PI) / 180, 0]}
      onContextMenu={onRightClick}
    >
      {category === 'crop' && (
        <CropModels3D type={type} cropState={cropState} isPreview={isPreview}
          isMature={gridX !== undefined && gridZ !== undefined && Number.isFinite(gridData?.[gridZ]?.[gridX]?.lastHarvestedWeek)} />
      )}
      {category === 'animal' && (
        <AnimalModels3D type={type} isPreview={isPreview || isPedestalPreview} />
      )}
      {category === 'road' && (
        <PathModels3D
          type={type as 'road-dirt' | 'road-stone' | 'road-bridge' | 'fence-wood'}
          seasonTheme={seasonTheme}
          isPreview={isPreview || isPedestalPreview}
          rotation={facing}
          gridData={gridData}
          gridX={gridX}
          gridZ={gridZ}
        />
      )}
      {category === 'decoration' && (
        <DecorModels3D
          type={type}
          seasonTheme={seasonTheme}
          isPreview={isPreview}
        />
      )}
      {category === 'building' && (
        <BuildingModels3D
          type={type}
          seasonTheme={seasonTheme}
          isPreview={isPreview}
        />
      )}
    </group>
  );
}
