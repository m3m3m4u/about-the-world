'use client';

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PastureAnimalPlacement, PastureCluster } from '../core/farmPastures';
import { CHICKEN_SCALE, createPastureNavigation, createPastureWalker, PastureWalker, separatePastureWalkers, stepPastureWalker } from '../core/pastureMovement';
import { initializeChickenHerd } from '../core/chickenMovement';

type Vec3 = [number, number, number];
interface AnimalProps {
  position: Vec3;
  phase: number;
  rotationY?: number;
  coatVariant?: number;
  motion?: React.RefObject<number>;
}

// Shared resources keep detailed herds affordable on mobile devices.
const shapes = {
  round: new THREE.SphereGeometry(1, 12, 8),
  box: new THREE.BoxGeometry(1, 1, 1),
  cone: new THREE.ConeGeometry(1, 1, 8),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 8),
};
const materials = new Map<string, THREE.MeshStandardMaterial>();
function material(color: string) {
  let value = materials.get(color);
  if (!value) { value = new THREE.MeshStandardMaterial({ color, roughness: 0.86 }); materials.set(color, value); }
  return value;
}
function Part({ color, position, scale, shape = 'round', rotation }: {
  color: string; position: Vec3; scale: Vec3; shape?: keyof typeof shapes; rotation?: Vec3;
}) {
  return <mesh castShadow receiveShadow geometry={shapes[shape]} material={material(color)}
    position={position} scale={scale} rotation={rotation} />;
}

function Eyes({ x, y, z, size = 0.014 }: { x: number; y: number; z: number; size?: number }) {
  return <>{[-1, 1].map(side => <group key={side} position={[side * x, y, z]}>
    <Part color="#efe6d3" position={[0, 0, 0]} scale={[size * 0.65, size, size * 1.1]} />
    <Part color="#201b17" position={[side * size * 0.45, 0, size * 0.25]} scale={[size * 0.48, size * 0.73, size * 0.73]} />
    <Part color="#ffffff" position={[side * size * 0.7, size * 0.3, size * 0.55]} scale={[size * 0.18, size * 0.2, size * 0.2]} />
  </group>)}</>;
}

function useAnimalAnimation(position: Vec3, phase: number, motion: AnimalProps['motion'], kind: 'chicken' | 'sheep' | 'cow') {
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const legs = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime() + phase;
    const moving = motion?.current || 0;
    const stride = kind === 'chicken' ? 12 : kind === 'sheep' ? 7 : 5.5;
    if (body.current) {
      body.current.position.y = position[1] + Math.abs(Math.sin(t * stride)) * moving * (kind === 'chicken' ? 0.012 : 0.008);
      body.current.rotation.z = Math.sin(t * stride) * moving * 0.018;
    }
    if (head.current) {
      const graze = Math.max(0, Math.sin(t * (kind === 'chicken' ? 2.8 : 0.75)));
      const target = moving ? Math.sin(t * stride) * 0.04 : graze * (kind === 'chicken' ? 0.85 : 0.65);
      head.current.rotation.x = THREE.MathUtils.damp(head.current.rotation.x, target, 8, delta);
      head.current.rotation.y = Math.sin(t * 0.6) * (moving ? 0.025 : 0.12);
    }
    legs.current?.children.forEach((leg, i) => {
      leg.rotation.x = Math.sin(t * stride + (i === 0 || i === 3 ? 0 : Math.PI)) * moving * 0.42;
    });
    if (tail.current) tail.current.rotation.z = Math.sin(t * 1.8) * 0.23;
  });
  return { body, head, legs, tail };
}

