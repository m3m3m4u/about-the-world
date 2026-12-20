'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createFlowerPatchGeometry } from './gardenNatureGeometry';

/** A complete little flower garden in a single draw call. */
export default function FlowerPatch3D({ wild = false, foliage = '#4c8341' }: { wild?: boolean; foliage?: string }) {
  const geometry = useMemo(() => createFlowerPatchGeometry(wild, foliage), [wild, foliage]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} castShadow receiveShadow>
    <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.78} />
  </mesh>;
}
