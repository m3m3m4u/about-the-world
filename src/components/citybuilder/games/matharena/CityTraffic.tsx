"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, MeshBasicMaterial, Vector3, type Group } from "three";
import { RollingCityVehicleMesh } from "@/components/arena/CityVehicleMesh";
import { cityVehicleScale } from "@/components/arena/cityVehicleGeometry.mjs";
import type { VehicleLightState } from "@/components/arena/cityVehicleLightState";
import type { WalkerVehicleRegistry } from "@/components/arena/cityWalker/types";
import type { CityTrafficLayout } from "./cityTrafficLayout";
import type { CrossingSignals } from "./CityCrossingRoad";
import { transitVehicles, type BusModel, type TransitService } from "./cityTransit";
import { busIndicatorAtDistance, positionRoadVehicle, type RoadIndicator, type RoadJourney } from "./cityRoadPaths";
import { getBusSignGeometry } from "./cityBusSignGeometry";

const carStyles = [
  { variant: "compact", paint: "#cf745c", size: cityVehicleScale.compact },
  { variant: "utility", paint: "#5c8c8a", size: cityVehicleScale.utility },
  { variant: "taxi", paint: "#e5b64f", size: cityVehicleScale.taxi },
  { variant: "wagon", paint: "#6d859e", size: cityVehicleScale.wagon },
  { variant: "compact", paint: "#a16c86", size: cityVehicleScale.compact },
] as const;
const shirtColors = ["#e8b052", "#ca7557", "#547f9d", "#9d6c9e"];
const lineSignMaterial = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const noRaycast = () => null;

