'use client';

import { useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getFarmLandscapeBounds } from '../core/farmLandscapeView';

const origin = new THREE.Vector3();
export function useFarmLandscapeBounds() {
  const { camera, controls, size } = useThree();
  const [bounds, setBounds] = useState(() => getFarmLandscapeBounds(0, 0, 32, size.width / Math.max(1, size.height)));
  const lastCheck = useRef(0);
  useFrame(({ clock }) => {
    if (clock.elapsedTime - lastCheck.current < 0.35) return;
    lastCheck.current = clock.elapsedTime;
    const target = (controls as { target?: THREE.Vector3 } | null)?.target || origin;
    const next = getFarmLandscapeBounds(target.x, target.z, camera.position.distanceTo(target), size.width / Math.max(1, size.height));
    if (next.minX !== bounds.minX || next.minZ !== bounds.minZ || next.maxX !== bounds.maxX || next.maxZ !== bounds.maxZ) setBounds(next);
  });
  return bounds;
}
