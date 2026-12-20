'use client';

import React, { useRef } from 'react';
import { GardenFountainCraft, PavilionCraft, PavilionDomeRing } from './FarmGardenCraft3D';
import { ManorCraft, WindPumpCraft, WindPumpRotor } from './FarmEstateCraft3D';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FarmItemType } from '../core/types';
import { FarmCastleCraft, GrandOrangerieCraft, RidingHallCraft } from './GrandPrestigeCraft3D';

interface PrestigeBuildings3DProps {
  type: FarmItemType;
  isPreview?: boolean;
}

/**
 * 3D-Modelle für prachtvolle Prestige- & Meilenstein-Gebäude:
 * - Windkraft-Pumpe (building-windmill-pump, 1x1)
 * - Orangerie-Pavillon (building-pavilion, 2x2)
 * - Barock-Springbrunnen (building-fountain, 2x2)
 * - Herrensitz-Gutshaus (building-manor, 2x2)
 */
export default function PrestigeBuildings3D({ type, isPreview = false }: PrestigeBuildings3DProps) {
  const wheelRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (isPreview) return;
    const t = clock.getElapsedTime();
    if (wheelRef.current) {
      wheelRef.current.rotation.z = t * 1.8;
    }
  });

  switch (type) {
    case 'building-grand-orangerie': return <GrandOrangerieCraft />;
    case 'building-riding-hall': return <RidingHallCraft />;
    case 'building-farm-castle': return <FarmCastleCraft />;
    // ==========================================
    // 1. WINDKRAFT-PUMPE (1x1)
    // ==========================================
    case 'building-windmill-pump':
      return <group>
        <WindPumpCraft />
        <group ref={wheelRef} position={[0, 1.9, 0.19]}><WindPumpRotor /></group>
      </group>;

    // ==========================================
    // 2. ORANGERIE-PAVILLON (2x2)
    // ==========================================
    case 'building-pavilion':
      return (
        <group>
          {/* Sechseckiges Marmor-Fundament */}
          <mesh receiveShadow position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.96, 1.04, 0.1, 6]} />
            <meshStandardMaterial color="#cac2ad" roughness={0.83} />
          </mesh>
          <mesh receiveShadow position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.88, 0.94, 0.06, 6]} />
            <meshStandardMaterial color="#e0d4b8" roughness={0.76} />
          </mesh>

          {/* 6 geschmiedete Säulen */}
          {Array.from({ length: 6 }).map((_, idx) => {
            const angle = (idx * Math.PI * 2) / 6;
            const px = Math.cos(angle) * 0.72;
            const pz = Math.sin(angle) * 0.72;
            return (
              <mesh key={`pillar-${idx}`} castShadow position={[px, 0.8, pz]}>
                <cylinderGeometry args={[0.035, 0.045, 1.3, 8]} />
                <meshStandardMaterial color="#3c5650" metalness={0.65} roughness={0.38} />
              </mesh>
            );
          })}

          {/* Transparente Glas- & Schmiedeeisen-Kuppel */}
          <PavilionDomeRing />
          <mesh position={[0, 1.49, 0]}>
            <sphereGeometry args={[0.78, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#c2e0d1" metalness={0.12} roughness={0.21} transparent opacity={0.27} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          {Array.from({ length: 6 }, (_, i) => <mesh key={`dome-rib-${i}`} position={[0, 1.49, 0]} rotation={[0, i * Math.PI / 6, 0]}>
            <torusGeometry args={[0.785, 0.012, 5, 24, Math.PI]} />
            <meshStandardMaterial color="#42605b" metalness={0.6} roughness={0.35} />
          </mesh>)}
          <mesh position={[0, 1.88, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.68, 0.012, 5, 32]} />
            <meshStandardMaterial color="#42605b" metalness={0.6} roughness={0.35} />
          </mesh>

          {/* Zierkrone / Turmspitze */}
          <mesh position={[0, 2.34, 0]}>
            <cylinderGeometry args={[0.015, 0.03, 0.22, 6]} />
            <meshStandardMaterial color="#b99657" metalness={0.62} roughness={0.36} />
          </mesh>

          <PavilionCraft />
        </group>
      );

    // ==========================================
    // 3. BAROCK-SPRINGBRUNNEN (2x2)
    // ==========================================
    case 'building-fountain':
      return <GardenFountainCraft />;

    // ==========================================
    // 4. HERRSCHAFTLICHES GUTER-HERRENSITZ / MANOR (2x2)
    // ==========================================
    case 'building-manor':
      return <ManorCraft />;

    default:
      return null;
  }
}
