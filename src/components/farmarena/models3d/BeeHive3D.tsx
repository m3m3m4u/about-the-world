'use client';

import React from 'react';
import { HiveBees, HiveJoinery } from './BeeCraftDetails3D';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';
import FlowerPatch3D from './FlowerPatch3D';

interface BeeHive3DProps {
  isPreview?: boolean;
}

/**
 * Bienenstock-Standplatz (1x1) mit Magazin-Beuten, Wildblumenbeet und umkreisendem Bienenschwarm.
 */
export default function BeeHive3D({ isPreview = false }: BeeHive3DProps) {
  return (
    <group>
      <mesh receiveShadow position={[0, 0.02, 0]}>
        <boxGeometry args={[0.94, 0.04, 0.94]} />
        <meshStandardMaterial color="#557540" roughness={0.95} />
      </mesh>

      {/* Zwei Magazin-Bienenstöcke auf Holzbeinen */}
      {[-0.22, 0.22].map((hx, idx) => (
        <group key={idx} position={[hx, 0.04, -0.1]}>
          <HiveJoinery smoker={idx === 1} />
          {[
            [-0.1, -0.1],
            [0.1, -0.1],
            [-0.1, 0.1],
            [0.1, 0.1],
          ].map(([bx, bz], bIdx) => (
            <mesh key={bIdx} castShadow position={[bx, 0.04, bz]}>
              <boxGeometry args={[0.03, 0.08, 0.03]} />
              <FarmSurfaceMaterial surface="wood" color="#5a381e" roughness={0.9} />
            </mesh>
          ))}
          {[0.12, 0.22, 0.32].map((zy, zIdx) => (
            <mesh key={zIdx} castShadow position={[0, zy, 0]}>
              <boxGeometry args={[0.26, 0.09, 0.26]} />
              <FarmSurfaceMaterial surface="wood"
                color={zIdx % 2 === 0 ? '#c6b17c' : '#bba267'}
                roughness={0.8}
              />
            </mesh>
          ))}
          <mesh castShadow position={[0, 0.4, 0]}>
            <boxGeometry args={[0.3, 0.06, 0.3]} />
            <FarmSurfaceMaterial surface="metal" color="#7a828a" metalness={0.4} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.09, 0.14]} rotation={[0.2, 0, 0]}>
            <boxGeometry args={[0.2, 0.02, 0.06]} />
            <FarmSurfaceMaterial surface="wood" color="#7a4c28" roughness={0.85} />
          </mesh>
        </group>
      ))}

      <FlowerPatch3D wild />

      <HiveBees isPreview={isPreview} />
    </group>
  );
}
