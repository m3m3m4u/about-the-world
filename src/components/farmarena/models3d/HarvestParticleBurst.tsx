'use client';

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Coins } from 'lucide-react';

interface HarvestParticleBurstProps {
  position: [number, number, number];
  reward: number;
  currencyName?: string;
  onComplete?: () => void;
}

interface SparkleData {
  dir: [number, number, number];
  speed: number;
  color: string;
  scale: number;
}

/**
 * 3D-Ernteeffekt:
 * - Ein sich ausbreitender, verblassender Bodenring
 * - Aufsteigende und sanft fallende Glanz-Partikel (Funkenfontäne)
 * - Eine hochspringende, sich drehende 3D-Goldmünze
 * - Ein schwebender HTML-Badge (+XX Belohnung) ohne Emojis
 */
export default function HarvestParticleBurst({
  position,
  reward,
  onComplete,
}: HarvestParticleBurstProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const coinRef = useRef<THREE.Group>(null);
  const sparklesGroupRef = useRef<THREE.Group>(null);
  const startTimeRef = useRef<number | null>(null);

  const sparkles = useMemo<SparkleData[]>(() => {
    const list: SparkleData[] = [];
    const colors = ['#facc15', '#eab308', '#4ade80', '#86efac', '#fef08a'];
    for (let i = 0; i < 14; i++) {
      const noise = (n: number) => (Math.sin((i + 1) * n) + 1) / 2;
      const angle = (i / 14) * Math.PI * 2 + (noise(13) - 0.5) * 0.4;
      const speed = 0.8 + noise(7) * 0.9;
      const upward = 1.4 + noise(5) * 1.6;
      list.push({
        dir: [Math.cos(angle) * speed, upward, Math.sin(angle) * speed],
        speed,
        color: colors[i % colors.length],
        scale: 0.035 + noise(17) * 0.025,
      });
    }
    return list;
  }, []);

  useFrame(({ clock }) => {
    if (startTimeRef.current === null) {
      startTimeRef.current = clock.getElapsedTime();
    }
    const elapsed = clock.getElapsedTime() - startTimeRef.current;
    const duration = 1.15;

    if (elapsed >= duration) {
      onComplete?.();
      return;
    }

    const progress = Math.min(1, elapsed / duration);

    // 1. Bodenring dehnt sich aus und verblasst
    if (ringRef.current && ringMatRef.current) {
      const ringScale = 0.3 + progress * 2.2;
      ringRef.current.scale.set(ringScale, ringScale, 1);
      ringMatRef.current.opacity = Math.max(0, (1 - progress) * 0.85);
    }

    // 2. Münze springt nach oben und rotiert
    if (coinRef.current) {
      const jumpHeight = Math.sin(progress * Math.PI) * 1.35;
      coinRef.current.position.y = 0.2 + jumpHeight;
      coinRef.current.rotation.y = elapsed * 10;
      coinRef.current.rotation.z = Math.sin(elapsed * 6) * 0.2;
    }

    // 3. Glanzpartikel-Fontäne
    if (sparklesGroupRef.current) {
      const children = sparklesGroupRef.current.children as THREE.Mesh[];
      children.forEach((mesh, idx) => {
        const p = sparkles[idx];
        if (!p) return;
        const t = elapsed;
        const px = p.dir[0] * t;
        const py = p.dir[1] * t - 0.5 * 3.8 * t * t;
        const pz = p.dir[2] * t;
        mesh.position.set(px, Math.max(0.02, py), pz);

        const fade = Math.max(0, 1 - progress * 1.15);
        mesh.scale.setScalar(p.scale * fade);
      });
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Expanding ground ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.2, 0.32, 24]} />
        <meshBasicMaterial
          ref={ringMatRef}
          color="#facc15"
          transparent
          opacity={0.85}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Particle sparkles fountain */}
      <group ref={sparklesGroupRef} position={[0, 0.15, 0]}>
        {sparkles.map((sp, idx) => (
          <mesh key={idx} position={[0, 0, 0]}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color={sp.color} />
          </mesh>
        ))}
      </group>

      {/* Floating 3D Gold Coin with Html reward badge */}
      <group ref={coinRef} position={[0, 0.2, 0]}>
        <mesh castShadow position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.13, 0.13, 0.035, 14]} />
          <meshStandardMaterial
            color="#eab308"
            emissive="#ca8a04"
            emissiveIntensity={0.4}
            metalness={0.7}
            roughness={0.25}
          />
        </mesh>

        <Html position={[0, 0.38, 0]} center pointerEvents="none" distanceFactor={14}>
          <div style={{display:'flex',alignItems:'center',background:'#224339',color:'white',padding:6,borderRadius:8}}>
            <Coins className="w-3.5 h-3.5 text-warning shrink-0" />
            <span>+{reward}</span>
          </div>
        </Html>
      </group>
    </group>
  );
}
