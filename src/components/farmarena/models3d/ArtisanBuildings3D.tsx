'use client';

import { DoorHardware, GrainSack, HipRoofTiles, RoofTiles, WoodGable } from './FarmCraftDetails3D';
import React from 'react';
import { FeedMillCraft, WaterTowerCraft } from './FarmSupplyDetails3D';
import { BakeryCraft, CideryCraft, DairyCraft } from './FarmFoodCraft3D';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';
import { FarmItemType } from '../core/types';

interface ArtisanBuildings3DProps {
  type: FarmItemType;
  isPreview?: boolean;
}

/**
 * 3D-Modelle für handwerkliche Veredelungs- & Versorgungsgebäude:
 * - Historischer Wasserturm (building-watertower, 1x1)
 * - Hof-Bäckerei mit Steinbackofen (building-bakery, 2x1)
 * - Apfel-Mosterei & Kelter (building-cidery, 2x1)
 * - Hof-Käserei & Reifekeller (building-dairy, 2x2)
 */
export default function ArtisanBuildings3D({ type }: ArtisanBuildings3DProps) {
  switch (type) {
    // ==========================================
    // 1. HISTORISCHER WASSERTURM (1x1)
    // ==========================================
    case 'building-watertower':
      return (
        <group>
          {/* Runde Pflasterstein-Basis */}
          <mesh receiveShadow position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.46, 0.50, 0.04, 12]} />
            <FarmSurfaceMaterial surface="stone" color="#64748b" roughness={0.92} />
          </mesh>

          {/* 4 Stützbeine des Holzgerüsts */}
          {[
            [-0.24, -0.24],
            [0.24, -0.24],
            [-0.24, 0.24],
            [0.24, 0.24],
          ].map(([px, pz], idx) => (
            <mesh key={idx} castShadow position={[px, 0.52, pz]}>
              <boxGeometry args={[0.05, 1.0, 0.05]} />
              <FarmSurfaceMaterial surface="wood" color="#451a03" roughness={0.88} />
            </mesh>
          ))}

          <WaterTowerCraft />

          {/* Wasser-Zulaufrohr (mittig) */}
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.96, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.4} />
          </mesh>
          {/* Plattform unter dem Tank mit 360° Geländer */}
          <group position={[0, 1.04, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.46, 0.46, 0.05, 16]} />
              <FarmSurfaceMaterial surface="wood" color="#78350f" roughness={0.85} />
            </mesh>
            {/* Rundum-Sicherheitsgeländer */}
            {Array.from({ length: 8 }).map((_, idx) => {
              if (idx === 6) return null; // Access gap at the ladder.
              const ang = (idx / 8) * Math.PI * 2;
              return (
                <mesh
                  key={`post-${idx}`}
                  position={[Math.cos(ang) * 0.44, 0.12, Math.sin(ang) * 0.44]}
                >
                  <cylinderGeometry args={[0.01, 0.01, 0.22, 6]} />
                  <meshStandardMaterial color="#555952" metalness={0.7} />
                </mesh>
              );
            })}
          </group>

          {/* Zylindrischer Holzfass-Wassertank */}
          <mesh castShadow position={[0, 1.36, 0]}>
            <cylinderGeometry args={[0.36, 0.36, 0.58, 32]} />
            <FarmSurfaceMaterial surface="wood" color="#825b42" roughness={0.82} />
          </mesh>
          {/* Eiserne Tank-Spannbänder */}
          {[-0.18, 0.0, 0.18].map((y, idx) => (
            <mesh key={`band-${idx}`} position={[0, 1.36 + y, 0]}>
              <cylinderGeometry args={[0.375, 0.375, 0.025, 16]} />
              <meshStandardMaterial color="#465550" metalness={0.65} roughness={0.47} />
            </mesh>
          ))}
          {/* Kegelförmiges Kupferdach */}
          <mesh castShadow position={[0, 1.80, 0]}>
            <coneGeometry args={[0.44, 0.32, 14]} />
            <FarmSurfaceMaterial surface="metal" color="#668c83" metalness={0.34} roughness={0.58} />
          </mesh>
          {/* Turmspitze / Wetterfahne */}
          <mesh position={[0, 2.02, 0]}>
            <cylinderGeometry args={[0.008, 0.012, 0.14, 4]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      );

    // ==========================================
    // 2. HOF-BÄCKEREI MIT STEINBACKOFEN (2x1)
    // ==========================================
    case 'building-bakery':
      return (
        <group>
          {/* Fundamentplatte */}
          <mesh receiveShadow position={[0, 0.03, 0]}>
            <boxGeometry args={[1.88, 0.06, 0.92]} />
            <FarmSurfaceMaterial surface="stone" color="#57534e" roughness={0.92} />
          </mesh>

          {/* Hauptgebäude (Fachwerk / Putz) */}
          <mesh castShadow receiveShadow position={[-0.26, 0.45, 0]}>
            <boxGeometry args={[1.18, 0.78, 0.82]} />
            <FarmSurfaceMaterial surface="plaster" color="#f5f5f4" roughness={0.88} />
          </mesh>
          {/* Rustikale Holzbalken-Ecken */}
          {[-0.84, 0.32].map((x, idx) => (
            <mesh key={`corner-${idx}`} castShadow position={[x, 0.45, 0]}>
              <boxGeometry args={[0.06, 0.79, 0.84]} />
              <FarmSurfaceMaterial surface="wood" color="#451a03" roughness={0.85} />
            </mesh>
          ))}

          <BakeryCraft />

          {/* Gemauerter Steinbackofen (rechter Anbau) */}
          <group position={[0.55, 0.35, 0]}>
            <mesh castShadow position={[0, 0, 0]}>
              <cylinderGeometry args={[0.34, 0.38, 0.58, 12]} />
              <FarmSurfaceMaterial surface="stone" color="#9b624c" roughness={0.94} />
            </mesh>
            {/* Ofen-Wölbung oben */}
            <mesh castShadow position={[0, 0.28, 0]}>
              <sphereGeometry args={[0.33, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <FarmSurfaceMaterial surface="stone" color="#a96b50" roughness={0.94} />
            </mesh>
          </group>

          {/* Backsteinschornstein mit Rauchhaube */}
          <mesh castShadow position={[0.42, 0.96, -0.15]}>
            <boxGeometry args={[0.18, 0.72, 0.18]} />
            <FarmSurfaceMaterial surface="stone" color="#985044" roughness={0.82} />
          </mesh>
          <mesh castShadow position={[0.42, 1.34, -0.15]}>
            <boxGeometry args={[0.24, 0.05, 0.24]} />
            <meshStandardMaterial color="#44403c" roughness={0.9} />
          </mesh>

          {/* Holzstapel für den Ofen an der Wand */}
          <group position={[-0.82, 0.20, 0.22]}>
            {[0, 0.08, 0.16].map((y, idx) => (
              <mesh key={`wood-${idx}`} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.035, 0.035, 0.22, 6]} />
                <FarmSurfaceMaterial surface="wood" color="#78350f" roughness={0.85} />
              </mesh>
            ))}
          </group>

          {/* Schaufenster & Bäckertür vorne */}
          <mesh position={[-0.42, 0.32, 0.42]}>
            <boxGeometry args={[0.24, 0.44, 0.03]} />
            <FarmSurfaceMaterial surface="wood" color="#5c290a" roughness={0.8} />
          </mesh>

          {/* Rückseite (360°-Ansicht): Backstuben-Hintertür & Mehllagerfenster */}
          <group position={[-0.26, 0.38, -0.42]}>
            <mesh position={[-0.24, -0.06, 0]}>
              <boxGeometry args={[0.26, 0.52, 0.03]} />
              <FarmSurfaceMaterial surface="wood" color="#451a03" roughness={0.8} />
            </mesh>
            <mesh position={[0.2, 0.08, 0]}>
              <boxGeometry args={[0.24, 0.22, 0.02]} />
              <meshStandardMaterial color="#3e443e" roughness={0.9} />
            </mesh>
            <mesh position={[0.2, 0.08, 0.015]}>
              <boxGeometry args={[0.26, 0.02, 0.015]} />
              <FarmSurfaceMaterial surface="stone" color="#78716c" roughness={0.9} />
            </mesh>
          </group>

          {/* Linke Seite (360°-Ansicht): Holz-Brotschieber an der Wand angelehnt */}
          <group position={[-0.86, 0.42, -0.1]}>
            <mesh position={[0, 0, 0]} rotation={[0.18, 0, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.64, 6]} />
              <meshStandardMaterial color="#b45309" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.28, 0.05]} rotation={[0.18, 0, 0]}>
              <boxGeometry args={[0.12, 0.16, 0.015]} />
              <meshStandardMaterial color="#b45309" roughness={0.8} />
            </mesh>
          </group>

          {/* Frische Brotleibe auf dem Tresen vor dem Fenster */}
          <mesh castShadow position={[-0.04, 0.28, 0.475]}>
            <boxGeometry args={[0.36, 0.06, 0.17]} />
            <FarmSurfaceMaterial surface="wood" color="#466560" roughness={0.8} />
          </mesh>

        </group>
      );

    // ==========================================
    // 3. APFEL-MOSTEREI & KELTER (2x1)
    // ==========================================
    case 'building-cidery':
      return (
        <group>
          {/* Eichenbohlen-Plattform */}
          <mesh receiveShadow position={[0, 0.03, 0]}>
            <boxGeometry args={[1.88, 0.06, 0.92]} />
            <FarmSurfaceMaterial surface="wood" color="#713f12" roughness={0.88} />
          </mesh>

          {/* 4 Eckpfosten des Holzunterstands */}
          {[
            [-0.86, -0.38],
            [0.86, -0.38],
            [-0.86, 0.38],
            [0.86, 0.38],
          ].map(([px, pz], idx) => (
            <mesh key={`post-${idx}`} castShadow position={[px, 0.52, pz]}>
              <boxGeometry args={[0.07, 0.96, 0.07]} />
              <FarmSurfaceMaterial surface="wood" color="#451a03" roughness={0.85} />
            </mesh>
          ))}

          {/* Rückseite (360°-Ansicht): Holzbohlen-Rückwand mit angelehntem Obstpflückkorb */}
          <mesh position={[0, 0.54, -0.42]}>
            <boxGeometry args={[1.72, 0.92, 0.04]} />
            <FarmSurfaceMaterial surface="wood" color="#5c290a" roughness={0.88} />
          </mesh>
          <CideryCraft />

          {/* Schindelsatteldach mit holzverkleideten Giebeln */}
          {[-1, 1].map(side => (
            <group key={side}>
              <group position={[0, 1.116, side * 0.258]} rotation={[side * 0.42, 0, 0]}>
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[1.96, 0.058, 0.566]} />
                  <FarmSurfaceMaterial surface="roof" color="#655744" roughness={0.86} />
                </mesh>
              </group>
              <RoofTiles width={1.96} depth={0.566} color="#77674e" position={[0, 1.116, side * 0.258]} rotation={[side * 0.42, 0, 0]} />
              <WoodGable position={[side * 0.89, 0.995, 0]} rotationY={side * Math.PI / 2} width={0.98} height={0.23} color="#896447" />
            </group>
          ))}

        </group>
      );

    // ==========================================
    // 4. HOF-KÄSEREI & MOLKEREI (2x2)
    // ==========================================
    case 'building-dairy':
      return (
        <group>
          {/* Heller Naturstein-Sockel */}
          <mesh receiveShadow position={[0, 0.06, 0]}>
            <boxGeometry args={[1.92, 0.12, 1.92]} />
            <FarmSurfaceMaterial surface="stone" color="#64748b" roughness={0.92} />
          </mesh>

          {/* Weiß verputztes Erdgeschoss */}
          <mesh castShadow receiveShadow position={[0, 0.52, 0]}>
            <boxGeometry args={[1.72, 0.80, 1.72]} />
            <FarmSurfaceMaterial surface="plaster" color="#f8fafc" roughness={0.86} />
          </mesh>

          {/* Linke Seite (360°-Ansicht): Keller-Lüftungsschächte mit Gittern & OG-Fenster */}
          <group position={[-0.87, 0.26, 0]} rotation={[0, -Math.PI / 2, 0]}>
            {[-0.4, 0.4].map((vx, idx) => (
              <group key={`vent-${idx}`} position={[vx, 0, 0]}>
                <mesh>
                  <boxGeometry args={[0.24, 0.16, 0.02]} />
                  <meshStandardMaterial color="#3e443e" roughness={0.9} />
                </mesh>
                <mesh position={[0, 0, 0.015]}>
                  <boxGeometry args={[0.26, 0.02, 0.015]} />
                  <meshStandardMaterial color="#475569" metalness={0.7} />
                </mesh>
              </group>
            ))}
          </group>

          {/* Rechte Seite (360°-Ansicht): Milchanlieferung mit Holzpodest & Milchkannen */}
          <group position={[0.95, 0.22, 0]} rotation={[0, Math.PI / 2, 0]}>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.62, 0.16, 0.28]} />
              <FarmSurfaceMaterial surface="stone" color="#64748b" roughness={0.9} />
            </mesh>
            {[-0.16, 0.16].map((mx, idx) => (
              <mesh key={`can-${idx}`} position={[mx, 0.18, 0]}>
                <cylinderGeometry args={[0.045, 0.05, 0.18, 8]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.35} />
              </mesh>
            ))}
          </group>

          {/* Rückseite (360°-Ansicht): Natursteinkamin & Standbutterfass */}
          <group position={[0, 0.52, -0.87]}>
            <mesh castShadow position={[-0.42, 0.42, 0]}>
              <boxGeometry args={[0.22, 0.94, 0.16]} />
              <FarmSurfaceMaterial surface="stone" color="#57534e" roughness={0.92} />
            </mesh>
            {/* Butterfass mit Stoßel */}
            <group position={[0.38, -0.22, -0.12]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.09, 0.12, 0.32, 10]} />
                <FarmSurfaceMaterial surface="wood" color="#92400e" roughness={0.88} />
              </mesh>
              <mesh position={[0, 0.24, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.24, 6]} />
                <FarmSurfaceMaterial surface="wood" color="#78350f" roughness={0.8} />
              </mesh>
            </group>
          </group>

          {/* Obergeschoss aus rustikalem Holz */}
          <mesh castShadow position={[0, 1.10, 0]}>
            <boxGeometry args={[1.82, 0.44, 1.82]} />
            <FarmSurfaceMaterial surface="wood" color="#78350f" roughness={0.85} />
          </mesh>

          {/* Großes Alpen-Satteldach mit Schiefer / dunklen Schindeln */}
          <mesh castShadow position={[0, 1.7, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[1.36, 0.76, 4]} />
            <FarmSurfaceMaterial surface="roof" color="#555952" roughness={0.78} />
          </mesh>
          <HipRoofTiles radius={1.36} height={0.76} color="#555952" position={[0, 1.7, 0]} rotationY={Math.PI / 4} />

          {/* Glockentürmchen auf dem Dachfirst */}
          <DairyCraft />
          <mesh castShadow position={[0, 2.39, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.18, 0.22, 4]} />
            <meshStandardMaterial color="#958364" metalness={0.3} roughness={0.65} />
          </mesh>

          {/* Überdachte Veranda vorne */}
          <mesh castShadow position={[0, 0.42, 0.96]}>
            <boxGeometry args={[1.44, 0.06, 0.32]} />
            <FarmSurfaceMaterial surface="wood" color="#78350f" roughness={0.85} />
          </mesh>
          {[-0.64, 0.64].map((px, idx) => (
            <mesh key={`porch-post-${idx}`} castShadow position={[px, 0.66, 1.08]}>
              <boxGeometry args={[0.06, 0.54, 0.06]} />
              <FarmSurfaceMaterial surface="wood" color="#451a03" roughness={0.85} />
            </mesh>
          ))}
          {/* Vordach über der Veranda */}
          <mesh castShadow position={[0, 0.94, 1.06]}>
            <boxGeometry args={[1.56, 0.06, 0.38]} />
            <FarmSurfaceMaterial surface="roof" color="#536d85" roughness={0.78} />
          </mesh>
          <RoofTiles width={1.56} depth={0.38} color="#62819a" position={[0, 0.94, 1.06]} />

          {/* Eingangstür & Sprossenfenster */}
          <mesh position={[0, 0.62, 0.88]}>
            <boxGeometry args={[0.28, 0.34, 0.03]} />
            <FarmSurfaceMaterial surface="wood" color="#5c290a" roughness={0.8} />
          </mesh>

        </group>
      );

    // ==========================================
    // 5. HOF-FUTTERMÜHLE (building-feedmill, 2x1)
    // ==========================================
    case 'building-feedmill':
      return (
        <group>
          {/* Bruchstein-Fundament */}
          <mesh castShadow receiveShadow position={[0, 0.08, 0]}>
            <boxGeometry args={[1.88, 0.16, 0.94]} />
            <FarmSurfaceMaterial surface="stone" color="#475569" roughness={0.92} />
          </mesh>

          {/* Mühlengebäude Holzbaukörper (2x1) */}
          <mesh castShadow receiveShadow position={[0, 0.58, 0]}>
            <boxGeometry args={[1.8, 0.86, 0.86]} />
            <FarmSurfaceMaterial surface="wood" color="#896d4e" roughness={0.84} />
          </mesh>

          {/* Dunkle Fachwerkbalken an den Wänden */}
          {[-0.88, 0, 0.88].map((bx, idx) => (
            <mesh key={`beam-${idx}`} position={[bx, 0.58, 0.44]}>
              <boxGeometry args={[0.05, 0.88, 0.02]} />
              <FarmSurfaceMaterial surface="wood" color="#451a03" roughness={0.9} />
            </mesh>
          ))}

          {/* Steiles Giebeldach mit Schindeln */}
          <mesh castShadow position={[0, 1.18, -0.24]} rotation={[-0.6, 0, 0]}>
            <boxGeometry args={[1.92, 0.06, 0.6]} />
            <FarmSurfaceMaterial surface="roof" color="#555952" roughness={0.75} />
          </mesh>
          <RoofTiles width={1.92} depth={0.6} color="#555952" position={[0, 1.18, -0.24]} rotation={[-0.6, 0, 0]} />
          <mesh castShadow position={[0, 1.18, 0.24]} rotation={[0.6, 0, 0]}>
            <boxGeometry args={[1.92, 0.06, 0.6]} />
            <FarmSurfaceMaterial surface="roof" color="#555952" roughness={0.75} />
          </mesh>
          <RoofTiles width={1.92} depth={0.6} color="#555952" position={[0, 1.18, 0.24]} rotation={[0.6, 0, 0]} />
          {/* Dachfirst */}
          <mesh position={[0, 1.36, 0]}>
            <boxGeometry args={[1.94, 0.05, 0.08]} />
            <FarmSurfaceMaterial surface="roof" color="#3e443e" roughness={0.8} />
          </mesh>

          <FeedMillCraft />

          {/* Mehlschütte & Jute-Futtersäcke vor der Mühle */}
          <group position={[0.42, 0.16, 0.54]}>
            {/* 3 aufgestapelte Kornsäcke */}
            {[
              [-0.14, 0.12, 0],
              [0.12, 0.12, 0],
              [0, 0.24, 0],
            ].map(([sx, sy, sz], idx) => (
              <GrainSack key={`sack-${idx}`} position={[sx, sy, sz]} />
            ))}
          </group>

          {/* Eingangstür mit Eisenbeschlag */}
          <group position={[-0.25, 0.52, 0.44]}>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.34, 0.68, 0.02]} />
              <FarmSurfaceMaterial surface="wood" color="#3b1d07" roughness={0.85} />
            </mesh>
            <mesh position={[0.1, 0, 0.02]}>
              <sphereGeometry args={[0.02, 6, 6]} />
              <meshStandardMaterial color="#ca8a04" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>

          {/* Mühlen-Laterne */}
          <DoorHardware width={0.29} height={0.62} position={[-0.25, 0.52, 0.466]} />
          <group position={[-0.48, 0.76, 0.46]}>
            <mesh>
              <boxGeometry args={[0.05, 0.09, 0.05]} />
              <meshStandardMaterial color="#18181b" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0, 0.02]}>
              <sphereGeometry args={[0.02, 6, 6]} />
              <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={0.8} roughness={0.2} />
            </mesh>
          </group>
        </group>
      );

    default:
      return null;
  }
}
