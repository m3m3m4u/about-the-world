"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { MeshStandardMaterial, type Mesh } from "three";
import type { createCityVehicleParts } from "./cityVehicleGeometry.mjs";
import type { VehicleLightState } from "./cityVehicleLightState";

type Lamps = ReturnType<typeof createCityVehicleParts>["lamps"];
export type VehicleLighting = VehicleLightState | RefObject<VehicleLightState | null>;

function lens(emissive: string, emissiveIntensity: number) {
  return new MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive, emissiveIntensity });
}

// Surface emission keeps the lenses readable without another scene light per car.
const running = {
  head: lens("#fff0cc", 0.30),
  tail: lens("#ff3121", 0.10),
  reverse: lens("#e9f4f4", 0),
  "turn-left": lens("#ffab40", 0),
  "turn-right": lens("#ffab40", 0),
};
const stop = lens("#ff321b", 1.30);
const reverse = lens("#f3ffff", 1.10);
const indicator = new MeshStandardMaterial({ color: "#342515", emissive: "#ff7917", emissiveIntensity: 1.55,
  roughness: 0.35, toneMapped: false });
const noRaycast = () => null;

export default function CityVehicleLights({ lamps, lighting }: { lamps: Lamps; lighting?: VehicleLighting }) {
  const lenses = useRef<(Mesh | null)[]>([]);
  useFrame(() => {
    const state = lighting && "current" in lighting ? lighting.current : lighting;
    for (const [index, { kind }] of lamps.entries()) {
      const mesh = lenses.current[index];
      if (!mesh) continue;
      const material = kind === "tail" && state?.braking ? stop
        : kind === "reverse" && state?.reversing ? reverse : kind === state?.indicator ? indicator : running[kind];
      if (mesh.material !== material) mesh.material = material;
    }
  });

  return <>{lamps.map(({ kind, geometry }, index) => (
    <mesh key={kind} name={`CityVehicleLamp-${kind}`} geometry={geometry} material={running[kind]}
      dispose={null} raycast={noRaycast} ref={mesh => { lenses.current[index] = mesh; }} />
  ))}</>;
}