export function AnimatedChicken({ position, phase, rotationY = 0, coatVariant = 0, motion }: AnimalProps) {
  const { body, head, legs, tail } = useAnimalAnimation(position, phase, motion, 'chicken');
  const feathers = ['#eee8d8', '#b47139', '#45423b'][coatVariant % 3];
  const wings = ['#d4c9b3', '#8e4d29', '#292e30'][coatVariant % 3];
  return <group ref={body} position={position} rotation={[0, rotationY, 0]} scale={CHICKEN_SCALE} dispose={null}>
    <Part color={feathers} position={[0, 0.14, -0.015]} scale={[0.082, 0.09, 0.115]} />
    <Part color={feathers} position={[0, 0.15, 0.055]} scale={[0.057, 0.085, 0.06]} />
    {[-1, 1].map(side => <group key={side} position={[side * 0.07, 0.14, -0.02]} rotation={[0.2, 0, side * -0.12]}>
      <Part color={wings} position={[0, 0, 0]} scale={[0.023, 0.057, 0.08]} />
      {[0, 1, 2].map(i => <Part key={i} color={feathers} position={[side * 0.012, -i * 0.012, -0.022 - i * 0.012]}
        scale={[0.014, 0.015, 0.049]} rotation={[0.3, 0, 0]} />)}
    </group>)}
    <group ref={tail} position={[0, 0.17, -0.1]}>
      {[-1, 0, 1].map(i => <Part key={i} color={i === 0 ? wings : feathers}
        position={[i * 0.025, 0.035, -0.025]} scale={[0.018, 0.07, 0.026]} rotation={[-0.55, 0, i * -0.28]} />)}
    </group>
    <group ref={head} position={[0, 0.19, 0.065]}>
      <Part color={feathers} position={[0, 0.035, 0.025]} scale={[0.043, 0.049, 0.045]} />
      <Eyes x={0.037} y={0.043} z={0.042} size={0.009} />
      {[-1, 0, 1].map(i => <Part key={i} color="#c73526" position={[0, 0.084 + (i === 0 ? 0.009 : 0), 0.025 + i * 0.019]}
        scale={[0.011, 0.022, 0.015]} />)}
      <Part color="#d2a24a" position={[0, 0.025, 0.079]} scale={[0.016, 0.039, 0.015]} shape="cone" rotation={[Math.PI / 2, 0, 0]} />
      <Part color="#b72b23" position={[0, -0.005, 0.055]} scale={[0.014, 0.025, 0.014]} />
    </group>
    <group ref={legs}>{[-1, 1].map(side => <group key={side} position={[side * 0.028, 0.09, 0.005]}>
      <Part color="#bd8b3d" position={[0, -0.035, 0]} scale={[0.007, 0.07, 0.007]} shape="cylinder" />
      {[-1, 0, 1].map(i => <Part key={i} color="#bd8b3d" position={[i * 0.009, -0.075, 0.019]}
        scale={[0.005, 0.009, 0.033]} rotation={[0, i * 0.38, 0]} />)}
    </group>)}</group>
  </group>;
}

const fleeceTufts: Vec3[] = [
  [-0.08, 0.32, -0.12], [0.08, 0.32, -0.12], [0, 0.37, -0.03],
  [-0.11, 0.27, 0.02], [0.11, 0.27, 0.02], [-0.08, 0.34, 0.12], [0.08, 0.34, 0.12],
  [-0.08, 0.22, -0.14], [0.08, 0.22, -0.14], [-0.09, 0.2, 0.12], [0.09, 0.2, 0.12],
];
export function AnimatedSheep({ position, phase, rotationY = 0, coatVariant = 0, motion }: AnimalProps) {
  const { body, head, legs, tail } = useAnimalAnimation(position, phase, motion, 'sheep');
  const wool = ['#eee9dc', '#cfc9b9', '#e3d3ba'][coatVariant % 3];
  const face = coatVariant === 2 ? '#302a25' : '#64594b';
  return <group ref={body} position={position} rotation={[0, rotationY, 0]} dispose={null}>
    <Part color={wool} position={[0, 0.27, 0]} scale={[0.15, 0.15, 0.225]} />
    {fleeceTufts.map((p, i) => <Part key={i} color={i % 3 ? wool : '#f4edde'} position={p} scale={[0.075, 0.075, 0.08]} />)}
    <group ref={head} position={[0, 0.28, 0.16]}>
      <Part color={face} position={[0, 0, 0.065]} scale={[0.068, 0.069, 0.1]} rotation={[0.2, 0, 0]} />
      <Part color={face} position={[0, -0.036, 0.13]} scale={[0.051, 0.035, 0.045]} />
      <Part color="#312720" position={[0, -0.028, 0.168]} scale={[0.019, 0.012, 0.01]} />
      <Eyes x={0.057} y={0.012} z={0.095} size={0.011} />
      <Part color={wool} position={[0, 0.055, 0.022]} scale={[0.075, 0.042, 0.06]} />
      {[-1, 1].map(side => <group key={side} position={[side * 0.08, 0.012, 0.027]} rotation={[0, 0, -side * 0.28]}>
        <Part color={face} position={[side * 0.021, 0, 0]} scale={[0.057, 0.022, 0.032]} />
        <Part color="#bf9b8c" position={[side * 0.025, 0.012, 0]} scale={[0.035, 0.009, 0.019]} />
      </group>)}
    </group>
    <group ref={legs}>{[[-0.08, -0.13], [0.08, -0.13], [-0.08, 0.13], [0.08, 0.13]].map(([x, z], i) =>
      <group key={i} position={[x, 0.2, z]}>
        <Part color={face} position={[0, -0.075, 0]} scale={[0.022, 0.15, 0.022]} shape="cylinder" />
        <Part color="#2a2520" position={[0, -0.157, 0.008]} scale={[0.039, 0.037, 0.051]} shape="box" />
      </group>)}</group>
    <group ref={tail} position={[0, 0.29, -0.215]}>
      <Part color={wool} position={[0, -0.015, -0.008]} scale={[0.039, 0.064, 0.04]} />
    </group>
  </group>;
}

