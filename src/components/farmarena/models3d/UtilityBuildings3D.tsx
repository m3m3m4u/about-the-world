'use client';

import { HipRoofTiles, SiloDetails } from './FarmCraftDetails3D';
import { WellHoist, WellMasonry, WellWeathering } from './FirstFarmTrio3D';
import { SiloCraft } from './FarmSupplyDetails3D';
import { GreenhouseCraft, TractorCraft, TractorShedCraft } from './FarmWorkshopDetails3D';
import React from 'react';
import { DoubleSide } from 'three';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';
import { FarmItemType } from '../core/types';

interface UtilityBuildingProps {
  type: FarmItemType;
  isPreview?: boolean;
}

/**
 * 3D-Modelle für Hof-Nutzgebäude:
 * - Brunnen (building-well)
 * - Getreidesilo (building-silo)
 * - Traktorschuppen (building-tractor)
 * - Gewächshaus (building-greenhouse)
 */
export default function UtilityBuildings3D({ type }: UtilityBuildingProps) {
  switch (type) {
    case 'building-well':
      return (
        <group>
          {/* Pflaster-Fundament */}
          <mesh receiveShadow position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.48, 0.52, 0.04, 12]} />
            <FarmSurfaceMaterial surface="stone" color="#6f757d" roughness={0.92} />
          </mesh>
          {/* Dunkler Mörtelkern hinter einzeln gesetzten, versetzten Steinblöcken. */}
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.333, 0.333, 0.36, 12, 1, true]} />
            <meshStandardMaterial color="#596057" roughness={1} />
          </mesh>
          <WellMasonry />
          <WellWeathering />
          <mesh position={[0, 0.235, 0]}>
            <cylinderGeometry args={[0.27, 0.27, 0.39, 12, 1, true]} />
            <meshStandardMaterial color="#4b565e" roughness={1} side={DoubleSide} />
          </mesh>
          {/* A single opaque surface stays below the rim without depth/sorting conflicts. */}
          <mesh name="well-water" position={[0, 0.34, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.269, 24]} />
            <meshStandardMaterial color="#427f8b" roughness={0.34} metalness={0.06} />
          </mesh>
          {/* Zwei hölzerne Stützpfosten mit Zapfen */}
          {[-0.26, 0.26].map((px, idx) => (
            <group key={idx} position={[px, 0.54, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.06, 0.44, 0.06]} />
                <FarmSurfaceMaterial surface="wood" color="#5e3e23" roughness={0.88} />
              </mesh>
              {/* Kopfwinkel-Strebe */}
              <mesh
                castShadow
                position={[px > 0 ? -0.06 : 0.06, 0.18, 0]}
                rotation={[0, 0, px > 0 ? 0.6 : -0.6]}
              >
                <boxGeometry args={[0.12, 0.04, 0.04]} />
                <FarmSurfaceMaterial surface="wood" color="#5e3e23" roughness={0.88} />
              </mesh>
            </group>
          ))}
          {/* Holzwelle / Seiltrommel */}
          <mesh position={[0, 0.66, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.045, 0.045, 0.48, 8]} />
            <FarmSurfaceMaterial surface="wood" color="#805934" roughness={0.85} />
          </mesh>
          <WellHoist />
          {/* Eiserne Kurbel mit Holzgriff */}
          <group position={[0.29, 0.66, 0]}>
            <mesh position={[0.04, 0, 0]}>
              <boxGeometry args={[0.08, 0.02, 0.02]} />
              <meshStandardMaterial color="#333" metalness={0.6} />
            </mesh>
            <mesh position={[0.08, -0.06, 0]}>
              <boxGeometry args={[0.02, 0.12, 0.02]} />
              <meshStandardMaterial color="#333" metalness={0.6} />
            </mesh>
            <mesh position={[0.12, -0.11, 0]}>
              <boxGeometry args={[0.06, 0.03, 0.03]} />
              <FarmSurfaceMaterial surface="wood" color="#7a522f" roughness={0.8} />
            </mesh>
          </group>
          {/* Spitzes Schindeldach mit First */}
          <mesh castShadow position={[0, 0.92, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.46, 0.32, 4]} />
            <FarmSurfaceMaterial surface="roof" color="#6e4d3e" roughness={0.85} />
          </mesh>
          <HipRoofTiles radius={0.46} height={0.32} color="#9b664a" position={[0, 0.92, 0]} rotationY={Math.PI / 4} />
          <mesh castShadow position={[0, 1.09, 0]}>
            <coneGeometry args={[0.06, 0.12, 4]} />
            <FarmSurfaceMaterial surface="roof" color="#5e3e23" roughness={0.8} />
          </mesh>

          {/* Steintrog neben dem Brunnen (360°-Detail) */}
          <group position={[0.42, 0.12, 0.2]}>
            <mesh castShadow position={[0, -0.06, 0]}>
              <boxGeometry args={[0.24, 0.04, 0.36]} />
              <FarmSurfaceMaterial surface="stone" color="#898b7d" roughness={0.92} />
            </mesh>
            {[-1, 1].map(side => <group key={side}>
              <mesh castShadow position={[side * 0.105, 0, 0]}>
                <boxGeometry args={[0.03, 0.16, 0.36]} />
                <FarmSurfaceMaterial surface="stone" color="#a5a08c" roughness={0.92} />
              </mesh>
              <mesh castShadow position={[0, 0, side * 0.165]}>
                <boxGeometry args={[0.18, 0.16, 0.03]} />
                <FarmSurfaceMaterial surface="stone" color="#a5a08c" roughness={0.92} />
              </mesh>
            </group>)}
            <mesh name="well-trough-water" position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.178, 0.298]} />
              <meshStandardMaterial color="#3a819a" roughness={0.65} metalness={0} />
            </mesh>
          </group>
        </group>
      );

    case 'building-silo':
      return (
        <group>
          <SiloDetails />
          <SiloCraft />
          {/* Beton-Bodenplatte mit Ankerschrauben */}
          <mesh receiveShadow position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.42, 0.46, 0.08, 12]} />
            <FarmSurfaceMaterial surface="stone" color="#7a8087" roughness={0.92} />
          </mesh>
          {/* Silo-Zylinder aus galvanisiertem Wellblech */}
          <mesh castShadow receiveShadow position={[0, 0.68, 0]}>
            <cylinderGeometry args={[0.34, 0.34, 1.28, 32]} />
            <FarmSurfaceMaterial surface="metal" color="#b2bac2" metalness={0.55} roughness={0.42} />
          </mesh>
          {/* 4 horizontale Stahl-Versteifungsringe */}
          {[0.24, 0.56, 0.88, 1.18].map((ry, idx) => (
            <mesh key={idx} position={[0, ry, 0]}>
              <cylinderGeometry args={[0.355, 0.355, 0.03, 16]} />
              <meshStandardMaterial color="#65827e" metalness={0.4} roughness={0.6} />
            </mesh>
          ))}

          {/* Gewölbte Stahl-Kuppel */}
          <mesh castShadow position={[0, 1.32, 0]}>
            <sphereGeometry args={[0.34, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#5e807a" metalness={0.35} roughness={0.58} />
          </mesh>
          {/* Entlüftungshut & Inspektionsluke */}
          <mesh position={[0, 1.7, 0]}>
            <cylinderGeometry args={[0.06, 0.08, 0.1, 8]} />
            <meshStandardMaterial color="#3f514f" metalness={0.45} />
          </mesh>
          <mesh position={[0.16, 1.605, 0.09]} rotation={[0.3, 0, -0.5]}>
            <boxGeometry args={[0.12, 0.03, 0.12]} />
            <meshStandardMaterial color="#444b52" metalness={0.6} />
          </mesh>
          <mesh position={[0, 1.765, 0]}><coneGeometry args={[0.09, 0.045, 12]} /><meshStandardMaterial color="#737f77" metalness={0.45} roughness={0.5} /></mesh>
          {/* Vertikale Aufstiegsleiter mit Sprossen */}
          <group position={[0, 0.68, 0.36]}>
            {[-0.07, 0.07].map((lx, idx) => (
              <mesh key={idx} position={[lx, 0, 0]}>
                <boxGeometry args={[0.02, 1.22, 0.02]} />
                <meshStandardMaterial color="#4a525a" metalness={0.6} />
              </mesh>
            ))}
            {[-0.5, -0.3, -0.1, 0.1, 0.3, 0.5].map((sy, idx) => (
              <mesh key={idx} position={[0, sy, 0]}>
                <boxGeometry args={[0.14, 0.02, 0.02]} />
                <meshStandardMaterial color="#3a4046" metalness={0.6} />
              </mesh>
            ))}
          </group>
          {/* Schräges Getreide-Auslaufrohr */}
          <group position={[0.3, 0.22, 0]} rotation={[0, 0, 0.6]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.045, 0.045, 0.28, 8]} />
              <meshStandardMaterial color="#555e66" metalness={0.55} />
            </mesh>
            <mesh position={[0, -0.16, 0]}>
              <cylinderGeometry args={[0.06, 0.035, 0.08, 8]} />
              <meshStandardMaterial color="#40464d" metalness={0.6} />
            </mesh>
          </group>
        </group>
      );

    case 'building-tractor':
      return (
        <group>
          <TractorShedCraft />
          {/* Werkstatt-Bodenplatte (2x1) */}
          <mesh receiveShadow position={[0, 0.03, 0]}>
            <boxGeometry args={[1.88, 0.06, 0.94]} />
            <FarmSurfaceMaterial surface="stone" color="#6a6d73" roughness={0.94} />
          </mesh>
          {/* Holzständer-Unterstand mit freier Einfahrt */}
          {[
            [-0.86, -0.38],
            [0, -0.38],
            [0.86, -0.38],
            [-0.86, 0.38],
            [0.86, 0.38],
          ].map(([px, pz], idx) => (
            <mesh key={idx} castShadow position={[px, pz > 0 ? 0.467 : 0.41, pz]}>
              <boxGeometry args={[0.08, pz > 0 ? 0.83 : 0.72, 0.08]} />
              <FarmSurfaceMaterial surface="wood" color="#5a3b22" roughness={0.88} />
            </mesh>
          ))}
          {/* Nach hinten abfallendes Wellblechdach */}
          <mesh castShadow position={[0, 0.875, 0]} rotation={[-0.14, 0, 0]}>
            <boxGeometry args={[1.96, 0.047, 1.02]} />
            <FarmSurfaceMaterial surface="metal" color="#596f75" metalness={0.3} roughness={0.6} />
          </mesh>

          {/* Rückwand (360°-Ansicht): Geschlossene Holzbretterwand mit Werkzeugleiste */}
          <group position={[0, 0.44, -0.4]}>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[1.82, 0.76, 0.04]} />
              <FarmSurfaceMaterial surface="wood" color="#54371e" roughness={0.9} />
            </mesh>
            {/* Hängende Werkzeuge an der Rückwand */}
            <mesh position={[0.42, 0.1, 0.03]} rotation={[0, 0, 0.4]}>
              <boxGeometry args={[0.03, 0.26, 0.015]} />
              <meshStandardMaterial color="#334155" metalness={0.8} />
            </mesh>
            <mesh position={[0.54, 0.12, 0.03]}>
              <cylinderGeometry args={[0.02, 0.035, 0.1, 8]} />
              <meshStandardMaterial color="#b91c1c" metalness={0.5} />
            </mesh>
          </group>

          {/* Werkbank an der Rückwand */}
          <group position={[-0.55, 0.22, -0.32]}>
            <mesh castShadow>
              <boxGeometry args={[0.55, 0.28, 0.16]} />
              <FarmSurfaceMaterial surface="wood" color="#7a5535" roughness={0.88} />
            </mesh>
            <mesh position={[-0.14, 0.17, 0]}>
              <boxGeometry args={[0.08, 0.06, 0.08]} />
              <meshStandardMaterial color="#2d3748" metalness={0.7} />
            </mesh>
            <mesh position={[0.12, 0.17, 0]}>
              <boxGeometry args={[0.12, 0.06, 0.08]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.7} />
            </mesh>
          </group>

          {/* Hochdetaillierter Farm-Traktor (360° ausgearbeitet) */}
          <group position={[0.25, 0.075, 0.045]} rotation={[0, -0.19, 0]}>
            <TractorCraft />
            <mesh castShadow position={[0.08, 0.26, 0]}>
              <boxGeometry args={[0.68, 0.26, 0.42]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.5} />
            </mesh>
            {/* Kühlergrill & Doppelscheinwerfer vorne */}
            <mesh position={[0.425, 0.26, 0]}>
              <boxGeometry args={[0.02, 0.2, 0.32]} />
              <meshStandardMaterial color="#1e293b" metalness={0.7} />
            </mesh>
            {[-0.11, 0.11].map((sz, idx) => (
              <mesh key={idx} position={[0.43, 0.32, sz]}>
                <sphereGeometry args={[0.035, 8, 8]} />
                <meshStandardMaterial color="#fef08a" emissive="#ca8a04" emissiveIntensity={0.6} />
              </mesh>
            ))}
            {/* Lenksäule mit Lenkrad & Hebel */}
            <group position={[-0.04, 0.42, 0]} rotation={[0, 0, 0.35]}>
              <mesh position={[0, 0, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.16, 6]} />
                <meshStandardMaterial color="#18181b" metalness={0.7} />
              </mesh>
            </group>
            {/* Heckpartie (360°-Ansicht): Dreipunkt-Hydraulik & rote Rückleuchten */}
            <group position={[-0.32, 0.18, 0]}>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.04, 0.08, 0.22]} />
                <meshStandardMaterial color="#334155" metalness={0.7} />
              </mesh>
              {[-0.12, 0.12].map((rz, rIdx) => (
                <mesh key={rIdx} position={[0.01, 0.06, rz]}>
                  <boxGeometry args={[0.015, 0.03, 0.03]} />
                  <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.5} />
                </mesh>
              ))}
            </group>
            {/* Auspuffrohr mit Regendeckel */}
            <mesh castShadow position={[0.22, 0.52, 0.16]}>
              <cylinderGeometry args={[0.02, 0.02, 0.28, 6]} />
              <meshStandardMaterial color="#18181b" metalness={0.8} />
            </mesh>
            {/* Große Hinterräder mit gelben Felgen */}
            {[-0.26, 0.26].map((wz, idx) => (
              <group key={idx} position={[-0.16, 0.22, wz]} rotation={[Math.PI / 2, 0, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.22, 0.22, 0.1, 14]} />
                  <meshStandardMaterial color="#18181b" roughness={0.9} />
                </mesh>
                <mesh position={[0, 0, 0]}>
                  <cylinderGeometry args={[0.13, 0.13, 0.105, 12]} />
                  <meshStandardMaterial color="#c1ad73" metalness={0.3} roughness={0.6} />
                </mesh>
              </group>
            ))}
            {/* Vorderräder */}
            {[-0.23, 0.23].map((wz, idx) => (
              <group key={idx} position={[0.3, 0.14, wz]} rotation={[Math.PI / 2, 0, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.14, 0.14, 0.08, 12]} />
                  <meshStandardMaterial color="#18181b" roughness={0.9} />
                </mesh>
                <mesh position={[0, 0, 0]}>
                  <cylinderGeometry args={[0.08, 0.08, 0.085, 10]} />
                  <meshStandardMaterial color="#c1ad73" metalness={0.3} roughness={0.6} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      );

    case 'building-greenhouse':
      return (
        <group>
          {/* Ziegel-Sockelmauer ringsum (2x2) */}
          <mesh receiveShadow position={[0, 0.16, 0]}>
            <boxGeometry args={[1.68, 0.32, 1.68]} />
            <FarmSurfaceMaterial surface="stone" color="#94624d" roughness={0.92} />
          </mesh>

          <GreenhouseCraft />

          {/* Innenbereich: Pflanztische & Setzlinge */}
          <mesh position={[0, 0.33, 0]}>
            <boxGeometry args={[0.42, 0.02, 1.4]} />
            <meshStandardMaterial color="#884435" roughness={0.9} />
          </mesh>
          {[-0.52, 0.52].map((tx, idx) => (
            <group key={idx} position={[tx, 0.32, 0]}>
              <mesh castShadow position={[0, 0.12, 0]}>
                <boxGeometry args={[0.44, 0.04, 1.36]} />
                <FarmSurfaceMaterial surface="wood" color="#6a4c30" roughness={0.88} />
              </mesh>
              {[-0.45, -0.15, 0.15, 0.45].map((tz, pIdx) => (
                <group key={pIdx} position={[0, 0.18, tz]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[0.06, 0.045, 0.08, 8]} />
                    <meshStandardMaterial color="#b45339" roughness={0.85} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
          {/* Grüne Gießkanne */}
          <mesh position={[-0.48, 0.5, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 0.08, 8]} />
            <meshStandardMaterial color="#6b8563" roughness={0.5} />
          </mesh>
        </group>
      );

    default:
      return null;
  }
}
