"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, MeshStandardMaterial, type Group } from "three";
import { crossingBarrier, type createCrossingSignalState } from "@/components/arena/cityCrossings";
import { createCrossingArmGeometry, createCrossingDeckGeometry, createCrossingPostGeometry, crossingBeaconOffsets } from "./cityCrossingGeometry";

export type CrossingSignals = RefObject<ReturnType<typeof createCrossingSignalState>>;

const deck = createCrossingDeckGeometry();
const post = createCrossingPostGeometry();
const beam = createCrossingArmGeometry();
const deckMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
const gateMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });

function CrossingGate({ side, id, signals, preview }: { side: number; id: string; signals?: CrossingSignals; preview: boolean }) {
  const arm = useRef<Group>(null);
  const beacons = useRef<(MeshStandardMaterial | null)[]>([]);
  useFrame(({ clock }, delta) => {
    if (!signals || !arm.current) return;
    const closed = signals.current.requested.has(id);
    arm.current.rotation.z = MathUtils.damp(arm.current.rotation.z, closed ? 0 : Math.PI / 2, 8, Math.max(delta, 0.035));
    // Both arms have the same angle. Keep the crossing blocked until they clear the lane.
    if (side > 0) {
      if (closed || arm.current.rotation.z < 1.24) signals.current.blocked.add(id);
      else signals.current.blocked.delete(id);
    }
    const firstLit = Math.floor(clock.elapsedTime * 5 + side / 2) % 2 !== 0;
    for (const [index, beacon] of beacons.current.entries()) {
      if (beacon) beacon.emissiveIntensity = closed && firstLit === (index === 0) ? 1.7 : 0;
    }
  }, -2);
  useEffect(() => {
    const blocked = signals?.current.blocked;
    if (side > 0 && blocked) return () => { blocked.delete(id); };
  }, [id, side, signals]);
  return (
    <group position={[-crossingBarrier.across * side, 0, (crossingBarrier.along - crossingBarrier.pivotOffset) * side]} rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
      <mesh geometry={post} material={gateMaterial} castShadow={!preview} receiveShadow={!preview} dispose={null} />
      {crossingBeaconOffsets.map((x, index) => (
        <mesh key={x} position={[x, 0.27, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.005, 12]} />
          <meshStandardMaterial ref={material => { beacons.current[index] = material; }}
            color="#9f362a" emissive="#ff4033" emissiveIntensity={0} />
        </mesh>
      ))}
      <group ref={arm} name="Schrankenarm" position={[0, 0.155, crossingBarrier.pivotOffset]} rotation={[0, 0, signals ? Math.PI / 2 : 0]}>
        <mesh geometry={beam} material={gateMaterial} castShadow={!preview} receiveShadow={!preview} dispose={null} />
      </group>
    </group>
  );
}

export default function CityCrossingRoad({ id, rotation, signals, preview = false }: {
  id: string; rotation: number; signals?: CrossingSignals; preview?: boolean;
}) {
  return (
    <group rotation={[0, MathUtils.degToRad(rotation), 0]}>
      <mesh geometry={deck} material={deckMaterial} receiveShadow={!preview} dispose={null} />
      {[-1, 1].map(side => <CrossingGate key={side} side={side} id={id} signals={signals} preview={preview} />)}
    </group>
  );
}
