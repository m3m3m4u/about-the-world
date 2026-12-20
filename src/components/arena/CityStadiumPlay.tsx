"use client";

import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferAttribute, Color, CylinderGeometry, IcosahedronGeometry, MeshStandardMaterial, Object3D,
  Quaternion, SphereGeometry, Vector3, type InstancedMesh, type Mesh } from "three";
import { coloredGeometry } from "../citybuilder/games/matharena/cityColoredGeometry";
import { stadiumBallPose, stadiumBallRadius, stadiumKitColors, stadiumPitch, stadiumPlayerPose, stadiumPlayers } from "./cityStadiumPlay.mjs";
import { useCitySceneryMotion } from "./useCitySceneryMotion";

const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.79 });
const visualOnly = { cityVisualOnly: true };
const ignoreRaycast = () => null;
const teams = stadiumKitColors.map((_, team) => stadiumPlayers.flatMap((player, index) => player.team === team ? [index] : []));
const hipHeight = 0.071;

const shirts = stadiumKitColors.map((kit, team) => {
  const { add, box, finish } = coloredGeometry();
  const skin = team ? "#c6916a" : "#b67651";
  add(new CylinderGeometry(0.026, 0.019, 0.059, 8).scale(1, 1, 0.67).translate(0, 0.103, 0), kit);
  box(kit, 0, 0.116, 0, 0.057, 0.022, 0.024);
  box("#eee4ca", 0.009, 0.117, 0.017, 0.011, 0.010, 0.003);
  for (const side of [-1, 1]) {
    add(new CylinderGeometry(0.007, 0.006, 0.040, 7).rotateX(-0.19).rotateZ(side * 0.28)
      .translate(side * 0.030, 0.093, 0.009), skin);
  }
  add(new SphereGeometry(0.018, 9, 6).scale(0.88, 1.14, 0.93).translate(0, 0.151, 0.003), skin);
  add(new SphereGeometry(0.016, 9, 6).scale(1, 0.52, 0.92).translate(0, 0.163, 0), "#44382f");
  return finish();
});

const leg = (() => {
  const { box, finish } = coloredGeometry();
  box("#eee7d8", 0, -0.015, 0, 0.019, 0.036, 0.024);
  box("#43505b", 0, -0.045, 0, 0.014, 0.033, 0.016);
  box("#283137", 0, -0.064, 0.007, 0.018, 0.014, 0.027);
  return finish();
})();

const football = (() => {
  const geometry = new IcosahedronGeometry(stadiumBallRadius, 1);
  const colors = new Float32Array(geometry.getAttribute("position").count * 3);
  const dark = new Color("#354758");
  const light = new Color("#fff1cc");
  for (let vertex = 0; vertex < colors.length / 3; vertex++) {
    const color = Math.floor(vertex / 12) % 4 === 0 ? dark : light;
    color.toArray(colors, vertex * 3);
  }
  return geometry.setAttribute("color", new BufferAttribute(colors, 3));
})();

export default function CityStadiumPlay() {
  const home = useRef<InstancedMesh>(null);
  const away = useRef<InstancedMesh>(null);
  const legs = useRef<InstancedMesh>(null);
  const ball = useRef<Mesh>(null);
  const time = useRef(0);
  const active = useRef(false);
  const scratch = useMemo(() => ({ player: new Object3D(), limb: new Object3D(), roll: new Quaternion(), axis: new Vector3() }), []);
  const setActive = useCallback((animate: boolean) => { active.current = animate; }, []);
  useCitySceneryMotion(setActive);

  const pose = useCallback((clock: number) => {
    const { player, limb, roll, axis } = scratch;
    const feet = legs.current;
    if (!feet) return;
    for (const [team, indices] of teams.entries()) {
      const bodies = team === 0 ? home.current : away.current;
      if (!bodies) continue;
      for (const [shirt, index] of indices.entries()) {
        const { x, z, yaw, stride } = stadiumPlayerPose(clock, index);
        const bounce = Math.abs(stride) * 0.010;
        player.position.set(x, stadiumPitch.surface + bounce, z);
        player.rotation.set(0, yaw, 0);
        player.updateMatrix();
        limb.position.set(0, 0, 0);
        limb.rotation.set(Math.abs(stride) * 0.13, 0, 0);
        limb.updateMatrix();
        bodies.setMatrixAt(shirt, limb.matrix.premultiply(player.matrix));
        for (const side of [-1, 1]) {
          limb.position.set(side * 0.012, hipHeight, 0);
          limb.rotation.set(side * stride * 0.64, 0, 0);
          limb.updateMatrix();
          feet.setMatrixAt(index * 2 + (side + 1) / 2, limb.matrix.premultiply(player.matrix));
        }
      }
      bodies.instanceMatrix.needsUpdate = true;
    }
    feet.instanceMatrix.needsUpdate = true;
    const mesh = ball.current;
    if (!mesh) return;
    const { x, y, z } = stadiumBallPose(clock);
    axis.set(z - mesh.position.z, 0, mesh.position.x - x);
    const travel = axis.length();
    if (clock > 0 && travel > 0.0001) mesh.quaternion.premultiply(roll.setFromAxisAngle(axis.divideScalar(travel), travel / stadiumBallRadius));
    mesh.position.set(x, y, z);
  }, [scratch]);
  useLayoutEffect(() => pose(time.current), [pose]);
  useFrame((_, delta) => {
    if (!active.current) return;
    time.current += Math.min(delta, 0.06);
    pose(time.current);
  });

  return <group name="CityStadiumPlay">
    <instancedMesh name="StadiumHomePlayers" ref={home} args={[shirts[0], material, teams[0].length]}
      frustumCulled={false} userData={visualOnly} raycast={ignoreRaycast} castShadow receiveShadow />
    <instancedMesh name="StadiumAwayPlayers" ref={away} args={[shirts[1], material, teams[1].length]}
      frustumCulled={false} userData={visualOnly} raycast={ignoreRaycast} castShadow receiveShadow />
    <instancedMesh ref={legs} args={[leg, material, stadiumPlayers.length * 2]}
      frustumCulled={false} userData={visualOnly} raycast={ignoreRaycast} castShadow receiveShadow />
    <mesh name="StadiumFootball" ref={ball} geometry={football} material={material}
      userData={visualOnly} raycast={ignoreRaycast} castShadow receiveShadow />
  </group>;
}
