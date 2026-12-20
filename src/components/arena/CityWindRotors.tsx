"use client";

import { useCallback, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3, type Mesh, type Object3D } from "three";
import { windHubHeight, windParkTurbines, windStationTurbines } from "./cityWindLayout.mjs";
import { useCitySceneryMotion } from "./useCitySceneryMotion";

export default function CityWindRotors({ model, park }: { model: Object3D; park: boolean }) {
  const active = useRef(false);
  const time = useRef(0);
  const scratch = useMemo(() => new Vector3(), []);
  const rotors = useMemo(() => (park ? windParkTurbines : windStationTurbines).flatMap(({ name, x, scale }, index) => {
    const still = model.getObjectByName(name) as Mesh | undefined;
    if (!still?.isMesh) return [];
    const moving = still.clone();
    moving.name = `${name}Motion`;
    moving.userData.cityVisualOnly = true;
    moving.visible = false;
    return [{ still, moving, pivot: new Vector3(x, windHubHeight * scale, 0), speed: park ? 1.06 - index * 0.18 : 1.19 }];
  }), [model, park]);

  const setActive = useCallback((animate: boolean) => {
    active.current = animate;
    for (const { still, moving } of rotors) {
      Object.assign(still, { visible: !animate });
      Object.assign(moving, { visible: animate });
    }
  }, [rotors]);
  useCitySceneryMotion(setActive);

  useFrame((_, delta) => {
    if (!active.current) return;
    time.current += Math.min(delta, 0.06);
    const t = time.current;
    for (const { still, moving, pivot, speed } of rotors) {
      moving.rotation.set(moving.rotation.x, moving.rotation.y, -(t * speed + Math.sin(t * 0.62) * 0.18) % (2 * Math.PI));
      scratch.copy(pivot).applyEuler(moving.rotation);
      moving.position.copy(still.position).add(pivot).sub(scratch);
    }
  });

  return <>{rotors.map(({ moving }) => <primitive key={moving.name} object={moving} />)}</>;
}