function CityRoadVehicle({ id, path, returnPath, bus, lineNumber, index, animate, signals, vehicleRegistry, shadows }: {
  id: string;
  path: RoadJourney;
  returnPath?: RoadJourney;
  bus?: BusModel;
  lineNumber?: number;
  index: number;
  animate: RefObject<boolean>;
  signals: CrossingSignals;
  vehicleRegistry?: WalkerVehicleRegistry;
  shadows: boolean;
}) {
  const model = useRef<Group>(null);
  const phase = useRef(bus ? 0.65 : index % 2 ? 0.33 : 0.27);
  const returning = useRef(false);
  const wheelTravel = useRef(0);
  const wheelCurvature = useRef(0);
  const pendingAdvance = useRef(0);
  const lights = useRef<VehicleLightState>({ braking: false, reversing: false });
  const turn = useRef<{ indicator?: RoadIndicator; elapsed: number }>({ elapsed: 0 });
  const direction = useMemo(() => new Vector3(), []);
  const position = useMemo(() => new Vector3(), []);
  const frontTangent = useMemo(() => new Vector3(), []);
  const vehicle = bus && transitVehicles[bus];
  const style = vehicle ? { variant: vehicle.shape, paint: vehicle.paint, size: cityVehicleScale[vehicle.shape] } : carStyles[index % carStyles.length];
  const colliderKey = `road-${id}`;

  useEffect(() => {
    const vehicles = vehicleRegistry?.current;
    return () => {
      vehicles?.delete(colliderKey);
    };
  }, [colliderKey, vehicleRegistry]);

  useFrame((_, delta) => {
    if (!model.current) return;
    const journey = returning.current && returnPath ? returnPath : path;
    const { closed, length, gates } = journey;
    const distance = phase.current * length;
    wheelTravel.current += pendingAdvance.current;
    pendingAdvance.current = 0;
    lights.current.braking = false;
    let moved = false;
    // Every car on a lane uses the same cruise speed.  The old per-index
    // speed variation made a faster car visibly catch and pass another one
    // when two routes briefly shared a road tile.
    if (animate.current) {
      const desired = distance + Math.min(delta, 0.06) * 0.72;
      let next = desired;
      for (const { id: gateId, distance: crossing } of gates) {
        if (!signals.current.blocked.has(gateId)) continue;
        const stopAt = crossing - (bus ? 0.86 : 0.72);
        const limit = closed ? (stopAt + length) % length : Math.max(0, stopAt);
        const ahead = closed && limit < distance - 1e-8 ? limit + length : limit;
        if (ahead >= distance - 1e-8 && ahead < next) next = Math.max(distance, ahead);
      }
      pendingAdvance.current = next - distance;
      lights.current.braking = next < desired;
      moved = pendingAdvance.current > 1e-6;
      if (next >= length && returnPath) {
        returning.current = !returning.current;
        const nextLength = returning.current ? returnPath.length : path.length;
        phase.current = (next - length) / nextLength;
      } else {
        phase.current = (next % length) / length;
      }
    }
    if (bus) {
      const active = animate.current ? busIndicatorAtDistance(journey, distance) : undefined;
      const blink = turn.current;
      blink.elapsed = active && blink.indicator === active ? (blink.elapsed + Math.min(delta, 0.06)) % 0.64 : 0;
      blink.indicator = active;
      lights.current.indicator = blink.elapsed < 0.33 ? active : undefined;
    }
    // The longer bus turns on its wheelbase instead of pivoting about a
    // single point at the center of the model.
    wheelCurvature.current = positionRoadVehicle(journey, distance, bus ? 0.46 : 0.25, position, direction, frontTangent);
    model.current.position.copy(position);
    const yaw = Math.atan2(direction.x, direction.z);
    model.current.rotation.set(-Math.asin(MathUtils.clamp(direction.y, -1, 1)), yaw, 0, "YXZ");
    // Cars enter and leave open routes, but stay visible on a continuous loop.
    const visibleScale = closed ? 1 : MathUtils.smoothstep(Math.min(distance, length - distance), 0, 0.24);
    model.current.scale.setScalar(visibleScale);

    if (vehicleRegistry) {
      if (visibleScale > 0.35) {
        const speed = moved ? 0.72 : 0;
        vehicleRegistry.current.set(colliderKey, {
          x: position.x,
          y: position.y,
          z: position.z,
          yaw,
          halfWidth: bus ? 0.14 : 0.11,
          halfLength: (style.size ?? 0.42) * 0.5,
          height: bus ? 0.30 : 0.22,
          vx: direction.x * speed,
          vz: direction.z * speed,
          kind: bus ? 'bus' : 'car',
        });
      } else {
        vehicleRegistry.current.delete(colliderKey);
      }
    }
  }, -0.5);

  return (
    <group ref={model} scale={0}>
      <RollingCityVehicleMesh {...style} travel={wheelTravel} curvature={wheelCurvature} shadows={shadows} lighting={lights} />
      {bus && lineNumber !== undefined && <mesh name={`CityBusLine-${lineNumber}`} scale={style.size}
        geometry={getBusSignGeometry(bus, lineNumber)} material={lineSignMaterial} raycast={noRaycast} dispose={null} />}
    </group>
  );
}

