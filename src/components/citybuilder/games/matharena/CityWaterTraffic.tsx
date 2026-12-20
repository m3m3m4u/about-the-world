"use client";

import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { CatmullRomCurve3, MathUtils, Mesh, Vector3, type Group } from "three";
import { useCityDetail } from "@/components/arena/CityGraphics";
import type { WalkerVehicleRegistry } from "@/components/arena/cityWalker/types";
import CityDetailAsset from "@/components/arena/CityDetailAsset";
import type { TransitService } from "./cityTransit";
import type { VesselWake, WaterWakes } from "./cityWaterEffects";

const turningTime = 0.7;
const noRaycast = () => null;
const vessels = {
  cargoShip: { asset: "/citybuilder/models/cargo-ship.glb", speed: 0.62, dockTime: 2, stern: 0.24, wakeLength: 1.24 },
  carFerry: { asset: "/citybuilder/models/car-ferry.glb", speed: 0.48, dockTime: 2.5, stern: 0.30, wakeLength: 0.93 },
};

function VesselScene({ scene }: { scene: Group }) {
  const instance = useMemo(() => {
    const copy = scene.clone();
    copy.traverse(object => {
      object.raycast = noRaycast;
      if (object instanceof Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);
  return <primitive object={instance} />;
}

function Vessel({ vesselId, path, index, model, animate, gridSize, vehicleRegistry, wakes }: {
  vesselId: string; path: CatmullRomCurve3; index: number; model: keyof typeof vessels; animate: RefObject<boolean>;
  gridSize: number; vehicleRegistry?: WalkerVehicleRegistry; wakes?: WaterWakes;
}) {
  const { asset, speed, dockTime, stern, wakeLength } = vessels[model];
  const { scene } = useGLTF(asset);
  const group = useRef<Group>(null);
  const detailed = useCityDetail("vehicle", 0.67, group, { centerY: 0.12, cost: model === "carFerry" ? 2 : 1 });
  const elapsed = useRef(0);
  const direction = useMemo(() => new Vector3(), []);
  const initialPosition = useMemo(() => path.getPointAt(0.25), [path]);
  const cruiseTime = path.getLength() / speed;
  const legTime = cruiseTime + dockTime;
  const colliderKey = `vessel-${vesselId}`;
  const halfLength = model === "carFerry" ? 0.52 : 0.62;
  const wake = useRef<VesselWake>({ x: 0, z: 0, dx: 0, dz: 0, strength: 0, length: wakeLength });

  useEffect(() => {
    const vehicles = vehicleRegistry?.current;
    return () => {
      vehicles?.delete(colliderKey);
      wakes?.delete(vesselId);
    };
  }, [colliderKey, vehicleRegistry, wakes, vesselId]);

  useFrame((_, delta) => {
    if (!group.current) return;
    if (animate.current) elapsed.current += Math.min(delta, 0.10);
    const phase = (elapsed.current + cruiseTime * (0.25 + (index % 4) * 0.16)) % (legTime * 2);
    const returning = phase >= legTime;
    const legProgress = phase % legTime;
    const progress = Math.min(1, legProgress / cruiseTime);
    const distance = returning ? 1 - progress : progress;
    path.getPointAt(distance, group.current.position);
    path.getTangentAt(distance, direction);
    const heading = Math.atan2(direction.x, direction.z);
    // Both ends of the ferry have ramps; it shuttles without turning at the quay.
    const turn = model === "carFerry" ? 0
      : Math.PI * (Number(returning) + MathUtils.smoothstep(legProgress, legTime - turningTime, legTime));
    const yaw = heading + turn;
    group.current.rotation.y = yaw;

    const moving = animate.current && legProgress < cruiseTime;
    const moveSign = returning ? -1 : 1;
    if (wakes) {
      if (moving) {
        // On the return leg the double-ended ferry keeps its yaw, but the stern changes sides.
        const trail = wake.current;
        trail.dx = direction.x * moveSign;
        trail.dz = direction.z * moveSign;
        trail.x = group.current.position.x - gridSize / 2 - trail.dx * stern;
        trail.z = group.current.position.z - gridSize / 2 - trail.dz * stern;
        trail.strength = MathUtils.smoothstep(Math.min(legProgress, cruiseTime - legProgress), 0, 0.65);
        wakes.set(vesselId, trail);
      } else {
        wakes.delete(vesselId);
      }
    }
    if (vehicleRegistry) {
      vehicleRegistry.current.set(colliderKey, {
        x: group.current.position.x - gridSize / 2,
        y: group.current.position.y,
        z: group.current.position.z - gridSize / 2,
        yaw,
        halfWidth: model === "carFerry" ? 0.24 : 0.22,
        halfLength,
        height: 0.35,
        vx: moving ? direction.x * speed * moveSign : 0,
        vz: moving ? direction.z * speed * moveSign : 0,
        kind: 'vessel',
      });
    }
  });

  return (
    <group ref={group} position={initialPosition}>
      <CityDetailAsset active={detailed} scene={scene} detailPath={asset.replace(/\.glb$/, "-detail.glb.gz")}
        render={source => <VesselScene scene={source} />} />
    </group>
  );
}

export default function CityWaterTraffic({ ships, ferries, gridSize, paused = false, vehicleRegistry, wakes }: {
  ships: TransitService["ships"]; ferries: TransitService["ferries"]; gridSize: number;
  paused?: boolean; vehicleRegistry?: WalkerVehicleRegistry; wakes?: WaterWakes;
}) {
  const animate = useRef(false);
  const invalidate = useThree(state => state.invalidate);
  const paths = useMemo(() => [...ships, ...ferries].map(({ route, model }) => ({
    id: model + "-" + route.id,
    model,
    path: new CatmullRomCurve3(route.points.map(({ x, z }) => new Vector3(x, 0.002, z))),
  })), [ships, ferries]);
  const active = !paused && paths.length > 0;
  useEffect(() => {
    if (!active) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval> | undefined;
    function sync() {
      clearInterval(timer);
      animate.current = !document.hidden && !reducedMotion.matches;
      if (animate.current) timer = setInterval(invalidate, 1000 / 24);
      else wakes?.clear();
      invalidate();
    }
    sync();
    reducedMotion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      animate.current = false;
      wakes?.clear();
      clearInterval(timer);
      reducedMotion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [active, invalidate, wakes]);

  return (
    <group position={[-gridSize / 2, 0, -gridSize / 2]}>
      <Suspense fallback={null}>
        {paths.map(({ id, model, path }, index) => <Vessel key={id} vesselId={id} model={model} path={path} index={index}
          animate={animate} gridSize={gridSize} vehicleRegistry={vehicleRegistry} wakes={wakes} />)}
      </Suspense>
    </group>
  );
}