export function AnimatedCow({ position, phase, rotationY = 0, coatVariant = 0, motion }: AnimalProps) {
  const { body, head, legs, tail } = useAnimalAnimation(position, phase, motion, 'cow');
  const coat = ['#eee9dd', '#a96b3c', '#3b3630'][coatVariant % 3];
  const spots = ['#33312d', '#eee0c5', '#d9c9b2'][coatVariant % 3];
  return <group ref={body} position={position} rotation={[0, rotationY, 0]} dispose={null}>
    <Part color={coat} position={[0, 0.34, -0.025]} scale={[0.173, 0.17, 0.26]} />
    <Part color={coat} position={[0, 0.365, 0.13]} scale={[0.132, 0.165, 0.14]} />
    {[-1, 1].map(side => <group key={side}>
      <Part color={spots} position={[side * 0.145, 0.36, -0.11]} scale={[0.034, 0.103, 0.115]} rotation={[0.25, 0, side * 0.1]} />
      <Part color={spots} position={[side * 0.153, 0.32, 0.065]} scale={[0.025, 0.065, 0.074]} rotation={[-0.4, 0, 0]} />
    </group>)}
    <Part color={spots} position={[0.025, 0.485, -0.035]} scale={[0.095, 0.027, 0.11]} />
    <group ref={head} position={[0, 0.39, 0.205]}>
      <Part color={coat} position={[0, 0.01, 0.055]} scale={[0.09, 0.1, 0.096]} rotation={[0.17, 0, 0]} />
      <Part color={spots} position={[0, 0.055, 0.095]} scale={[0.04, 0.058, 0.04]} />
      <Part color="#c69485" position={[0, -0.044, 0.155]} scale={[0.087, 0.047, 0.049]} />
      {[-1, 1].map(side => <group key={side}>
        <Part color="#67443b" position={[side * 0.036, -0.034, 0.194]} scale={[0.012, 0.009, 0.007]} />
        <group position={[side * 0.102, 0.048, 0.025]} rotation={[0, side * 0.15, side * -0.25]}>
          <Part color={coat} position={[side * 0.024, 0, 0]} scale={[0.059, 0.026, 0.034]} />
          <Part color="#c69485" position={[side * 0.03, 0.013, 0.012]} scale={[0.035, 0.011, 0.02]} />
        </group>
        <Part color="#cfb88f" position={[side * 0.063, 0.112, 0.015]} scale={[0.018, 0.078, 0.018]} shape="cone" rotation={[0.25, 0, side * -0.35]} />
      </group>)}
      <Eyes x={0.081} y={0.021} z={0.088} />
    </group>
    <Part color="#c99a88" position={[0, 0.195, -0.095]} scale={[0.071, 0.048, 0.068]} />
    {[-1, 1].flatMap(x => [-1, 1].map(z => <Part key={`${x},${z}`} color="#b58070"
      position={[x * 0.025, 0.153, -0.095 + z * 0.025]} scale={[0.009, 0.028, 0.009]} shape="cylinder" />))}
    <group ref={legs}>{[[-0.105, -0.18], [0.105, -0.18], [-0.105, 0.14], [0.105, 0.14]].map(([x, z], i) =>
      <group key={i} position={[x, 0.28, z]}>
        <Part color={coat} position={[0, -0.07, 0]} scale={[0.034, 0.095, 0.037]} />
        <Part color={coat} position={[0, -0.16, 0]} scale={[0.022, 0.13, 0.023]} shape="cylinder" />
        {[-1, 1].map(side => <Part key={side} color="#35302a" position={[side * 0.017, -0.237, 0.013]} scale={[0.028, 0.04, 0.058]} shape="box" />)}
      </group>)}</group>
    <group ref={tail} position={[0, 0.4, -0.265]} rotation={[-0.15, 0, 0]}>
      <Part color={coat} position={[0, -0.1, -0.025]} scale={[0.011, 0.21, 0.011]} shape="cylinder" rotation={[0.2, 0, 0]} />
      <Part color={spots} position={[0, -0.22, -0.047]} scale={[0.023, 0.047, 0.022]} />
    </group>
  </group>;
}

