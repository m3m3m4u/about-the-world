'use client';

import React from 'react';
import { PerimeterFenceSegment, PerimeterPost } from '../core/farmTerritory';

interface FarmPerimeterFence3DProps {
  segments: PerimeterFenceSegment[];
  posts: PerimeterPost[];
}

/**
 * Zeichnet den lückenlosen Begrenzungszaun um das eigene Hof-Territorium
 * mit rustikalen Holzlatten, Eckpfosten und offenen Toren an Wegen.
 */
export default function FarmPerimeterFence3D({
  segments,
  posts,
}: FarmPerimeterFence3DProps) {
  return (
    <group name="farm-perimeter-fence">
      {/* Zaunfelder */}
      {segments.map((seg) => (
        <group
          key={seg.key}
          position={[seg.posX, 0, seg.posZ]}
          rotation={[0, seg.rotation, 0]}
        >
          {seg.isRoadOpening ? (
            // Offene Hofeinfahrt / Wegtor: Niedriger Schwellenstein mit zwei kleinen Tor-Begrenzungssteinen
            <group>
              <mesh receiveShadow position={[0, 0.015, 0]}>
                <boxGeometry args={[0.96, 0.03, 0.12]} />
                <meshStandardMaterial color="#78716c" roughness={0.92} />
              </mesh>
              <mesh castShadow position={[-0.44, 0.1, 0]}>
                <cylinderGeometry args={[0.04, 0.05, 0.2, 6]} />
                <meshStandardMaterial color="#57534e" roughness={0.9} />
              </mesh>
              <mesh castShadow position={[0.44, 0.1, 0]}>
                <cylinderGeometry args={[0.04, 0.05, 0.2, 6]} />
                <meshStandardMaterial color="#57534e" roughness={0.9} />
              </mesh>
            </group>
          ) : (
            // Reguläres Holzzaun-Segment mit oberer und unterer Querlatte
            <group>
              {/* Obere Querlatte */}
              <mesh castShadow position={[0, 0.24, 0]}>
                <boxGeometry args={[0.94, 0.045, 0.032]} />
                <meshStandardMaterial color="#6b4423" roughness={0.88} />
              </mesh>
              {/* Untere Querlatte */}
              <mesh castShadow position={[0, 0.12, 0]}>
                <boxGeometry args={[0.94, 0.04, 0.028]} />
                <meshStandardMaterial color="#6b4423" roughness={0.88} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* Eck- und Verbindungspfosten an allen Segment-Schnittpunkten */}
      {posts.map((post) => (
        <group key={post.key} position={[post.posX, 0, post.posZ]}>
          {/* Hauptpfosten */}
          <mesh castShadow position={[0, 0.175, 0]}>
            <boxGeometry args={[0.08, 0.35, 0.08]} />
            <meshStandardMaterial color="#54351b" roughness={0.86} />
          </mesh>
          {/* Pyramidenspitze / Holzabdeckung */}
          <mesh castShadow position={[0, 0.365, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.065, 0.055, 4]} />
            <meshStandardMaterial color="#442a15" roughness={0.86} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
