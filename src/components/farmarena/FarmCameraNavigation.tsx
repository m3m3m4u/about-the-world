'use client';

import { useEffect } from 'react';
import type { RefObject } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { MOUSE, TOUCH } from 'three';
import { FARM_CAMERA_MIN_DISTANCE, getFarmCameraMaxDistance } from './core/farmCamera';

export default function FarmCameraNavigation({ controlsRef, gridSize }: {
  controlsRef: RefObject<OrbitControlsImpl | null>;
  gridSize: number;
}) {
  const { gl } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    let restoreSpeed: ReturnType<typeof setTimeout> | undefined;
    // This OrbitControls version uses only the wheel direction. Scale its step
    // to the actual distance so a tiny touchpad gesture does not jump a full notch.
    const scaleWheel = (event: WheelEvent) => {
      const controls = controlsRef.current;
      if (!controls) return;
      const pixels = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1);
      controls.zoomSpeed = Math.min(3, pixels / 100) * 0.9;
      clearTimeout(restoreSpeed);
      restoreSpeed = setTimeout(() => { controls.zoomSpeed = 0.9; }, 0);
    };
    canvas.addEventListener('wheel', scaleWheel, { capture: true, passive: true });
    return () => {
      canvas.removeEventListener('wheel', scaleWheel, true);
      clearTimeout(restoreSpeed);
    };
  }, [gl, controlsRef]);

  return <OrbitControls ref={controlsRef} makeDefault
    enableDamping dampingFactor={0.16}
    screenSpacePanning={false} zoomToCursor zoomSpeed={0.9} rotateSpeed={0.65}
    mouseButtons={{ LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE }}
    touches={{ ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_PAN }}
    minDistance={FARM_CAMERA_MIN_DISTANCE} maxDistance={getFarmCameraMaxDistance(gridSize)}
    maxPolarAngle={Math.PI / 2 - 0.08} />;
}
