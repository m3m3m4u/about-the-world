'use client';

import { FramedOpening, RoofTiles, WoodGable } from './FarmCraftDetails3D';
import React from 'react';
import { ChickenStallCraft, CowStallCraft, SheepSideWall, SheepStallCraft } from './StallCraftDetails3D';
import { BarnWeatherVane } from './FirstFarmTrio3D';
import FarmSurfaceMaterial from './FarmSurfaceMaterial';
import { FarmItemType } from '../core/types';



/**
 * Hühnerstall (1x1):
 * Rustikales Hühnerhaus auf Stelzen mit Hühnerleiter, Nistkasten-Erker,
 * Satteldach mit Schindeln, Lüftungsklappe und Futtertrog.
 */
export function ChickenStall3D() {
  return (
    <group>
      {/* 4 Holz-Stelzen */}
      {[
        [-0.24, -0.2],
        [0.24, -0.2],
        [-0.24, 0.2],
        [0.24, 0.2],
      ].map(([sx, sz], idx) => (
        <mesh key={`post-${idx}`} castShadow position={[sx, 0.14, sz]}>
          <boxGeometry args={[0.07, 0.28, 0.07]} />
          <FarmSurfaceMaterial surface="wood" color="#543820" roughness={0.88} />
        </mesh>
      ))}

      {/* Querstreben unter den Stelzen */}
      <mesh position={[0, 0.08, -0.2]}>
        <boxGeometry args={[0.54, 0.04, 0.04]} />
        <FarmSurfaceMaterial surface="wood" color="#442a15" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.08, 0.2]}>
        <boxGeometry args={[0.54, 0.04, 0.04]} />
        <FarmSurfaceMaterial surface="wood" color="#442a15" roughness={0.9} />
      </mesh>

      {/* Stallkorpus aus Holzbrettern */}
      <mesh castShadow receiveShadow position={[0, 0.42, 0]}>
        <boxGeometry args={[0.62, 0.38, 0.54]} />
        <FarmSurfaceMaterial surface="wood" color="#854d0e" roughness={0.82} />
      </mesh>

      {/* Eckleisten / Zierleisten */}
      {[-0.31, 0.31].map((ex, idx) => (
        <mesh key={`trim-${idx}`} position={[ex, 0.42, 0]}>
          <boxGeometry args={[0.03, 0.4, 0.56]} />
          <FarmSurfaceMaterial surface="wood" color="#451a03" roughness={0.85} />
        </mesh>
      ))}

      {/* Satteldach mit Schindeldachkante */}
      <mesh castShadow position={[-0.17, 0.69, 0]} rotation={[0, 0, 0.58]}>
        <boxGeometry args={[0.42, 0.05, 0.66]} />
        <FarmSurfaceMaterial surface="roof" color="#874738" roughness={0.78} />
      </mesh>
              <RoofTiles width={0.42} depth={0.66} color="#874738" position={[-0.17, 0.69, 0]} rotation={[0, 0, 0.58]} />
      <mesh castShadow position={[0.17, 0.69, 0]} rotation={[0, 0, -0.58]}>
        <boxGeometry args={[0.42, 0.05, 0.66]} />
        <FarmSurfaceMaterial surface="roof" color="#874738" roughness={0.78} />
      </mesh>
              <RoofTiles width={0.42} depth={0.66} color="#874738" position={[0.17, 0.69, 0]} rotation={[0, 0, -0.58]} />
      {/* Dachfirst */}
      <mesh position={[0, 0.8, 0]}>
        <boxGeometry args={[0.06, 0.05, 0.68]} />
        <FarmSurfaceMaterial surface="roof" color="#450a0a" roughness={0.75} />
      </mesh>
      <BarnWeatherVane position={[0, 0.87, 0.2]} />
      <ChickenStallCraft />

      <WoodGable position={[0, 0.61, 0.272]} width={0.62} height={0.19} color="#95643d" />
      <WoodGable position={[0, 0.61, -0.272]} rotationY={Math.PI} width={0.62} height={0.19} color="#95643d" />
      <FramedOpening position={[0, 0.37, 0.282]} width={0.16} height={0.22} />

      {/* Hühnerleiter / Holzrampe */}
      <group position={[0, 0.14, 0.42]} rotation={[0.6, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.16, 0.02, 0.34]} />
          <FarmSurfaceMaterial surface="wood" color="#784b25" roughness={0.88} />
        </mesh>
        {[-0.1, 0, 0.1].map((rz, idx) => (
          <mesh key={`rung-${idx}`} position={[0, 0.015, rz]}>
            <boxGeometry args={[0.15, 0.015, 0.025]} />
            <FarmSurfaceMaterial surface="wood" color="#451a03" roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* Nistkasten-Erker an der linken Seite */}
      <group position={[-0.36, 0.38, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.16, 0.18, 0.34]} />
          <FarmSurfaceMaterial surface="wood" color="#713f12" roughness={0.85} />
        </mesh>
        {/* Schrägklappe für Eierentnahme */}
        <mesh castShadow position={[0, 0.11, 0]} rotation={[0, 0, 0.3]}>
          <boxGeometry args={[0.19, 0.03, 0.36]} />
          <FarmSurfaceMaterial surface="wood" color="#985044" roughness={0.8} />
        </mesh>
      </group>

      {/* Körner-Futternapf unter dem Stall */}
      <mesh position={[0.14, 0.04, -0.06]}>
        <cylinderGeometry args={[0.08, 0.09, 0.05, 8]} />
        <FarmSurfaceMaterial surface="wood" color="#a16207" roughness={0.8} />
      </mesh>
    </group>
  );
}

