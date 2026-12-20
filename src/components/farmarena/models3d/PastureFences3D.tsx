'use client';

import React from 'react';
import { PastureCluster } from '../core/farmPastures';

interface PastureFences3DProps {
  clusters: PastureCluster[];
}

/**
 * Zeichnet die individuellen Holzzäune um die Außenbegrenzung jeder Weidefläche.
 * Zwischen angrenzenden Weidekacheln des gleichen Geheges gibt es keine Innenzäune,
 * sodass ein einheitliches, offenes Gehege beliebiger Form entsteht.
 */
export default function PastureFences3D({ clusters }: PastureFences3DProps) {
  return (
    <group name="pasture-fences-layer">
      {clusters.map((cluster) => (
        <group key={cluster.id}>
          {/* Horizontale Zaunriegel an allen Außenkanten */}
          {cluster.fenceSegments.map((seg) => (
            <group
              key={seg.key}
              position={[seg.posX, 0, seg.posZ]}
              rotation={[0, seg.rotation, 0]}
            >
              {/* Obere Querlatte */}
              <mesh castShadow position={[0, 0.22, 0]}>
                <boxGeometry args={[0.94, 0.045, 0.035]} />
                <meshStandardMaterial color="#6a4427" roughness={0.88} />
              </mesh>
              {/* Untere Querlatte */}
              <mesh castShadow position={[0, 0.11, 0]}>
                <boxGeometry args={[0.94, 0.04, 0.03]} />
                <meshStandardMaterial color="#6a4427" roughness={0.88} />
              </mesh>

              {/* Hühnerauslauf hat zusätzlich feines Drahtgeflecht / mittlere Sprosse */}
              {cluster.animalType === 'chicken' && (
                <mesh position={[0, 0.05, 0]}>
                  <boxGeometry args={[0.94, 0.025, 0.02]} />
                  <meshStandardMaterial color="#54351b" roughness={0.9} />
                </mesh>
              )}
            </group>
          ))}

          {/* Eck- und Verbindungspfosten an allen Segmentkanten */}
          {cluster.fencePosts.map((post) => (
            <group key={post.key} position={[post.posX, 0, post.posZ]}>
              {/* Pfostenstamm */}
              <mesh castShadow position={[0, 0.16, 0]}>
                <boxGeometry args={[0.075, 0.32, 0.075]} />
                <meshStandardMaterial color="#503319" roughness={0.86} />
              </mesh>
              {/* Abgeschrägte Pfostenkappe */}
              <mesh castShadow position={[0, 0.33, 0]} rotation={[0, Math.PI / 4, 0]}>
                <coneGeometry args={[0.06, 0.045, 4]} />
                <meshStandardMaterial color="#3e2612" roughness={0.86} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
