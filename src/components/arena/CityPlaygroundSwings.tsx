"use client";

import { useCallback, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3, type Mesh, type Object3D } from "three";
import { playgroundSwingSeats } from "./cityPlaygroundLayout.mjs";
import { useCitySceneryMotion } from "./useCitySceneryMotion";

export default function CityPlaygroundSwings({ model }: { model: Object3D }) {
  const active = useRef(false);
  const clock = useRef(0);
  const scratch = useMemo(() => new Vector3(), []);
  const swings = useMemo(() => playgroundSwingSeats.flatMap(({ name }, index) => {
    const still = model.getObjectByName(name) as Mesh | undefined;
    if (!still?.isMesh) return [];
    if (!still.geometry.boundingBox) still.geometry.computeBoundingBox();
    const bounds = still.geometry.boundingBox;
    if (!bounds) return [];
    // Keep the neutral geometry for collision sampling. Only its render copy swings.
    const moving = still.clone();
    moving.name = `${name}Motion`;
    moving.userData.cityVisualOnly = true;
    moving.visible = false;
    const pivot = bounds.getCenter(new Vector3());
    pivot.y = bounds.max.y;
    return [{ still, moving, pivot, phase: index * 1.65, rate: 3.25 + index * 0.18 }];
  }), [model]);

  const setActive = useCallback((animate: boolean) => {
    active.current = animate;
    for (const { still, moving } of swings) {
      Object.assign(still, { visible: !animate });
      Object.assign(moving, { visible: animate });
    }
  }, [swings]);
  useCitySceneryMotion(setActive);

  useFrame((_, delta) => {
    if (!active.current) return;
    clock.current += Math.min(delta, 0.06);
    for (const { still, moving, pivot, phase, rate } of swings) {
      moving.rotation.set(Math.sin(clock.current * rate + phase) * 0.30, moving.rotation.y, moving.rotation.z);
      // p + R(v - p): rotate around the top of the chains, not the model origin.
      scratch.copy(pivot).applyEuler(moving.rotation);
      moving.position.copy(still.position).add(pivot).sub(scratch);
    }
  });

  return <>{swings.map(({ moving }) => <primitive key={moving.name} object={moving} />)}</>;
}
