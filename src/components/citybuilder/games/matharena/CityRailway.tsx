"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { DoubleSide, DynamicDrawUsage, Matrix4, MeshStandardMaterial, Sphere, Vector3, type BufferGeometry, type Group, type InstancedMesh, type Mesh } from "three";
import { type CityRailwayLayout, type RailTile } from "./cityRail";
import { createRailTileGeometry } from "./cityRailGeometry";
import { coloredGeometry } from "./cityColoredGeometry";
import { commuterDoorWidth, getCommuterDoorLeaf, getDetailedTrainCar, getTrainBogie, getTrainConsist, getTrainWheelset } from "./cityTrainGeometry";
import { collectOccupiedTrainBlocks, getTrainLinePlan, trainBlocksCrossing, trainDistanceAtTime, trainDoorOpenness, type TrainTimetable } from "./cityTrainMotion";
import { createTrainPoseSampler } from "./cityTrainPose";
import CityCrossingRoad, { type CrossingSignals } from "./CityCrossingRoad";
import CityRailPlatformBoards from "./CityRailPlatformBoards";
import CityRailSignals from "./CityRailSignals";
import CityRailTravellers from "./CityRailTravellers";
import { getRailTravellerBatches } from "./cityRailCrowd";
import { reportTrainAtPlatform, type PlatformReport } from "./cityRailBoardState";
import { type TrainModel, type TransitService } from "./cityTransit";
import type { WalkerVehicleRegistry } from "@/components/arena/cityWalker/types";
import BuildingModel from "@/components/arena/digitalarena/BuildingModel";
import { useCityDetail } from "@/components/arena/CityGraphics";
import { getCrossingRoadRotation } from "@/components/arena/cityCrossings";
import { isRailStop } from "@/components/arena/cityRailTypes";
import type { InfrastructureStyle } from "./cityInfrastructureStyles";

const tileGeometry = new Map<string, { solid: BufferGeometry; glass: BufferGeometry | null }>();
const noRaycast = () => null;
const trainWheelMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.57 });
const trainBogieMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.65 });
const trainDoorMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
const trainWindowMaterial = new MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.27,
  roughness: 0.31, depthWrite: false, side: DoubleSide });
const trainLightMaterials = {
  head: new MeshStandardMaterial({ color: "#fff1c8", emissive: "#ffdf9a", emissiveIntensity: 1.45, roughness: 0.32 }),
  tail: new MeshStandardMaterial({ color: "#d34139", emissive: "#ff2520", emissiveIntensity: 1.38, roughness: 0.32 }),
};

type CityRailTileProps = {
  tile: RailTile; preview?: boolean; invalid?: boolean; signals?: CrossingSignals; roadPreview?: boolean;
  style?: InfrastructureStyle; platformReports?: RefObject<Map<string, PlatformReport>>;
};

export function CityRailTile(props: CityRailTileProps) {
  return !props.preview && isRailStop(props.tile.type) ? <DetailedRailStop {...props} /> : <RailTileMesh {...props} />;
}

function DetailedRailStop(props: CityRailTileProps) {
  const anchor = useRef<Group>(null);
  const detail = useCityDetail("building", props.tile.type === "rail-station" ? 1.76 : 0.9, anchor, { centerY: 0.28 });
  return <RailTileMesh {...props} anchor={anchor} detail={detail} />;
}