/**
 * Schafunterstand (1x1):
 * Robuster, dreiseitig geschlossener Holzunterstand mit Pultdach,
 * großer Heuraufe mit goldgelbem Heu, Leckstein und Holzwänden.
 */
export function SheepStall3D() {
  return (
    <group>
      {/* 4 tragende Eck-Rundholzbalken */}
      {[
        [-0.34, -0.34, 0.65],
        [0.34, -0.34, 0.65],
        [-0.34, 0.34, 0.54],
        [0.34, 0.34, 0.54],
      ].map(([px, pz, ph], idx) => (
        <mesh key={`post-${idx}`} castShadow position={[px, ph / 2, pz]}>
          <cylinderGeometry args={[0.045, 0.05, ph, 8]} />
          <FarmSurfaceMaterial surface="wood" color="#4a301a" roughness={0.9} />
        </mesh>
      ))}

      {/* Rückwand (Norden/Z-) */}
      <mesh castShadow receiveShadow position={[0, 0.32, -0.34]}>
        <boxGeometry args={[0.72, 0.58, 0.05]} />
        <FarmSurfaceMaterial surface="wood" color="#6a4524" roughness={0.88} />
      </mesh>

      <SheepSideWall x={-0.34} />
      <SheepSideWall x={0.34} />
      <SheepStallCraft />

      {/* Pultdach mit Gefälle zur offenen Vorderseite */}
      <mesh castShadow position={[0, 0.62, 0]} rotation={[0.22, 0, 0]}>
        <boxGeometry args={[0.88, 0.06, 0.88]} />
        <FarmSurfaceMaterial surface="roof" color="#3f3f46" roughness={0.82} />
      </mesh>
              <RoofTiles width={0.88} depth={0.88} color="#3f3f46" position={[0, 0.62, 0]} rotation={[0.22, 0, 0]} />
      {/* Holz-Traufleiste vorne */}
      <mesh position={[0, 0.71, -0.38]}>
        <boxGeometry args={[0.9, 0.05, 0.04]} />
        <FarmSurfaceMaterial surface="roof" color="#27272a" roughness={0.85} />
      </mesh>

      {/* Runder Salzleckstein auf Holzstumpf */}
      <group position={[-0.2, 0.05, 0.16]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.1, 8]} />
          <FarmSurfaceMaterial surface="wood" color="#442a15" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[0.07, 0.06, 0.07]} />
          <meshStandardMaterial color="#bfaa98" roughness={0.7} />
        </mesh>
      </group>

    </group>
  );
}

/**
 * Kuhstall (2x1):
 * Stattlicher roter Holzstall im skandinavischen / alpenländischen Landhausstil.
 * Breites Schiebetor, Dachbodenluke für Heu, Futterkrippe, glänzende Milchkannen
 * und detailreiche Holzverschalung.
 */
