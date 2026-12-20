'use client';

import React from 'react';
import { FarmItemType } from '../core/types';
import { AnimatedChicken, AnimatedCow, AnimatedSheep } from './PastureAnimals3D';

interface PastureGround3DProps {
  type: FarmItemType;
  isPreview?: boolean;
}

/**
 * 1x1 Weideflächen-Kachel:
 * Rendert saftigen Weideboden mit Kleeblüten, Grasbüscheln und Trampelpfad.
 * Im Vorschau- oder Katalogmodus wird ein Beispiel-Tier gerendert.
 */
export default function PastureGround3D({ type, isPreview = false }: PastureGround3DProps) {
  const isChicken = type === 'animal-chicken';
  const isSheep = type === 'animal-sheep';
  const isCow = type === 'animal-cow';

  // Grasfarben je nach Tierart leicht variiert
  const groundColor = isChicken ? '#5f753c' : isSheep ? '#587a42' : '#4d753b';

  return (
    <group>
      {/* 1x1 Weideboden-Fliese */}
      <mesh receiveShadow position={[0, 0.02, 0]}>
        <boxGeometry args={[0.96, 0.038, 0.96]} />
        <meshStandardMaterial color={groundColor} roughness={0.92} />
      </mesh>

      {/* Leicht eingetretene Erdstelle */}
      <mesh receiveShadow position={[0.12, 0.022, -0.1]}>
        <boxGeometry args={[0.34, 0.04, 0.28]} />
        <meshStandardMaterial color="#604b32" roughness={0.95} />
      </mesh>

      {/* Grasbüschel */}
      {[
        [-0.28, -0.28],
        [0.28, 0.24],
        [-0.24, 0.28],
      ].map(([gx, gz], idx) => (
        <group key={`tuft-${idx}`} position={[gx, 0.04, gz]} rotation={[0, idx * 1.3, 0]}>
          <mesh castShadow>
            <coneGeometry args={[0.045, 0.09, 3]} />
            <meshStandardMaterial color="#65a30d" roughness={0.88} />
          </mesh>
        </group>
      ))}

      {/* Weiße & gelbe Kleeblüten auf der Schaf- und Kuhweide */}
      {!isChicken && (
        <group position={[-0.14, 0.045, 0.2]}>
          <mesh>
            <sphereGeometry args={[0.022, 6, 6]} />
            <meshStandardMaterial color="#fef08a" roughness={0.8} />
          </mesh>
          <mesh position={[0.05, 0, 0.04]}>
            <sphereGeometry args={[0.02, 6, 6]} />
            <meshStandardMaterial color="#ffffff" roughness={0.8} />
          </mesh>
        </group>
      )}

      {/* Kleine Futter-/Pickkörner bei Hühnern */}
      {isChicken && (
        <group position={[0.16, 0.045, -0.08]}>
          {[
            [-0.03, -0.02],
            [0.02, 0.03],
            [0.05, -0.01],
          ].map(([sx, sz], idx) => (
            <mesh key={`seed-${idx}`} position={[sx, 0, sz]}>
              <sphereGeometry args={[0.009, 4, 4]} />
              <meshStandardMaterial color="#facc15" roughness={0.6} />
            </mesh>
          ))}
        </group>
      )}

      {/* Vorschau-Tier für Shop-Modal und Bau-Cursor */}
      {isPreview && (
        <group position={[0, 0.02, 0]}>
          {isChicken && <AnimatedChicken position={[0, 0.02, 0]} phase={0} />}
          {isSheep && <AnimatedSheep position={[0, 0.02, 0]} phase={0} />}
          {isCow && <AnimatedCow position={[0, 0.02, 0]} phase={0} />}
        </group>
      )}
    </group>
  );
}
