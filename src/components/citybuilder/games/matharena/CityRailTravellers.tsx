"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { CylinderGeometry, MathUtils, Matrix4, MeshStandardMaterial, SphereGeometry, Vector3, type InstancedMesh } from "three";
import { coloredGeometry } from "./cityColoredGeometry";
import { travellerStyles, type RailTraveller } from "./cityRailCrowd";
import type { PlatformReport } from "./cityRailBoardState";

const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.73 });
const noRaycast = () => null;

function makeTraveller(style: typeof travellerStyles[number]) {
  const { add, box, finish } = coloredGeometry();
  for (const side of [-1, 1]) {
    box("#3d3533", side * 0.012, 0.007, 0.006, 0.019, 0.013, 0.027);
    add(new CylinderGeometry(0.011, 0.008, 0.062, 7).translate(side * 0.012, 0.042, 0), style.pants);
    add(new CylinderGeometry(0.0085, 0.006, 0.048, 7).rotateZ(side * 0.12)
      .translate(side * 0.030, 0.108, 0.003), style.coat);
    add(new SphereGeometry(0.006, 7, 5).translate(side * 0.033, 0.082, 0.003), style.skin);
  }
  add(new CylinderGeometry(0.027, 0.022, 0.065, 9).scale(1, 1, 0.70).translate(0, 0.110, 0), style.coat);
  box(style.accent, 0, 0.118, 0.019, 0.004, 0.039, 0.002);
  add(new CylinderGeometry(0.008, 0.009, 0.013, 8).translate(0, 0.147, 0), style.skin);
  add(new SphereGeometry(0.019, 10, 7).scale(0.91, 1.14, 0.93).translate(0, 0.170, 0.002), style.skin);
  add(new SphereGeometry(0.018, 10, 6).scale(1, 0.71, 0.95).translate(0, 0.184, -0.002), style.hair);
  for (const side of [-1, 1]) box("#372b2a", side * 0.0058, 0.173, 0.0188, 0.0028, 0.0022, 0.0016);
  if (style.gear === "case") {
    box(style.accent, 0.050, 0.036, 0.003, 0.023, 0.060, 0.035);
    box("#756b5a", 0.049, 0.077, 0.003, 0.004, 0.027, 0.004);
    box("#494d4a", 0.045, 0.089, 0.003, 0.013, 0.004, 0.006);
    for (const z of [-0.008, 0.013]) box("#44494b", 0.050, 0.006, z, 0.012, 0.010, 0.010);
  } else if (style.gear === "backpack") {
    add(new SphereGeometry(0.022, 9, 6).scale(0.90, 1.20, 0.57).translate(0, 0.115, -0.022), style.accent);
    for (const x of [-0.014, 0.014]) box(style.accent, x, 0.118, 0.014, 0.004, 0.040, 0.004);
  } else {
    add(new CylinderGeometry(0.014, 0.015, 0.009, 9).translate(0, 0.144, 0), style.accent);
    box(style.accent, 0.007, 0.133, 0.016, 0.009, 0.022, 0.004);
  }
  return finish();
}

const figures = travellerStyles.map(makeTraveller);

function TravellerBatch({ travellers, batch, clock, reports }: { travellers: readonly RailTraveller[]; batch: number;
  clock: RefObject<number>; reports: RefObject<Map<string, PlatformReport>> }) {
  const instance = useRef<InstancedMesh>(null);
  const angles = useRef<number[]>([]);
  const previousTime = useRef(0);
  const matrix = useMemo(() => new Matrix4(), []);
  const scale = useMemo(() => new Vector3(), []);

  const place = useCallback((mesh: InstancedMesh, index: number, person: RailTraveller, yaw: number) => {
    matrix.makeRotationY(yaw).scale(scale.setScalar(person.scale)).setPosition(person.x, 0.093, person.z);
    mesh.setMatrixAt(index, matrix);
  }, [matrix, scale]);
  useLayoutEffect(() => {
    const mesh = instance.current;
    if (!mesh) return;
    angles.current = travellers.map(person => person.idle);
    previousTime.current = clock.current;
    travellers.forEach((person, index) => place(mesh, index, person, person.idle));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    if (mesh.boundingSphere) mesh.boundingSphere.radius += 0.04;
  }, [travellers, clock, place]);

  useFrame(() => {
    const mesh = instance.current;
    const delta = clock.current - previousTime.current;
    previousTime.current = clock.current;
    if (!mesh || delta <= 0) return;
    let updated = false;
    travellers.forEach((person, index) => {
      const report = reports.current.get(person.platform);
      const yaw = angles.current[index];
      const target = !report || report.model === "freightTrain" ? person.idle
        : person.facing + (report.state === "approach" ? 0.57 : 0);
      if (Math.abs(yaw - target) < 0.002) return;
      const next = MathUtils.damp(yaw, target, 4.5, delta);
      angles.current[index] = next;
      place(mesh, index, person, next);
      updated = true;
    });
    if (updated) mesh.instanceMatrix.needsUpdate = true;
  }, -2);

  return <instancedMesh ref={instance} name="CityRailTravellers" args={[undefined, undefined, travellers.length]}
    geometry={figures[batch]} material={material} raycast={noRaycast} castShadow receiveShadow />;
}

export default function CityRailTravellers({ batches, clock, reports }: { batches: readonly RailTraveller[][];
  clock: RefObject<number>; reports: RefObject<Map<string, PlatformReport>> }) {
  return <>{batches.map((travellers, batch) => travellers.length > 0 &&
    <TravellerBatch key={batch} travellers={travellers} batch={batch} clock={clock} reports={reports} />)}</>;
}
