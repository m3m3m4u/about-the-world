'use client';

import { FarmWindow, HipRoofTiles, RoofTiles } from './FarmCraftDetails3D';
import { BarnEntrance, BarnHayBales, BarnJoinery, BarnWeatherVane, FarmhouseJoinery, FarmStoneFooting } from './FirstFarmTrio3D';
import React, { useRef } from 'react';
import { WindmillCraft, WindmillSails } from './FarmWorkshopDetails3D';
import { MarketAwningCraft, MarketCraft } from './FarmGardenCraft3D';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FarmItemType } from '../core/types';

interface MajorBuildingProps {
  type: FarmItemType;
  isPreview?: boolean;
}

/**
 * 3D-Modelle für große Hofgebäude:
 * - Rote Holzscheune (building-barn)
 * - Bauernhaus mit Kamin (building-farmhouse)
 * - Windmühle mit Drehflügeln (building-windmill)
 * - Hofladen mit Theke (building-market)
 */
export default function MajorBuildings3D({ type, isPreview = false }: MajorBuildingProps) {
  const bladesRef = useRef<THREE.Group>(null);
  const smokeRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (isPreview) return;
    const t = clock.getElapsedTime();
    if (bladesRef.current) {
      bladesRef.current.rotation.z = -t * 0.95;
    }
    if (smokeRef.current) {
      smokeRef.current.children.forEach((child, i) => {
        const offset = (t * 0.6 + i * 0.35) % 1;
        child.position.y = 0.4 + offset * 0.3;
        const s = 0.05 + offset * 0.09;
        child.scale.set(s, s, s);
        (child as THREE.Mesh).rotation.y = t * 0.8 + i;
      });
    }
  });

  switch (type) {
    case 'building-barn':
      return (
        <group>
          {/* Feldstein-Fundamentsockel (2x2) */}
          <mesh receiveShadow position={[0, 0.06, 0]}>
            <boxGeometry args={[1.56, 0.12, 1.66]} />
            <FarmSurfaceMaterial surface="stone" color="#6b727a" roughness={0.92} />
          </mesh>
          <FarmStoneFooting width={1.56} depth={1.66} />
          {/* Hauptscheune in rotem Holzpaneel */}
          <mesh castShadow receiveShadow position={[0, 0.54, 0]}>
            <boxGeometry args={[1.48, 0.88, 1.58]} />
            <FarmSurfaceMaterial surface="wood" color="#a65443" roughness={0.82} />
          </mesh>
          {/* Weiße Eck-Zierleisten */}
          {[
            [-0.74, 0.54, -0.79],
            [0.74, 0.54, -0.79],
            [-0.74, 0.54, 0.79],
            [0.74, 0.54, 0.79],
          ].map(([cx, cy, cz], idx) => (
            <mesh key={idx} position={[cx, cy, cz]}>
              <boxGeometry args={[0.06, 0.88, 0.06]} />
              <meshStandardMaterial color="#f0ece1" roughness={0.7} />
            </mesh>
          ))}
          <BarnEntrance />
          <BarnJoinery />
          <BarnHayBales />
          {/* Rückseite (360°-Ansicht): Stall-Nebeneingang & Lüftungslamellen */}
          <group position={[0, 0.38, -0.8]} rotation={[0, Math.PI, 0]}>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.46, 0.58, 0.03]} />
              <FarmSurfaceMaterial surface="wood" color="#54231b" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.12, 0.02]}>
              <boxGeometry args={[0.38, 0.03, 0.02]} />
              <meshStandardMaterial color="#222" metalness={0.6} />
            </mesh>
            <mesh position={[0, -0.12, 0.02]}>
              <boxGeometry args={[0.38, 0.03, 0.02]} />
              <meshStandardMaterial color="#222" metalness={0.6} />
            </mesh>
          </group>
          {/* Rückseite oberes Heuboden-Lüftungsfenster mit Lamellen */}
          <group position={[0, 1.04, -0.82]}>
            <mesh>
              <boxGeometry args={[0.26, 0.24, 0.03]} />
              <FarmSurfaceMaterial surface="wood" color="#2b231d" roughness={0.9} />
            </mesh>
            {[-0.06, 0, 0.06].map((ly, lIdx) => (
              <mesh key={lIdx} position={[0, ly, 0.015]}>
                <boxGeometry args={[0.22, 0.025, 0.015]} />
                <meshStandardMaterial color="#edeae2" roughness={0.7} />
              </mesh>
            ))}
          </group>

          {/* Linke Seite (360°-Ansicht): Vordach mit Brennholzstapel & Arbeitsgeräten */}
          <group position={[-0.82, 0.32, 0]}>
            {/* Vordach */}
            <mesh castShadow position={[0, 0.32, 0]} rotation={[0, 0, -0.28]}>
              <boxGeometry args={[0.34, 0.04, 1.1]} />
              <FarmSurfaceMaterial surface="roof" color="#42342b" roughness={0.9} />
            </mesh>
            {[-0.45, 0.45].map((pz, pIdx) => (
              <mesh key={pIdx} castShadow position={[-0.12, 0.04, pz]}>
                <cylinderGeometry args={[0.025, 0.03, 0.6, 6]} />
                <FarmSurfaceMaterial surface="wood" color="#5a3d24" roughness={0.9} />
              </mesh>
            ))}
            {/* Aufgeschichtetes Kaminholz */}
            {[-0.26, 0, 0.26].map((hz, hIdx) => (
              <group key={hIdx} position={[-0.02, -0.12, hz]}>
                <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.048, 0.048, 0.22, 8]} />
                  <meshStandardMaterial color="#caa042" roughness={0.95} />
                </mesh>
                <mesh castShadow position={[0, 0.08, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.042, 0.042, 0.2, 8]} />
                  <meshStandardMaterial color="#b38734" roughness={0.95} />
                </mesh>
              </group>
            ))}
            {/* Angelehnte Mistgabel */}
            <mesh position={[-0.1, 0.08, 0.46]} rotation={[0.18, 0, 0.15]}>
              <cylinderGeometry args={[0.012, 0.012, 0.52, 6]} />
              <FarmSurfaceMaterial surface="wood" color="#85512b" roughness={0.8} />
            </mesh>
          </group>

          {[-0.38, 0.38].map(z => <FarmWindow key={z} position={[0.75, 0.54, z]}
            rotation={[0, Math.PI / 2, 0]} width={0.26} shutterColor="#854b3e" />)}

          {/* Zwei geneigte Dachflächen, geschlossene Dreiecksgiebel und Firstziegel. */}
          {[-1, 1].map(side => <group key={side}>
            <mesh castShadow receiveShadow position={[side * 0.43, 1.3, 0]} rotation={[0, 0, -side * 0.62]}>
              <boxGeometry args={[1.06, 0.055, 1.8]} />
              <FarmSurfaceMaterial surface="roof" color="#414b4f" roughness={0.85} />
            </mesh>
            <RoofTiles width={1.06} depth={1.8} color="#4d585d" position={[side * 0.43, 1.3, 0]} rotation={[0, 0, -side * 0.62]} />
            <mesh castShadow position={[side * 0.84, 1.0, 0]}>
              <boxGeometry args={[0.055, 0.07, 1.82]} />
              <meshStandardMaterial color="#f0ece1" roughness={0.7} />
            </mesh>
          </group>)}
          {[-0.797, 0.797].map(z => <mesh key={z} position={[0, 0.97, z]}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[new Float32Array([-0.74, 0, 0, 0.74, 0, 0, 0, 0.62, 0]), 3]} />
              <bufferAttribute attach="attributes-normal" args={[new Float32Array([0, 0, Math.sign(z), 0, 0, Math.sign(z), 0, 0, Math.sign(z)]), 3]} />
            </bufferGeometry>
            <meshStandardMaterial color="#965044" roughness={0.82} side={THREE.DoubleSide} />
          </mesh>)}
          {Array.from({ length: 12 }, (_, i) => <mesh key={`ridge-${i}`} castShadow position={[0, 1.61, -0.825 + i * 0.15]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.145, 8, 1, true, 0, Math.PI]} />
            <meshStandardMaterial color="#657276" roughness={0.8} side={THREE.DoubleSide} />
          </mesh>)}
          {/* Heuboden-Fenster mit Balken & Heuballen (Vorderseite) */}
          <group position={[0, 1.04, 0.82]}>
            <mesh>
              <boxGeometry args={[0.28, 0.26, 0.04]} />
              <FarmSurfaceMaterial surface="wood" color="#2b231d" roughness={0.9} />
            </mesh>
            <mesh castShadow position={[0, -0.04, 0.08]}>
              <boxGeometry args={[0.2, 0.14, 0.18]} />
              <meshStandardMaterial color="#caa042" roughness={0.9} />
            </mesh>
            <mesh castShadow position={[0, 0.22, 0.12]}>
              <boxGeometry args={[0.06, 0.06, 0.28]} />
              <FarmSurfaceMaterial surface="wood" color="#5a3d24" roughness={0.88} />
            </mesh>
          </group>
          {/* Dachreiter mit goldenem Wetterhahn */}
          <group position={[0, 1.78, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.22, 0.22, 0.22]} />
              <meshStandardMaterial color="#f0ece1" roughness={0.7} />
            </mesh>
            <mesh castShadow position={[0, 0.16, 0]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[0.18, 0.16, 4]} />
              <FarmSurfaceMaterial surface="roof" color="#42342b" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[0.01, 0.01, 0.14, 4]} />
              <meshStandardMaterial color="#cca23d" metalness={0.6} />
            </mesh>
            <BarnWeatherVane position={[0, 0.37, 0]} />
          </group>
        </group>
      );

    case 'building-farmhouse':
      return (
        <group>
          {/* Naturstein-Sockel (2x2) */}
          <mesh receiveShadow position={[0, 0.06, 0]}>
            <boxGeometry args={[1.52, 0.12, 1.42]} />
            <FarmSurfaceMaterial surface="stone" color="#737982" roughness={0.92} />
          </mesh>
          <FarmStoneFooting width={1.52} depth={1.42} />
          {/* Hauptgebäude */}
          <mesh castShadow receiveShadow position={[0, 0.52, 0]}>
            <boxGeometry args={[1.44, 0.82, 1.32]} />
            <FarmSurfaceMaterial surface="plaster" color="#eee0c7" roughness={0.85} />
          </mesh>
          {/* Eckbalken */}
          {[
            [-0.72, 0.52, -0.66],
            [0.72, 0.52, -0.66],
            [-0.72, 0.52, 0.66],
            [0.72, 0.52, 0.66],
          ].map(([cx, cy, cz], idx) => (
            <mesh key={idx} position={[cx, cy, cz]}>
              <boxGeometry args={[0.05, 0.82, 0.05]} />
              <FarmSurfaceMaterial surface="wood" color="#614227" roughness={0.88} />
            </mesh>
          ))}
          <FarmhouseJoinery />
          {/* Eingangs-Veranda */}
          <group position={[0, 0.08, 0.76]}>
            <mesh receiveShadow position={[0, 0.04, 0]}>
              <boxGeometry args={[1.2, 0.08, 0.34]} />
              <FarmSurfaceMaterial surface="wood" color="#7a5533" roughness={0.88} />
            </mesh>
            {[-0.52, 0.52].map((vx, idx) => (
              <mesh key={idx} castShadow position={[vx, 0.44, 0.12]}>
                <boxGeometry args={[0.06, 0.72, 0.06]} />
                <meshStandardMaterial color="#f0ece1" roughness={0.75} />
              </mesh>
            ))}
            <mesh castShadow position={[0, 0.82, 0.06]} rotation={[0.18, 0, 0]}>
              <boxGeometry args={[1.28, 0.05, 0.42]} />
              <FarmSurfaceMaterial surface="roof" color="#94503e" roughness={0.86} />
            </mesh>
            <RoofTiles width={1.28} depth={0.42} color="#a45b44" position={[0, 0.82, 0.06]} rotation={[0.18, 0, 0]} />
          </group>
          {/* Eingangstür mit Klinke & Wandlaterne */}
          <group position={[0, 0.36, 0.67]}>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.26, 0.54, 0.03]} />
              <FarmSurfaceMaterial surface="wood" color="#5c381e" roughness={0.8} />
            </mesh>
            <mesh position={[0.08, 0, 0.02]}>
              <sphereGeometry args={[0.018, 6, 6]} />
              <meshStandardMaterial color="#cca23d" metalness={0.7} />
            </mesh>
            <mesh position={[0.2, 0.16, 0.04]}>
              <boxGeometry args={[0.05, 0.08, 0.05]} />
              <meshStandardMaterial color="#fef08a" emissive="#ca8a04" emissiveIntensity={0.6} />
            </mesh>
          </group>
          {[-0.42, 0.42].map(x => <FarmWindow key={x} position={[x, 0.54, 0.675]} flowers />)}

          <FarmWindow position={[-0.735, 0.54, 0]} rotation={[0, -Math.PI / 2, 0]} />

          <FarmWindow position={[0.735, 0.54, -0.16]} rotation={[0, Math.PI / 2, 0]} width={0.29} flowers />

          {/* Dach-Fallrohr und rustikale Regentonne */}
          <group position={[0.74, 0.2, 0.44]}>
            <mesh castShadow position={[0, 0, 0]}>
              <cylinderGeometry args={[0.15, 0.13, 0.32, 10]} />
              <FarmSurfaceMaterial surface="wood" color="#5a3d24" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.153, 0.153, 0.02, 10]} />
              <meshStandardMaterial color="#333" metalness={0.7} />
            </mesh>
            <mesh position={[0, -0.08, 0]}>
              <cylinderGeometry args={[0.138, 0.138, 0.02, 10]} />
              <meshStandardMaterial color="#333" metalness={0.7} />
            </mesh>
            <mesh position={[0, 0.46, 0]}>
              <cylinderGeometry args={[0.016, 0.016, 0.62, 6]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.4} />
            </mesh>
          </group>

          {/* Rückseite (360°-Ansicht): Hintereingang, Küchenfenster & Gartenbank */}
          <group position={[0, 0.34, -0.67]}>
            {/* Hintertür mit Steinstufe */}
            <mesh position={[-0.26, -0.22, 0]}>
              <boxGeometry args={[0.34, 0.06, 0.16]} />
              <FarmSurfaceMaterial surface="stone" color="#686e75" roughness={0.92} />
            </mesh>
            <mesh position={[-0.26, 0.06, 0]}>
              <boxGeometry args={[0.24, 0.52, 0.03]} />
              <FarmSurfaceMaterial surface="wood" color="#4d2f19" roughness={0.8} />
            </mesh>
            <mesh position={[-0.4, 0.18, 0.03]}>
              <boxGeometry args={[0.04, 0.07, 0.04]} />
              <meshStandardMaterial color="#fef08a" emissive="#ca8a04" emissiveIntensity={0.5} />
            </mesh>
            {/* Großes Küchenfenster */}
            <group position={[0.26, 0.2, 0]}>
              <mesh>
                <boxGeometry args={[0.32, 0.28, 0.02]} />
                <meshStandardMaterial color="#88b5cc" roughness={0.3} metalness={0.2} />
              </mesh>
              <mesh position={[0, 0, 0.012]}>
                <boxGeometry args={[0.34, 0.02, 0.015]} />
                <meshStandardMaterial color="#ffffff" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0, 0.012]}>
                <boxGeometry args={[0.02, 0.3, 0.015]} />
                <meshStandardMaterial color="#ffffff" roughness={0.6} />
              </mesh>
            </group>
            {/* Holz-Gartenbank an der Rückwand */}
            <group position={[0.26, -0.16, -0.1]}>
              <mesh castShadow position={[0, 0, 0]}>
                <boxGeometry args={[0.46, 0.03, 0.14]} />
                <FarmSurfaceMaterial surface="wood" color="#6a4427" roughness={0.85} />
              </mesh>
              <mesh castShadow position={[0, 0.1, 0.06]}>
                <boxGeometry args={[0.46, 0.14, 0.025]} />
                <FarmSurfaceMaterial surface="wood" color="#6a4427" roughness={0.85} />
              </mesh>
              {[-0.2, 0.2].map((bx, bIdx) => (
                <mesh key={bIdx} position={[bx, -0.06, 0]}>
                  <boxGeometry args={[0.03, 0.12, 0.12]} />
                  <FarmSurfaceMaterial surface="wood" color="#422c1b" roughness={0.9} />
                </mesh>
              ))}
            </group>
          </group>

          {/* Umlaufende Traufe zwischen Putzfassade und Ziegeldach */}
          <mesh position={[0, 0.93, 0]} receiveShadow>
            <boxGeometry args={[1.61, 0.068, 1.61]} />
            <FarmSurfaceMaterial surface="wood" color="#704a34" roughness={0.87} />
          </mesh>
          {/* Spitzdach */}
          <mesh castShadow position={[0, 1.22, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[1.14, 0.64, 4]} />
            <FarmSurfaceMaterial surface="roof" color="#a44d35" roughness={0.78} />
          </mesh>
          <HipRoofTiles radius={1.14} height={0.64} color="#b25b40" position={[0, 1.22, 0]} rotationY={Math.PI / 4} />
          {/* Gemauerter Ziegel-Kamin mit Kaminhut & sanftem Rauch */}
          <group position={[0.42, 1.28, -0.3]}>
            <mesh castShadow>
              <boxGeometry args={[0.2, 0.52, 0.2]} />
              <FarmSurfaceMaterial surface="stone" color="#6e3c32" roughness={0.9} />
            </mesh>
            <mesh castShadow position={[0, 0.28, 0]}>
              <boxGeometry args={[0.24, 0.04, 0.24]} />
              <meshStandardMaterial color="#4a423e" roughness={0.9} />
            </mesh>
            {[-0.04, 0.04].map((tx, idx) => (
              <mesh key={idx} position={[tx, 0.33, 0]}>
                <cylinderGeometry args={[0.03, 0.035, 0.08, 8]} />
                <FarmSurfaceMaterial surface="stone" color="#8f4a38" roughness={0.85} />
              </mesh>
            ))}
            <group ref={smokeRef}>
              {[0, 1, 2].map((i) => (
                <mesh key={i} position={[0, 0.4 + i * 0.1, 0]}>
                  <dodecahedronGeometry args={[0.06, 0]} />
                  <meshStandardMaterial
                    color="#e2e8f0"
                    transparent
                    opacity={0.35}
                    roughness={0.9}
                  />
                </mesh>
              ))}
            </group>
          </group>
        </group>
      );

    case 'building-windmill':
      return (
        <group>
          {/* Sockel (2x2) */}
          <mesh receiveShadow position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.76, 0.82, 0.12, 8]} />
            <FarmSurfaceMaterial surface="stone" color="#686e75" roughness={0.92} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0.88, 0]}>
            <cylinderGeometry args={[0.46, 0.68, 1.56, 8]} />
            <FarmSurfaceMaterial surface="plaster" color="#d4ccbc" roughness={0.85} />
          </mesh>
          <WindmillCraft />
          <mesh position={[0.22, 0.12, -0.74]}><boxGeometry args={[0.3, 0.04, 0.24]} /><FarmSurfaceMaterial surface="wood" color="#78532f" roughness={0.9} /></mesh>

          {/* Galerie-Balkon */}
          <group position={[0, 1.05, 0]}>
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.78, 0.78, 0.05, 12]} />
              <FarmSurfaceMaterial surface="wood" color="#6a4525" roughness={0.88} />
            </mesh>
            {Array.from({ length: 8 }).map((_, idx) => {
              const ang = (idx / 8) * Math.PI * 2;
              return (
                <mesh
                  key={idx}
                  castShadow
                  position={[Math.cos(ang) * 0.74, 0.14, Math.sin(ang) * 0.74]}
                >
                  <boxGeometry args={[0.04, 0.24, 0.04]} />
                  <FarmSurfaceMaterial surface="wood" color="#55361d" roughness={0.88} />
                </mesh>
              );
            })}
          </group>
          {/* Vordertür */}
          <mesh position={[0, 0.32, 0.64]}>
            <boxGeometry args={[0.28, 0.54, 0.08]} />
            <FarmSurfaceMaterial surface="wood" color="#5a371c" roughness={0.8} />
          </mesh>
          {/* Haubendach */}
          <mesh castShadow position={[0, 1.82, 0]}>
            <coneGeometry args={[0.56, 0.48, 8]} />
            <FarmSurfaceMaterial surface="roof" color="#586e67" roughness={0.78} />
          </mesh>

          {/* Rückseite Kappe: Windrose / Fantail (dreht die Kappe automatisch) */}
          <group position={[0, 1.72, -0.56]}>
            <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 4, 0, 0]}>
              <boxGeometry args={[0.04, 0.36, 0.04]} />
              <FarmSurfaceMaterial surface="wood" color="#452a16" roughness={0.85} />
            </mesh>
            {/* 6-blättriges kleines Holzrad */}
            <group position={[0, -0.06, -0.08]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 0.04, 8]} />
                <meshStandardMaterial color="#626b5d" roughness={0.75} />
              </mesh>
              {[0, Math.PI / 3, (2 * Math.PI) / 3].map((fang, fIdx) => (
                <mesh key={fIdx} rotation={[0, 0, fang]}>
                  <boxGeometry args={[0.025, 0.28, 0.015]} />
                  <FarmSurfaceMaterial surface="roof" color="#884132" roughness={0.8} />
                </mesh>
              ))}
            </group>
          </group>

          {/* Drehbares Flügelkreuz (Vorderseite) */}
          <group ref={bladesRef} position={[0, 1.54, 0.87]}>
            <mesh position={[0, 0, -0.2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.08, 0.08, 0.6, 10]} />
              <FarmSurfaceMaterial surface="wood" color="#3a2717" roughness={0.8} />
            </mesh>
            <WindmillSails />
          </group>
        </group>
      );

    case 'building-market':
      return (
        <group>
          {/* Holzpodest (2x2) */}
          <mesh receiveShadow position={[0, 0.05, 0]}>
            <boxGeometry args={[1.72, 0.1, 1.72]} />
            <FarmSurfaceMaterial surface="wood" color="#7a5839" roughness={0.88} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0.52, -0.28]}>
            <boxGeometry args={[1.48, 0.84, 0.92]} />
            <FarmSurfaceMaterial surface="wood" color="#c2935e" roughness={0.82} />
          </mesh>

          {/* Linke Seite (360°-Ansicht): Schmiedeeisernes Nasenschild */}
          <group position={[-0.75, 0.78, -0.28]}>
            <mesh position={[-0.1, 0, 0]}>
              <boxGeometry args={[0.18, 0.03, 0.03]} />
              <meshStandardMaterial color="#222" metalness={0.7} />
            </mesh>
            <mesh position={[-0.18, -0.1, 0]}>
              <boxGeometry args={[0.03, 0.16, 0.24]} />
              <FarmSurfaceMaterial surface="wood" color="#54371e" roughness={0.85} />
            </mesh>
            <mesh position={[-0.2, -0.1, 0]}>
              <boxGeometry args={[0.005, 0.12, 0.2]} />
              <meshStandardMaterial color="#fef08a" roughness={0.7} />
            </mesh>
          </group>

          <MarketCraft />

          <group position={[0.72, 0.18, 0.1]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.08, 0.09, 0.22, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.65} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.13, 0]}>
              <cylinderGeometry args={[0.05, 0.05, 0.04, 10]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.7} />
            </mesh>
          </group>

          {/* Rückseite (360°-Ansicht): Lieferantentür & Holzfässer */}
          <group position={[0, 0.38, -0.75]}>
            {/* Liefereingangstür mit Treppenstufe */}
            <mesh position={[-0.25, -0.24, 0]}>
              <boxGeometry args={[0.36, 0.08, 0.14]} />
              <FarmSurfaceMaterial surface="stone" color="#686e75" roughness={0.92} />
            </mesh>
            <mesh position={[-0.25, 0.08, 0]}>
              <boxGeometry args={[0.28, 0.56, 0.03]} />
              <FarmSurfaceMaterial surface="wood" color="#54371e" roughness={0.8} />
            </mesh>
            {/* Zwei Weinfässer / Mostfässer an der Rückwand */}
            <group position={[0.3, -0.06, 0]}>
              <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.14, 0.14, 0.28, 10]} />
                <FarmSurfaceMaterial surface="wood" color="#6a4427" roughness={0.88} />
              </mesh>
              <mesh position={[0, 0, 0.142]}>
                <cylinderGeometry args={[0.02, 0.02, 0.04, 6]} />
                <meshStandardMaterial color="#b45309" metalness={0.6} />
              </mesh>
            </group>
          </group>

          {/* Theke (Vorderseite) */}
          <mesh castShadow receiveShadow position={[0, 0.32, 0.45]}>
            <boxGeometry args={[1.44, 0.44, 0.32]} />
            <FarmSurfaceMaterial surface="wood" color="#8f6339" roughness={0.85} />
          </mesh>
          {/* Kreidetafel */}
          <group position={[-0.7, 0.28, 0.675]} rotation={[0, 0.35, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.22, 0.36, 0.03]} />
              <FarmSurfaceMaterial surface="wood" color="#6a4928" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.02, 0.02]}>
              <boxGeometry args={[0.18, 0.28, 0.01]} />
              <meshStandardMaterial color="#1e293b" roughness={0.95} />
            </mesh>
          </group>
          {/* Eierkorb */}
          <mesh castShadow position={[0.65, 0.2, 0.7]}>
            <cylinderGeometry args={[0.1, 0.08, 0.14, 8]} />
            <FarmSurfaceMaterial surface="wood" color="#8f6b40" roughness={0.9} />
          </mesh>
          {/* Die Stoffmarkise sitzt vor der Dachtraufe, statt sie zu schneiden. */}
          <group position={[0, 0.95, 0.45]} rotation={[0.25, 0, 0]}>
            <MarketAwningCraft />
          </group>
          {/* Das flache Walmdach endet hinter der Markise. */}
          <group position={[0, 1.155, -0.304]} scale={[1, 1, 0.68]}>
            <mesh castShadow rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[1.13, 0.42, 4]} />
              <FarmSurfaceMaterial surface="roof" color="#46565e" roughness={0.8} />
            </mesh>
            <HipRoofTiles radius={1.13} height={0.42} color="#54636b" position={[0, 0, 0]} />
          </group>
          <group position={[0, 1.42, -0.28]}>
            <mesh position={[0, 0.14, 0]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[0.14, 0.14, 4]} />
              <FarmSurfaceMaterial surface="roof" color="#46565e" roughness={0.8} />
            </mesh>
          </group>
        </group>
      );

    default:
      return null;
  }
}
