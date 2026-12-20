'use client';

import React from 'react';
import StoneRoadModel from './StoneRoad3D';
import { DirtRoadCraftDetails, WoodFenceCraft } from './FarmBoundaryCraft3D';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';
import { FarmBridge3D } from './WaterStructures3D';
import { SeasonTheme } from '../core/farmThemes';
import { FarmGridCell, FarmItemType } from '../core/types';
import { getBridgeEnds } from '../core/farmWater';

export interface PathNeighbors {
  north: boolean;
  south: boolean;
  east: boolean;
  west: boolean;
}

interface PathModels3DProps {
  type: 'road-dirt' | 'road-stone' | 'road-bridge' | 'fence-wood';
  seasonTheme: SeasonTheme;
  isPreview?: boolean;
  rotation?: number;
  gridData?: FarmGridCell[][];
  gridX?: number;
  gridZ?: number;
  customNeighbors?: PathNeighbors;
}

/**
 * Ermittelt deterministische Pseudo-Zufallszahlen für die Kiesel-, Fugen- und Randverteilung
 * anhand der Zell-Koordinaten, sodass Wege statisch stabil und ohne Frame-Jitter bleiben.
 */
function pseudoHash(x: number, z: number, offset = 0): number {
  const n = Math.sin(x * 12.9898 + z * 78.233 + offset * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Prüft, ob ein Nachbar-Tile anbindungskompatibel ist.
 * - Feldwege und Natursteinwege verbinden sich nahtlos miteinander.
 * - Zäune verbinden sich mit angrenzenden Zäunen.
 */
function isPathConnected(targetType: string, neighborType: FarmItemType | null | undefined): boolean {
  if (!neighborType) return false;
  if (targetType === 'road-dirt' || targetType === 'road-stone') {
    return neighborType === 'road-dirt' || neighborType === 'road-stone' || neighborType === 'road-bridge';
  }
  if (targetType === 'fence-wood') {
    return neighborType === 'fence-wood';
  }
  return false;
}

export function computePathNeighbors(
  type: string,
  gridData?: FarmGridCell[][],
  gridX?: number,
  gridZ?: number,
  customNeighbors?: PathNeighbors,
  isPreview = false
): PathNeighbors {
  if (customNeighbors) return customNeighbors;
  if (isPreview || !gridData || gridX === undefined || gridZ === undefined) {
    if (type === 'fence-wood') {
      return { north: false, south: false, east: false, west: false };
    }
    // In der Vorschau: Gerader Nord-Süd-Verlauf zur besten Präsentation
    return { north: true, south: true, east: false, west: false };
  }

  const connects = (x: number, z: number, axis: number) => {
    const cell = gridData[z]?.[x];
    if (!isPathConnected(type, cell?.type)) return false;
    return cell?.type !== 'road-bridge' || ((cell.rotation % 180) + 180) % 180 === axis;
  };
  const north = connects(gridX, gridZ - 1, 0);
  const south = connects(gridX, gridZ + 1, 0);
  const east = connects(gridX + 1, gridZ, 90);
  const west = connects(gridX - 1, gridZ, 90);

  return { north, south, east, west };
}

/**
 * 3D-Modell für den natürlichen ländlichen Feldweg (road-dirt):
 * - Nahtlose Verbindung zu Nachbar-Wegkacheln (keine harten Kanten oder Spalten)
 * - Ausgeprägte, organische Fahrspuren (Fahrrillen) in Richtung der Anschlüsse
 * - Leicht erhöhter Mittelstreifen mit feinem Bewuchs
 * - Flusskiesel, Schotter und weiche Randbegrünung an freien Wiesenseiten
 */
function DirtRoadModel({
  neighbors,
  seasonTheme,
  seed,
}: {
  neighbors: PathNeighbors;
  seasonTheme: SeasonTheme;
  seed: number;
}) {
  const { north, south, east, west } = neighbors;
  const isIsolated = !north && !south && !east && !west;
  const isCross = north && south && east && west;

  return (
    <group>
      {/* 1. Haupt-Erdbett: nahtlos 1.0 x 1.0, warme Ton-/Lehmfarbe */}
      <mesh receiveShadow position={[0, 0.012, 0]}>
        <boxGeometry args={[1.002, 0.024, 1.002]} />
        <meshStandardMaterial color="#8c795c" roughness={0.96} />
      </mesh>

      {/* 2. Feine Schotter-Oberschicht mit natürlicher Tönung */}
      <mesh receiveShadow position={[0, 0.022, 0]}>
        <boxGeometry args={[0.96, 0.012, 0.96]} />
        <FarmSurfaceMaterial surface="soil" color="#a08c6c" roughness={0.97} />
      </mesh>

      {/* 3. Fahrrillen (eingefahrene Radspuren) */}
      {/* Nord-Süd Fahrrillen */}
      {(north || south || isIsolated) && (
        <group>
          {/* Linke Spur */}
          <mesh
            receiveShadow
            position={[-0.22, 0.026, north && south ? 0 : north ? -0.25 : south ? 0.25 : 0]}
          >
            <boxGeometry
              args={[
                0.14,
                0.01,
                north && south ? 1.004 : isIsolated ? 0.72 : 0.502,
              ]}
            />
            <meshStandardMaterial color="#887357" roughness={0.98} />
          </mesh>

          {/* Rechte Spur */}
          <mesh
            receiveShadow
            position={[0.22, 0.026, north && south ? 0 : north ? -0.25 : south ? 0.25 : 0]}
          >
            <boxGeometry
              args={[
                0.14,
                0.01,
                north && south ? 1.004 : isIsolated ? 0.72 : 0.502,
              ]}
            />
            <meshStandardMaterial color="#887357" roughness={0.98} />
          </mesh>

          {/* Mittlerer Gras-/Krautstreifen zwischen den Spuren */}
          <mesh receiveShadow position={[0, 0.028, 0]}>
            <boxGeometry args={[0.16, 0.008, 0.88]} />
            <meshStandardMaterial color="#9a8b65" roughness={0.92} />
          </mesh>
        </group>
      )}

      {/* Ost-West Fahrrillen */}
      {(east || west) && (
        <group>
          {/* Obere Spur */}
          <mesh
            receiveShadow
            position={[east && west ? 0 : east ? 0.25 : -0.25, 0.028, -0.22]}
          >
            <boxGeometry
              args={[
                east && west ? 1.004 : 0.502,
                0.01,
                0.14,
              ]}
            />
            <meshStandardMaterial color="#887357" roughness={0.98} />
          </mesh>

          {/* Untere Spur */}
          <mesh
            receiveShadow
            position={[east && west ? 0 : east ? 0.25 : -0.25, 0.028, 0.22]}
          >
            <boxGeometry
              args={[
                east && west ? 1.004 : 0.502,
                0.01,
                0.14,
              ]}
            />
            <meshStandardMaterial color="#887357" roughness={0.98} />
          </mesh>
        </group>
      )}

      {/* Kreuzungs- oder Abbiege-Zentrum: verdichtete Wendefläche */}
      {(isCross || (north && east) || (north && west) || (south && east) || (south && west)) && (
        <mesh receiveShadow position={[0, 0.035, 0]}>
          <cylinderGeometry args={[0.34, 0.38, 0.004, 20]} />
          <meshStandardMaterial color="#947f60" roughness={0.96} />
        </mesh>
      )}

      <DirtRoadCraftDetails neighbors={neighbors} seed={seed} foliage={seasonTheme.foliagePrimary} />
    </group>
  );
}

/**
 * Haupt-Renderer für alle Wege & Zaunstrukturen im Spiel
 */
export default function PathModels3D({
  type,
  seasonTheme,
  isPreview = false,
  rotation = 0,
  gridData,
  gridX,
  gridZ,
  customNeighbors,
}: PathModels3DProps) {
  const neighbors = computePathNeighbors(
    type,
    gridData,
    gridX,
    gridZ,
    customNeighbors,
    isPreview
  );

  const seed = pseudoHash(gridX ?? 3, gridZ ?? 7);

  switch (type) {
    case 'road-bridge': {
      const ends = gridData && gridX !== undefined && gridZ !== undefined ? getBridgeEnds(gridData, gridX, gridZ, rotation) : undefined;
      return <FarmBridge3D isPreview={isPreview} {...ends} />;
    }
    case 'road-dirt':
      return <DirtRoadModel neighbors={neighbors} seasonTheme={seasonTheme} seed={seed} />;
    case 'road-stone':
      return <StoneRoadModel neighbors={neighbors} seasonTheme={seasonTheme} seed={seed} />;
    case 'fence-wood':
      return <WoodFenceCraft neighbors={neighbors} />;
    default:
      return null;
  }
}
