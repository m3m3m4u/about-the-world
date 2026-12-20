'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createGardenTreeGeometry, GardenTreeSpecies } from './gardenNatureGeometry';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';

export default function GardenTreeCraft({ species, primary, secondary }: { species: GardenTreeSpecies; primary: string; secondary: string }) {
  // The fir stays evergreen, including when the shared palette turns autumn brown.
  const dark = species === 'fir' ? '#375e4d' : primary;
  const light = species === 'fir' ? '#5b7b5b' : secondary;
  const geometry = useMemo(() => createGardenTreeGeometry(species, dark, light), [species, dark, light]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <group name={`garden-tree-${species}`}>
    <mesh receiveShadow position={[0, 0.04, 0]}>
      <cylinderGeometry args={[0.28, 0.32, 0.065, 18]} />
      <FarmSurfaceMaterial surface="soil" color="#755b40" roughness={0.98} />
    </mesh>
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.87} />
    </mesh>
  </group>;
}