function RailTileMesh({ tile, preview, invalid, signals, roadPreview, style = 0, detail = false, anchor, platformReports }:
  CityRailTileProps & { detail?: boolean; anchor?: RefObject<Group | null> }) {
  const key = `${tile.type}:${tile.width}:${tile.depth}:${tile.rotation}:${tile.connections.join(",")}:${tile.fixedAxis}:${tile.overRoad}:${tile.overWater}:${style}:${detail}`;
  let geometry = tileGeometry.get(key);
  if (!geometry) {
    const glass = isRailStop(tile.type) ? coloredGeometry() : null;
    const solid = createRailTileGeometry(tile, style, detail, glass?.add);
    geometry = { solid, glass: glass?.finish() ?? null };
    tileGeometry.set(key, geometry);
  }
  return (
    <group ref={anchor} position={[tile.x + tile.width / 2, 0, tile.z + tile.depth / 2]}
      userData={!preview && isRailStop(tile.type) ? { cityObstacleType: tile.type } : undefined}>
      {tile.type === "rail-crossing" &&
        <CityCrossingRoad id={tile.key} rotation={tile.rotation} signals={signals} preview={preview} />}
      {tile.overRoad && !preview && !roadPreview &&
        <BuildingModel type="road-straight" position={[0, 0, 0]} rotation={getCrossingRoadRotation(tile.rotation)} />}
      <mesh geometry={geometry.solid} dispose={null} raycast={noRaycast}
        castShadow={!preview && tile.type !== "rail-track" && tile.type !== "rail-crossing"} receiveShadow={!preview}>
        <meshStandardMaterial vertexColors color={invalid ? "#fa827a" : "#ffffff"} roughness={0.75}
          transparent={preview} opacity={preview ? 0.65 : 1} depthWrite={!preview} />
      </mesh>
      {geometry.glass && <mesh name="BuildingGlass" geometry={geometry.glass} dispose={null} raycast={noRaycast}>
        <meshStandardMaterial vertexColors color={invalid ? "#fa827a" : "#ffffff"} transparent opacity={0.22}
          depthWrite={false} roughness={0.33} side={DoubleSide} />
      </mesh>}
      {!preview && platformReports && isRailStop(tile.type) && <CityRailPlatformBoards tile={tile} reports={platformReports} />}
    </group>
  );
}