function WalkingAnimal({ animal, animalType, walker, gridSize }: {
  animal: PastureAnimalPlacement; animalType: PastureCluster['animalType']; walker: PastureWalker; gridSize: number;
}) {
  const group = useRef<THREE.Group>(null);
  const motion = useRef(0);
  useFrame((_, delta) => {
    motion.current = walker.moving;
    if (!group.current) return;
    group.current.position.set(walker.x - gridSize / 2, 0.02, walker.z - gridSize / 2);
    const turn = Math.atan2(Math.sin(walker.heading - group.current.rotation.y), Math.cos(walker.heading - group.current.rotation.y));
    group.current.rotation.y += turn * (1 - Math.exp(-delta * 7));
  });
  const Model = animalType === 'chicken' ? AnimatedChicken : animalType === 'sheep' ? AnimatedSheep : AnimatedCow;
  return <group ref={group} name={animal.id} position={[walker.x - gridSize / 2, 0.02, walker.z - gridSize / 2]} rotation={[0, walker.heading, 0]}>
    <Model position={[0, 0, 0]} phase={animal.phase} coatVariant={animal.coatVariant} motion={motion} />
  </group>;
}

function WalkingHerd({ cluster, gridSize }: { cluster: PastureCluster; gridSize: number }) {
  const footprint = JSON.stringify(cluster.pastureCells);
  const navigation = useMemo(() => createPastureNavigation(JSON.parse(footprint)), [footprint]);
  const placements = JSON.stringify(cluster.animals);
  const speed = cluster.animalType === 'chicken' ? 0.38 : cluster.animalType === 'sheep' ? 0.27 : 0.22;
  const herd = useMemo(() => {
    const members = (JSON.parse(placements) as PastureAnimalPlacement[]).map(animal => ({ animal,
      walker: createPastureWalker({ x: animal.gridX, z: animal.gridZ },
        Math.round(animal.phase * 997 + animal.gridX * 137 + animal.gridZ * 331), speed),
    }));
    initializeChickenHerd(members.map(member => member.walker), navigation);
    return members;
  }, [placements, speed, navigation]);
  const walkers = useMemo(() => herd.map(member => member.walker), [herd]);
  useFrame((_, delta) => {
    for (const walker of walkers) stepPastureWalker(walker, navigation, delta, walkers);
    separatePastureWalkers(walkers, navigation, delta);
  });
  return <>{herd.map(({ animal, walker }) => <WalkingAnimal key={animal.id} animal={animal}
    animalType={cluster.animalType} walker={walker} gridSize={gridSize} />)}</>;
}

export default function PastureAnimals3D({ clusters, gridSize }: { clusters: PastureCluster[]; gridSize: number }) {
  return <group name="pasture-animals-layer">
    {clusters.map(cluster => <WalkingHerd key={cluster.id} cluster={cluster} gridSize={gridSize} />)}
  </group>;
}
