"use client";

import { useCallback, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3, type Object3D } from "three";
import { airportRadar } from "./cityAirportLayout.mjs";
import { useCitySceneryMotion } from "./useCitySceneryMotion";

export default function CityAirportRadar({ antenna }: { antenna: Object3D }) {
  const active = useRef(false);
  const rest = useMemo(() => antenna.position.clone(), [antenna]);
  const pivot = useMemo(() => new Vector3(airportRadar.x, 0, airportRadar.z), []);
  const offset = useMemo(() => new Vector3(), []);
  const setActive = useCallback((animate: boolean) => {
    active.current = animate;
    if (!animate) {
      antenna.rotation.set(antenna.rotation.x, 0, antenna.rotation.z);
      antenna.position.copy(rest);
    }
  }, [antenna, rest]);
  useCitySceneryMotion(setActive);

  useFrame((_, delta) => {
    if (!active.current) return;
    antenna.rotation.set(antenna.rotation.x, (antenna.rotation.y + Math.min(delta, 0.06) * 0.86) % (2 * Math.PI), antenna.rotation.z);
    // The exported mesh has lot-relative coordinates. Keep the antenna centered on its mast.
    offset.copy(pivot).applyEuler(antenna.rotation);
    antenna.position.copy(rest).add(pivot).sub(offset);
  });

  return null;
}