function positionTrainDoors(mesh: InstancedMesh, offsets: readonly number[], matrix: Matrix4,
  carDistance: number, platform: TrainTimetable["trips"][number]["platform"], openness: number) {
  let index = 0;
  const halfWidth = commuterDoorWidth / 2;
  for (const z of offsets) {
    const doorDistance = carDistance + z;
    const fits = doorDistance - halfWidth >= platform.from && doorDistance + halfWidth <= platform.to;
    for (const side of [-1, 1]) {
      // The line runs on the left-hand offset of this path, next to the outer platform.
      const progress = side === -1 && fits ? openness : 0;
      for (const leaf of [-1, 1]) {
        matrix.makeTranslation(side * (0.110 - progress * 0.006), 0,
          z + leaf * (halfWidth / 2 + progress * 0.032));
        mesh.setMatrixAt(index++, matrix);
      }
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
}

function TrainCarMesh({ model, unit, setBogie, setWheels, setDoors }: {
  model: TrainModel; unit: ReturnType<typeof getTrainConsist>["units"][number];
  setBogie: (mesh: InstancedMesh | null) => void; setWheels: (mesh: InstancedMesh | null) => void;
  setDoors: (mesh: InstancedMesh | null) => void;
}) {
  const anchor = useRef<Mesh>(null);
  const detail = useCityDetail("vehicle", unit.length * 1.15, anchor);
  const detailed = detail ? getDetailedTrainCar(model, unit.car) : null;
  // The instanced meshes swivel outside their initial straight-track bounds.
  const bounds = useMemo(() => new Sphere(new Vector3(0, 0.04, 0), unit.length / 2 + 0.12), [unit.length]);
  return (
    <>
      <mesh ref={anchor} geometry={detailed?.geometry ?? unit.geometry}
        raycast={noRaycast} dispose={null} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.52} />
      </mesh>
      <instancedMesh ref={setBogie} name="CityTrainBogie" args={[undefined, undefined, 2]} geometry={getTrainBogie(detail)}
        material={trainBogieMaterial} boundingSphere={bounds} instanceMatrix-usage={DynamicDrawUsage}
        raycast={noRaycast} castShadow receiveShadow />
      <instancedMesh ref={setWheels} name="CityTrainWheelset" args={[undefined, undefined, 4]}
        geometry={getTrainWheelset(detail)} material={trainWheelMaterial} boundingSphere={bounds} instanceMatrix-usage={DynamicDrawUsage}
        raycast={noRaycast} castShadow receiveShadow />
      {unit.doors.length > 0 && <instancedMesh ref={setDoors} name="CityTrainSlidingDoors" args={[undefined, undefined, unit.doors.length * 4]}
        geometry={getCommuterDoorLeaf()} material={trainDoorMaterial} boundingSphere={bounds} instanceMatrix-usage={DynamicDrawUsage}
        raycast={noRaycast} castShadow receiveShadow />}
      {detailed?.glass && <mesh name="CityTrainPassengerGlass" geometry={detailed.glass}
        material={trainWindowMaterial} raycast={noRaycast} dispose={null} />}
      {unit.lights && <mesh name={`CityTrainLight-${unit.lights.end}`} geometry={unit.lights.geometry}
        material={trainLightMaterials[unit.lights.end]} raycast={noRaycast} dispose={null} />}
    </>
  );
}

function CityTrain({ trainId, model, schedule, consist, clock, offset, signals, gridSize, vehicleRegistry, platformReports, occupiedBlocks }: {
  trainId: string; model: TrainModel; schedule: TrainTimetable; consist: ReturnType<typeof getTrainConsist>;
  clock: RefObject<number>; offset: number; signals: CrossingSignals; gridSize: number; vehicleRegistry?: WalkerVehicleRegistry;
  platformReports: RefObject<Map<string, PlatformReport>>;
  occupiedBlocks: RefObject<Set<string>>;
}) {
  const cars = useRef<Array<Group | null>>([]);
  const bogies = useRef<Array<InstancedMesh | null>>([]);
  const wheelsets = useRef<Array<InstancedMesh | null>>([]);
  const doors = useRef<Array<InstancedMesh | null>>([]);
  const doorMatrix = useMemo(() => new Matrix4(), []);
  const pose = useMemo(() => createTrainPoseSampler(), []);
  const previous = useRef({ distance: NaN, path: schedule.trips[0]?.path, consist, openness: NaN });
  useEffect(() => {
    const unitCount = consist.units.length;
    const vehicles = vehicleRegistry?.current;
    return () => {
      if (!vehicles) return;
      for (let i = 0; i < unitCount; i++) {
        vehicles.delete(`train-${trainId}-${i}`);
      }
    };
  }, [consist.units.length, trainId, vehicleRegistry]);

  useFrame(() => {
    const time = (clock.current + offset + schedule.duration * 0.11) % schedule.duration;
    const trip = schedule.trips.find(trip => time < trip.end);
    if (!trip) return;
    reportTrainAtPlatform(platformReports.current, trip, model, time);
    const distance = trainDistanceAtTime(trip, time);
    collectOccupiedTrainBlocks(trip.path, distance, consist.length, occupiedBlocks.current);
    for (const crossing of trip.path.crossings) {
      if (trainBlocksCrossing(distance, consist.length, crossing.distance)) signals.current.requested.add(crossing.key);
    }
    // At a terminus the train changes direction between the two tracks.
    const arrival = trip.arrivesAtTerminus ? Math.min(1, (trip.end - time) / 0.32) : 1;
    const departure = trip.leavesTerminus ? Math.min(1, (time - trip.start) / 0.32) : 1;
    const visibility = Math.min(arrival, departure);
    const openness = trainDoorOpenness(trip, time);
    const changed = previous.current.distance !== distance || previous.current.path !== trip.path || previous.current.consist !== consist;
    const updateDoors = previous.current.openness !== openness || previous.current.consist !== consist || (openness > 0 && changed);
    previous.current.openness = openness;
    if (changed) {
      previous.current.distance = distance;
      previous.current.path = trip.path;
      previous.current.consist = consist;
    }
    consist.units.forEach(({ offset: unitOffset, length, bogies: mounts, doors: doorways }, index) => {
      const car = cars.current[index];
      if (!car) return;
      car.scale.setScalar(visibility);
      const doorMesh = doors.current[index];
      if (doorMesh && updateDoors) positionTrainDoors(doorMesh, doorways, doorMatrix, distance + unitOffset, trip.platform, openness);
      if (changed) {
        pose.sample(trip.path, distance + unitOffset, mounts);
        car.position.copy(pose.body.position);
        car.rotation.copy(pose.body.rotation);
        const bogieMesh = bogies.current[index];
        if (bogieMesh) {
          pose.bogies.forEach((matrix, bogie) => bogieMesh.setMatrixAt(bogie, matrix));
          bogieMesh.instanceMatrix.needsUpdate = true;
        }
        const wheels = wheelsets.current[index];
        if (wheels) {
          pose.wheels.forEach((matrix, axle) => wheels.setMatrixAt(axle, matrix));
          wheels.instanceMatrix.needsUpdate = true;
        }
      }
      if (vehicleRegistry) {
        const key = `train-${trainId}-${index}`;
        if (visibility > 0.35) {
          vehicleRegistry.current.set(key, {
            x: car.position.x - gridSize / 2,
            y: car.position.y,
            z: car.position.z - gridSize / 2,
            yaw: car.rotation.y,
            halfWidth: 0.12,
            halfLength: length * 0.5,
            height: 0.30,
            vx: 0,
            vz: 0,
            kind: 'train',
          });
        } else {
          vehicleRegistry.current.delete(key);
        }
      }
    });
  }, -3);
  return (
    <>
      {consist.units.map((unit, index) => (
        <group key={index} ref={car => { cars.current[index] = car; }} scale={0}>
          <TrainCarMesh model={model} unit={unit} setBogie={mesh => { bogies.current[index] = mesh; }}
            setWheels={mesh => { wheelsets.current[index] = mesh; }} setDoors={mesh => { doors.current[index] = mesh; }} />
        </group>
      ))}
    </>
  );
}

export default function CityRailway({ layout, trains, signals, planned, preview, roadPreviewKey, invalid, gridSize, paused = false, styles, previewStyle, vehicleRegistry }: {
  layout: CityRailwayLayout;
  trains: TransitService['trains'];
  signals: CrossingSignals;
  planned?: CityRailwayLayout;
  preview?: RailTile | null;
  roadPreviewKey?: string;
  invalid?: boolean;
  gridSize: number;
  paused?: boolean;
  styles: ReadonlyMap<string, InfrastructureStyle>;
  previewStyle?: InfrastructureStyle;
  vehicleRegistry?: WalkerVehicleRegistry;
}) {
  const animate = useRef(false);
  const clock = useRef(0);
  const platformReports = useRef(new Map<string, PlatformReport>());
  const occupiedBlocks = useRef(new Set<string>());
  const invalidate = useThree(state => state.invalidate);
  const schedules = useMemo(() => trains.map(({ route, model, slot, offset }) => {
    const consist = getTrainConsist(model);
    return { id: `${route.id}:${slot}`, model, schedule: getTrainLinePlan(route).schedule, consist, offset };
  }), [trains]);
  const travellers = useMemo(() => getRailTravellerBatches(layout.tiles, schedules), [layout.tiles, schedules]);
  useFrame((_, delta) => {
    signals.current.requested.clear();
    platformReports.current.clear();
    occupiedBlocks.current.clear();
    if (animate.current) clock.current += Math.min(delta, 0.10);
  }, -4);
  const hasTrains = schedules.length > 0;
  useEffect(() => {
    if (paused || !hasTrains) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval> | undefined;
    function sync() {
      clearInterval(timer);
      animate.current = !document.hidden && !motion.matches;
      if (animate.current) timer = setInterval(invalidate, 1000 / 30);
      invalidate();
    }
    sync();
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(timer);
      animate.current = false;
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [paused, hasTrains, invalidate]);

  const tiles = planned?.tiles ?? layout.tiles;
  return (
    <group position={[-gridSize / 2, 0, -gridSize / 2]}>
      {[...tiles.values()].map(tile => {
        if (planned && tile.key === preview?.key) return null;
        const roadPreview = tile.type === "rail-bridge" && tile.key === roadPreviewKey;
        return <CityRailTile key={tile.key} tile={roadPreview ? { ...tile, overRoad: true } : tile} roadPreview={roadPreview} signals={signals} platformReports={platformReports}
          style={isRailStop(tile.type) || tile.type === "rail-bridge" ? styles.get(tile.key) : undefined} />;
      })}
      {preview && <CityRailTile tile={planned?.tiles.get(preview.key) ?? preview} preview invalid={invalid} style={previewStyle} />}
      <CityRailSignals tiles={layout.tiles} occupied={occupiedBlocks} />
      <CityRailTravellers batches={travellers} clock={clock} reports={platformReports} />
      {schedules.map(({ id, model, schedule, consist, offset }) =>
        <CityTrain key={id} trainId={id} model={model} schedule={schedule} consist={consist} clock={clock} offset={offset}
          signals={signals} gridSize={gridSize} vehicleRegistry={vehicleRegistry} platformReports={platformReports} occupiedBlocks={occupiedBlocks} />)}
    </group>
  );
}
