'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CropGrowthState, FarmItemType } from '../core/types';
import DetailedTree3D from './DetailedTree3D';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';
import { createFieldPlants } from './plantGeometry';

interface CropModels3DProps {
  type: FarmItemType;
  cropState: CropGrowthState;
  isPreview?: boolean;
  isMature?: boolean;
}

function FieldPlants({ type, cropState, isPreview }: CropModels3DProps) {
  const plants = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => createFieldPlants(type, cropState), [type, cropState]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }) => {
    if (!plants.current || isPreview) return;
    const t = clock.getElapsedTime();
    const strength = cropState === 'ripe' ? 0.022 : cropState === 'growing' ? 0.012 : 0;
    plants.current.rotation.z = Math.sin(t * 1.5) * strength;
    plants.current.rotation.x = Math.cos(t * 1.1) * strength * 0.5;
  });
  return <mesh ref={plants} geometry={geometry} castShadow receiveShadow>
    <meshStandardMaterial vertexColors roughness={0.76} side={THREE.DoubleSide} />
  </mesh>;
}

export default function CropModels3D({ type, cropState, isPreview = false, isMature = false }: CropModels3DProps) {
  const beacon = useRef<THREE.Mesh>(null);
  const tree = type.endsWith('-tree');
  useFrame(({ clock }) => {
    if (!beacon.current || isPreview) return;
    const t = clock.getElapsedTime();
    beacon.current.position.y = (tree ? 2.05 : 0.88) + Math.sin(t * 2.6) * 0.045;
    beacon.current.rotation.y = t * 1.2;
  });
  return (
    <group>
      {tree ? <DetailedTree3D type={type} cropState={cropState} isMature={isMature} /> : <>
        <mesh receiveShadow position={[0, 0.03, 0]}>
          <boxGeometry args={[0.94, 0.06, 0.94]} />
          <FarmSurfaceMaterial surface="soil" color={cropState === 'withered' ? '#76624d' : '#67472f'} roughness={0.98} />
        </mesh>
        {[-0.27, 0, 0.27].map(z => <mesh key={z} receiveShadow position={[0, 0.059, z]} scale={[0.87, 0.035, 0.15]}>
          <sphereGeometry args={[0.5, 12, 6]} />
          <FarmSurfaceMaterial surface="soil" color="#795638" roughness={0.98} />
        </mesh>)}
        <FieldPlants type={type} cropState={cropState} isPreview={isPreview} />
      </>}
      {cropState === 'ripe' && !isPreview && <mesh ref={beacon} position={[0, tree ? 2.05 : 0.88, 0]}>
        <octahedronGeometry args={[tree ? 0.07 : 0.055, 0]} />
        <meshStandardMaterial color="#f3d46c" emissive="#d8a525" emissiveIntensity={0.35} metalness={0.2} roughness={0.3} />
      </mesh>}
    </group>
  );
}
