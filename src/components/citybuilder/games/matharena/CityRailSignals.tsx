"use client";

import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { CircleGeometry, Color, CylinderGeometry, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Vector3, type InstancedMesh } from "three";
import { coloredGeometry } from "./cityColoredGeometry";
import { getRailSignals } from "./cityRailSignalState";
import type { CityRailwayLayout } from "./cityRail";

const lampHeights = [0.273, 0.223];
const lampDepth = 0.040;
const lamp = new CircleGeometry(0.0138, 16);
const lampMaterial = new MeshBasicMaterial({ toneMapped: false });
const frameMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.71 });
const stopColors = [new Color("#ff6152"), new Color("#234037")];
const clearColors = [new Color("#522827"), new Color("#76f1ad")];
const noRaycast = () => null;

function createSignalMast() {
  const { add, box, finish } = coloredGeometry();
  box("#988f7e", 0, 0.010, 0, 0.078, 0.020, 0.064);
  box("#586064", 0, 0.028, 0, 0.036, 0.016, 0.034);
  box("#6e8187", 0, 0.140, 0, 0.018, 0.228, 0.020);
  box("#b5bcb4", 0, 0.142, 0.011, 0.006, 0.161, 0.003);
  box("#f1e4c4", 0, 0.098, 0.015, 0.024, 0.064, 0.006);
  for (const y of [0.077, 0.102, 0.127]) box("#ae4c43", 0, y, 0.019, 0.024, 0.010, 0.002);
  box("#838e89", 0, 0.248, 0.006, 0.063, 0.120, 0.035);
  box("#2b363b", 0, 0.248, 0.020, 0.054, 0.110, 0.018);
  for (const y of lampHeights) {
    add(new CylinderGeometry(0.020, 0.020, 0.019, 16).rotateX(Math.PI / 2).translate(0, y, 0.029), "#36444a");
    box("#29343a", 0, y + 0.016, 0.038, 0.039, 0.009, 0.028);
  }
  box("#a8b3ab", 0.022, 0.239, -0.019, 0.005, 0.141, 0.005);
  for (const y of [0.180, 0.200, 0.220, 0.240, 0.260, 0.280]) {
    box("#a8b3ab", 0.016, y, -0.019, 0.019, 0.003, 0.006);
  }
  return finish();
}

const mast = createSignalMast();

export default function CityRailSignals({ tiles, occupied }: { tiles: CityRailwayLayout["tiles"]; occupied: RefObject<Set<string>> }) {
  const signals = useMemo(() => getRailSignals(tiles), [tiles]);
  const masts = useRef<InstancedMesh>(null);
  const lamps = useRef<InstancedMesh>(null);
  const aspects = useRef<boolean[]>([]);

  useLayoutEffect(() => {
    if (!masts.current || !lamps.current) return;
    const matrix = new Matrix4();
    const offset = new Matrix4();
    const position = new Vector3();
    for (const [index, signal] of signals.entries()) {
      matrix.makeRotationY(signal.yaw).setPosition(position.set(signal.x, 0, signal.z));
      masts.current.setMatrixAt(index, matrix);
      for (const [aspect, y] of lampHeights.entries()) {
        offset.makeTranslation(0, y, lampDepth).premultiply(matrix);
        lamps.current.setMatrixAt(index * 2 + aspect, offset);
      }
    }
    for (const mesh of [masts.current, lamps.current]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    aspects.current = [];
  }, [signals]);

  useFrame(() => {
    const mesh = lamps.current;
    if (!mesh) return;
    let updated = false;
    for (const [index, signal] of signals.entries()) {
      const blocked = occupied.current.has(signal.block);
      if (aspects.current[index] === blocked) continue;
      aspects.current[index] = blocked;
      const [red, green] = blocked ? stopColors : clearColors;
      mesh.setColorAt(index * 2, red);
      mesh.setColorAt(index * 2 + 1, green);
      updated = true;
    }
    if (updated && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, -2);

  if (!signals.length) return null;
  return <>
    <instancedMesh ref={masts} name="CityRailSignalMasts" args={[undefined, undefined, signals.length]}
      geometry={mast} material={frameMaterial} raycast={noRaycast} castShadow receiveShadow />
    <instancedMesh ref={lamps} name="CityRailSignalLamps" args={[undefined, undefined, signals.length * 2]}
      geometry={lamp} material={lampMaterial} raycast={noRaycast} />
  </>;
}