export function CowStall3D() {
  return (
    <group>
      {/* Steinfundament / Sockel */}
      <mesh castShadow receiveShadow position={[0, 0.08, 0]}>
        <boxGeometry args={[1.88, 0.16, 0.94]} />
        <FarmSurfaceMaterial surface="stone" color="#52525b" roughness={0.92} />
      </mesh>

      {/* Stallgebäude Hauptbaukörper (Holzverschalung) */}
      <mesh castShadow receiveShadow position={[0, 0.62, 0]}>
        <boxGeometry args={[1.82, 0.94, 0.88]} />
        <FarmSurfaceMaterial surface="wood" color="#985044" roughness={0.82} />
      </mesh>

      {/* Weiße Ecksäulen / Zierbalken */}
      {[
        [-0.91, -0.44],
        [0.91, -0.44],
        [-0.91, 0.44],
        [0.91, 0.44],
      ].map(([cx, cz], idx) => (
        <mesh key={`corner-${idx}`} position={[cx, 0.62, cz]}>
          <boxGeometry args={[0.05, 0.96, 0.05]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
      ))}

      {/* Großes Scheunentor (Doppelflügel) an der Vorderseite */}
      <group position={[-0.2, 0.54, 0.45]}>
        {/* Toröffnung dunkel */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.74, 0.72, 0.02]} />
          <meshStandardMaterial color="#18181b" roughness={0.9} />
        </mesh>
        {/* Linker Torflügel leicht aufgeschoben */}
        <mesh castShadow position={[-0.25, 0, 0.02]}>
          <boxGeometry args={[0.34, 0.7, 0.03]} />
          <FarmSurfaceMaterial surface="wood" color="#78350f" roughness={0.8} />
        </mesh>
        {/* Rechter Torflügel */}
        <mesh castShadow position={[0.22, 0, 0.02]}>
          <boxGeometry args={[0.34, 0.7, 0.03]} />
          <FarmSurfaceMaterial surface="wood" color="#78350f" roughness={0.8} />
        </mesh>
        {/* Zierkreuze auf den Toren */}
        <mesh position={[-0.25, 0, 0.04]}>
          <boxGeometry args={[0.28, 0.04, 0.015]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
        <mesh position={[0.22, 0, 0.04]}>
          <boxGeometry args={[0.28, 0.04, 0.015]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
      </group>

      <CowStallCraft />
      <WoodGable position={[0.903, 1.07, 0]} rotationY={Math.PI / 2} width={0.87} height={0.36} color="#985044" />
      <WoodGable position={[-0.903, 1.07, 0]} rotationY={-Math.PI / 2} width={0.87} height={0.36} color="#985044" />
      {/* Heuboden-Luke im seitlichen Giebel */}
      <group position={[0.925, 1.2, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.28, 0.22, 0.02]} />
          <meshStandardMaterial color="#18181b" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.015]}>
          <boxGeometry args={[0.24, 0.18, 0.02]} />
          <FarmSurfaceMaterial surface="wood" color="#78350f" roughness={0.8} />
        </mesh>
      </group>

      {/* Satteldach mit durchgehendem First */}
      <mesh castShadow position={[0, 1.25, -0.26]} rotation={[-0.62, 0, 0]}>
        <boxGeometry args={[1.96, 0.07, 0.62]} />
        <FarmSurfaceMaterial surface="roof" color="#555952" roughness={0.75} />
      </mesh>
              <RoofTiles width={1.96} depth={0.62} color="#555952" position={[0, 1.25, -0.26]} rotation={[-0.62, 0, 0]} />
      <mesh castShadow position={[0, 1.25, 0.26]} rotation={[0.62, 0, 0]}>
        <boxGeometry args={[1.96, 0.07, 0.62]} />
        <FarmSurfaceMaterial surface="roof" color="#555952" roughness={0.75} />
      </mesh>
              <RoofTiles width={1.96} depth={0.62} color="#555952" position={[0, 1.25, 0.26]} rotation={[0.62, 0, 0]} />
      {/* Dachfirst-Balken */}
      <mesh position={[0, 1.44, 0]}>
        <boxGeometry args={[1.98, 0.06, 0.08]} />
        <FarmSurfaceMaterial surface="roof" color="#3e443e" roughness={0.75} />
      </mesh>

      {/* 2 klassische Aluminium-Milchkannen vor dem Stall */}
      {[
        [0.48, 0.16, 0.62],
        [0.64, 0.16, 0.6],
      ].map(([mx, my, mz], idx) => (
        <group key={`milkcan-${idx}`} position={[mx, my, mz]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.07, 0.08, 0.22, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.04, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.15, 0]}>
            <torusGeometry args={[0.035, 0.008, 6, 12]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Stalllaterne neben dem Tor */}
      <group position={[0.22, 0.72, 0.46]}>
        <mesh>
          <boxGeometry args={[0.06, 0.1, 0.06]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#fde047"
            emissiveIntensity={0.8}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Modulares Routing für Stallgebäude
 */
export default function StallModels3D({
  type,

}: {
  type: FarmItemType;
  isPreview?: boolean;
}) {
  switch (type) {
    case 'stall-chicken':
      return <ChickenStall3D />;
    case 'stall-sheep':
      return <SheepStall3D />;
    case 'stall-cow':
      return <CowStall3D />;
    default:
      return null;
  }
}
