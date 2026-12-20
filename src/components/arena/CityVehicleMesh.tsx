"use client";

import { useRef, type RefObject } from "react";
import { DoubleSide, MathUtils, MeshStandardMaterial, type BufferGeometry, type Group, type Mesh } from "three";
import { useFrame } from "@react-three/fiber";
import { createCityVehicleGeometry, createCityVehicleParts } from "./cityVehicleGeometry.mjs";
import { useCityDetail } from "./CityGraphics";
import CityVehicleLights, { type VehicleLighting } from "./CityVehicleLights";

type Variant = Parameters<typeof createCityVehicleGeometry>[0];

const models = new Map<string, BufferGeometry>();
const rollingModels = new Map<string, ReturnType<typeof createCityVehicleParts>>();
const rollingMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.57 });
const glazingMaterial = new MeshStandardMaterial({ color: "#acd3dc", roughness: 0.28, transparent: true,
  opacity: 0.26, depthWrite: false, side: DoubleSide });
const noRaycast = () => null;

type VehicleMeshProps = { variant: Variant; paint: string; size: number; shadows?: boolean; preview?: boolean; invalid?: boolean };

export function RollingCityVehicleMesh({ variant, paint, size, shadows = false, travel, curvature = 0, lighting }: VehicleMeshProps & {
  travel: number | RefObject<number>;
  curvature?: number | RefObject<number>;
  lighting?: VehicleLighting;
}) {
  const anchor = useRef<Group>(null);
  const tires = useRef<Array<Mesh | null>>([]);
  const detail = useCityDetail("vehicle", size * 1.15, anchor);
  const key = `${variant}:${paint}:${detail}`;
  let model = rollingModels.get(key);
  if (!model) {
    model = createCityVehicleParts(variant, paint, detail);
    rollingModels.set(key, model);
  }
  const { body, wheels, lamps, glazing } = model;
  const frontAxle = Math.max(...wheels.map(wheel => wheel.z));
  const rearAxle = Math.min(...wheels.map(wheel => wheel.z));
  const wheelbase = (frontAxle - rearAxle) * size;
  const halfTrack = Math.max(...wheels.filter(wheel => wheel.z === frontAxle).map(wheel => Math.abs(wheel.x))) * size;
  const maxSlope = Math.tan(0.68);
  const curvatureLimit = maxSlope / (wheelbase + halfTrack * maxSlope);
  useFrame(() => {
    const distance = typeof travel === "number" ? travel : travel.current;
    const turn = MathUtils.clamp(typeof curvature === "number" ? curvature : curvature.current, -curvatureLimit, curvatureLimit);
    for (const [index, wheel] of wheels.entries()) {
      const tire = tires.current[index];
      if (!tire) continue;
      const roll = (distance / (wheel.radius * size)) % (2 * Math.PI);
      // The inside tire follows a tighter arc. Other axles only roll.
      const steer = wheel.z === frontAxle ? Math.atan2(wheelbase * turn, 1 - wheel.x * size * turn) : 0;
      tire.rotation.set(roll, steer, 0, "YXZ");
    }
  });
  return (
    <group ref={anchor} scale={size} dispose={null}>
      <mesh geometry={body} material={rollingMaterial} castShadow={shadows} receiveShadow={shadows} />
      {glazing && <mesh name="CityBusPassengerGlass" geometry={glazing} material={glazingMaterial} raycast={noRaycast} />}
      <CityVehicleLights lamps={lamps} lighting={lighting} />
      {wheels.map(({ x, z, radius, geometry }, index) => (
        <mesh key={`${x}:${z}`} name="CityTrafficTire" position={[x, radius, z]} geometry={geometry} material={rollingMaterial}
          ref={tire => { tires.current[index] = tire; }} castShadow={shadows} receiveShadow={shadows} />
      ))}
    </group>
  );
}

export default function CityVehicleMesh({
  variant, paint, size, shadows = false, preview = false, invalid = false,
}: VehicleMeshProps) {
  const mesh = useRef<Mesh>(null);
  const detail = useCityDetail("vehicle", size * 1.15, preview ? null : mesh);
  const key = variant + ":" + paint + ":" + detail;
  let geometry = models.get(key);
  if (!geometry) {
    geometry = createCityVehicleGeometry(variant, paint, detail);
    models.set(key, geometry);
  }
  return (
    <mesh ref={mesh} scale={size} castShadow={shadows} receiveShadow={shadows}>
      <primitive attach="geometry" object={geometry} />
      <meshStandardMaterial vertexColors roughness={0.57} color={invalid ? "#fa827a" : "#ffffff"}
        transparent={preview} opacity={preview ? 0.65 : 1} depthWrite={!preview} />
    </mesh>
  );
}