function CityWalker({ x, z, rotation, index, animate }: { x: number; z: number; rotation: number; index: number; animate: RefObject<boolean> }) {
  const walker = useRef<Group>(null);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const phase = useRef(2.4 + (index * 1.31) % 4);
  useFrame((_, delta) => {
    if (!walker.current || !left.current || !right.current) return;
    if (animate.current) phase.current = (phase.current + Math.min(delta, 0.06)) % 10;
    const reverse = phase.current >= 5;
    const travel = MathUtils.clamp((phase.current % 5 - 1.6) / 3.2, 0, 1);
    walker.current.position.z = (reverse ? 1 - travel : travel) * 0.86 - 0.43;
    walker.current.rotation.y = reverse ? Math.PI : 0;
    const swing = animate.current && travel > 0 && travel < 1 ? Math.sin(phase.current * 16) * 0.58 : 0;
    left.current.rotation.x = swing;
    right.current.rotation.x = -swing;
  });

  return (
    <group position={[x, 0.024, z]} rotation={[0, MathUtils.degToRad(rotation), 0]}>
      <group ref={walker} position={[0.035, 0, 0]} scale={1.16}>
        <mesh position={[0, 0.113, 0]}>
          <boxGeometry args={[0.055, 0.068, 0.039]} />
          <meshStandardMaterial color={shirtColors[index % shirtColors.length]} />
        </mesh>
        <mesh position={[0, 0.171, 0]}>
          <sphereGeometry args={[0.025, 8, 6]} />
          <meshStandardMaterial color={index % 2 ? "#946448" : "#dfb38c"} />
        </mesh>
        {[0, 1].map(index => (
          <group key={index} ref={index === 0 ? left : right} position={[index === 0 ? -0.017 : 0.017, 0.081, 0]}>
            <mesh position={[0, -0.036, 0]}>
              <boxGeometry args={[0.022, 0.073, 0.026]} />
              <meshStandardMaterial color="#334654" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function StreetPlanters({ crossings }: { crossings: { x: number; z: number; rotation: number }[] }) {
  return <>
    {crossings.map(({ x, z, rotation }, index) => {
      const angle = MathUtils.degToRad(rotation);
      return <group key={`planter-${x}:${z}`} position={[x, 0, z]} rotation={[0, angle, 0]}>
        {[-1, 1].map(side => <group key={side} position={[side * 0.41, 0.02, 0]} scale={0.8}>
          <mesh position={[0, 0.07, 0]} castShadow>
            <boxGeometry args={[0.16, 0.12, 0.16]} />
            <meshStandardMaterial color={index % 2 ? "#d87567" : "#e2af55"} roughness={0.76} />
          </mesh>
          <mesh position={[0, 0.16, 0]} castShadow>
            <icosahedronGeometry args={[0.11, 1]} />
            <meshStandardMaterial color={index % 2 ? "#6d9c63" : "#77a985"} roughness={0.86} />
          </mesh>
          <mesh position={[side * 0.035, 0.23, side * 0.025]}>
            <sphereGeometry args={[0.032, 8, 6]} />
            <meshStandardMaterial color={index % 2 ? "#ffd36e" : "#f38d86"} emissive={index % 2 ? "#6d4a19" : "#652726"} emissiveIntensity={0.15} />
          </mesh>
        </group>)}
      </group>;
    })}
  </>;
}

export default function CityTraffic({ layout, busRoutes, signals, paused = false, ambient = true, vehicleRegistry, shadows = false }: {
  layout: CityTrafficLayout;
  busRoutes: TransitService['buses'];
  signals: CrossingSignals;
  paused?: boolean;
  ambient?: boolean;
  vehicleRegistry?: WalkerVehicleRegistry;
  shadows?: boolean;
}) {
  const invalidate = useThree(state => state.invalidate);
  const animate = useRef(false);
  const { routes, crossings } = layout;
  const cars = useMemo(() => ambient ? routes.flatMap(({ id, tiles, journey, returnJourney }) => {
    const cars = [{ id, path: journey }];
    if (tiles >= 5 && returnJourney) {
      cars.push({ id: id + "-return", path: returnJourney });
    }
    return cars;
  }) : [], [ambient, routes]);
  const active = !paused && (cars.length > 0 || busRoutes.length > 0 || (ambient && crossings.length > 0));
  useEffect(() => {
    if (!active) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval> | undefined;
    function sync() {
      clearInterval(timer);
      animate.current = !document.hidden && !reducedMotion.matches;
      if (animate.current) timer = setInterval(invalidate, 1000 / 30);
      invalidate();
    }
    sync();
    reducedMotion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      animate.current = false;
      clearInterval(timer);
      reducedMotion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [active, invalidate]);

  return (
    <>
      {cars.map(({ id, path }, index) => <CityRoadVehicle key={id} id={id} path={path} index={index} animate={animate}
        signals={signals} vehicleRegistry={vehicleRegistry} shadows={shadows} />)}
      {busRoutes.map(({ route: { id, journey, returnJourney, lineNumber }, model }, index) => <CityRoadVehicle key={`bus-${id}`} id={`bus-${id}`}
        path={journey} returnPath={journey.closed ? undefined : returnJourney ?? undefined} bus={model} lineNumber={lineNumber} index={index}
        animate={animate} signals={signals} vehicleRegistry={vehicleRegistry} shadows={shadows} />)}
      {ambient && crossings.map(({ x, z, rotation }, index) => <CityWalker key={`${x}:${z}`} x={x} z={z} rotation={rotation} index={index} animate={animate} />)}
      {ambient && <StreetPlanters crossings={crossings} />}
    </>
  );
}
