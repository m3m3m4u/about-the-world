'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useThree } from '@react-three/fiber';
import { Grid, Html, Line } from '@react-three/drei';
import FarmCameraNavigation from './FarmCameraNavigation';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { Coins } from 'lucide-react';
import { computeCropState, getFarmItemDef, getFarmItemSize } from './core/farmCatalog';
import { isCellIrrigated } from './core/farmMath';
import { computePastureClusters, getChickenStallRotation } from './core/farmPastures';
import {
  computePerimeterFence,
  getFieldBuyCost,
  getPurchasedFieldCount,
  isAdjacentToOwned,
} from './core/farmTerritory';
import { SeasonTheme } from './core/farmThemes';
import { CheckFarmItemAffordability, CropGrowthState, FarmGridCell, FarmItemType } from './core/types';
import FarmPerimeterFence3D from './models3d/FarmPerimeterFence3D';
import HarvestParticleBurst from './models3d/HarvestParticleBurst';
import PastureAnimals3D from './models3d/PastureAnimals3D';
import PastureFences3D from './models3d/PastureFences3D';
import ProceduralFarmModel from './models3d/ProceduralFarmModel';
import FarmWaterTerrain3D from './models3d/FarmWaterTerrain3D';
import FarmRockTerrain3D from './models3d/FarmRockTerrain3D';
import { FARM_GRAPHICS_PRESETS, FarmGraphicsLevel, FarmPerformanceSample } from './core/farmGraphics';
import FarmPerformanceMonitor from './FarmPerformanceMonitor';
import { getBridgeRotation, isRockCell, isWaterCell, terrainAtWorld } from './core/farmWater';
import { getFarmPlacementError } from './core/farmPlacement';

export interface ActiveHarvestEffect {
  id: string;
  posX: number;
  posZ: number;
  reward: number;
}

interface PlacedItemEntry {
  x: number;
  z: number;
  type: FarmItemType;
  rotation: number;
  buildingId: string;
  posX: number;
  posZ: number;
  cropState?: CropGrowthState;
}

interface FarmCanvasSceneProps {
  landLabel: string;
  graphicsLevel: FarmGraphicsLevel;
  onPerformance: (sample: FarmPerformanceSample) => void;
  gridSize: number;
  gridData: FarmGridCell[][];
  week: number;
  seasonTheme: SeasonTheme;
  selectedItem: FarmItemType | null;
  previewRotation: number;
  isDemolishMode: boolean;
  showGrid: boolean;
  checkItemAffordability: CheckFarmItemAffordability;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  onCameraReady: (camera: THREE.PerspectiveCamera) => void;
  onCellClick: (x: number, z: number) => void;
  onCancelMode: () => void;
  harvestEffects?: ActiveHarvestEffect[];
  onEffectComplete?: (id: string) => void;
}

const DISTANT_SCENERY = [
  { type: 'tree-oak', x: -26, z: -16, scale: 1.2 },
  { type: 'tree-pine', x: -32, z: 6, scale: 1.35 },
  { type: 'tree-oak', x: -22, z: 26, scale: 1.1 },
  { type: 'tree-pine', x: 2, z: 30, scale: 1.3 },
  { type: 'tree-oak', x: 26, z: 24, scale: 1.25 },
  { type: 'tree-pine', x: 30, z: -4, scale: 1.4 },
  { type: 'tree-oak', x: 24, z: -25, scale: 1.15 },
  { type: 'tree-pine', x: 4, z: -30, scale: 1.35 },
  { type: 'rock', x: -24, z: -5, scale: 0.9 },
  { type: 'rock', x: 27, z: 10, scale: 1.05 },
  { type: 'rock', x: -14, z: 28, scale: 0.8 },
  { type: 'rock', x: 12, z: -26, scale: 0.95 },
  { type: 'tree-pine', x: -40, z: -24, scale: 1.5 },
  { type: 'tree-oak', x: 36, z: -34, scale: 1.35 },
  { type: 'tree-pine', x: 40, z: 28, scale: 1.6 },
  { type: 'tree-oak', x: -36, z: 36, scale: 1.45 },
];

/**
 * Synchronisiert Hintergrund- und Nebelfarben mit der konstanten Landschaftspalette
 * und reicht die Perspektivkamera an den HUD-Controller weiter.
 */
function SceneEnvironmentSync({
  skyColor,
  onReady,
}: {
  skyColor: string;
  onReady: (camera: THREE.PerspectiveCamera) => void;
}) {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    gl.setClearColor(skyColor);
    Object.assign(scene, { background: new THREE.Color(skyColor) });
  }, [gl, scene, skyColor]);

  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      onReady(camera);
    }
  }, [camera, onReady]);

  return null;
}

function FarmBuildFootprint({ posX, posZ, size, color }: {
  posX: number;
  posZ: number;
  size: { width: number; depth: number };
  color: string;
}) {
  const halfWidth = size.width / 2 - 0.035;
  const halfDepth = size.depth / 2 - 0.035;
  return (
    <group position={[posX, 0.075, posZ]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[2 * halfWidth, 2 * halfDepth]} />
        <meshBasicMaterial color={color} transparent opacity={0.34} depthWrite={false} toneMapped={false} />
      </mesh>
      <Line points={[
        [-halfWidth, 0.003, -halfDepth], [halfWidth, 0.003, -halfDepth],
        [halfWidth, 0.003, halfDepth], [-halfWidth, 0.003, halfDepth], [-halfWidth, 0.003, -halfDepth],
      ]} color={color} lineWidth={2} depthWrite={false} toneMapped={false} raycast={() => null} />
    </group>
  );
}

/**
 * Kapselt die gesamte 3D-Szene inklusive Licht, Bodenfläche, Bau-Raster,
 * platzierten Hofobjekten und Platzierungsvorschau.
 */
export default function FarmCanvasScene({
  landLabel,
  graphicsLevel,
  onPerformance,
  gridSize,
  gridData,
  week,
  seasonTheme,
  selectedItem,
  previewRotation,
  isDemolishMode,
  showGrid,
  checkItemAffordability,
  controlsRef,
  onCameraReady,
  onCellClick,
  onCancelMode,
  harvestEffects = [],
  onEffectComplete,
}: FarmCanvasSceneProps) {
  const graphics = FARM_GRAPHICS_PRESETS[graphicsLevel];
  const [hoveredCell, setHoveredCell] = useState<{ x: number; z: number } | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const gestureRef = useRef({ pointers: new Set<number>(), dragged: false, x: 0, y: 0 });

  const worldToCell = useCallback(
    (point: THREE.Vector3): { x: number; z: number } | null => {
      const x = Math.floor(point.x + gridSize / 2);
      const z = Math.floor(point.z + gridSize / 2);
      if (x < 0 || z < 0 || x >= gridSize || z >= gridSize) return null;
      return { x, z };
    },
    [gridSize]
  );

  const isDragEvent = useCallback((e: ThreeEvent<MouseEvent>) => {
    if (gestureRef.current.dragged || e.button !== 0) return true;
    const start = pointerDownPosRef.current;
    if (!start) return false;
    return Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8;
  }, []);

  const ownedTiles = useMemo(() => {
    const list: Array<{ x: number; z: number; posX: number; posZ: number }> = [];
    for (let z = 0; z < gridData.length; z++) {
      const row = gridData[z];
      if (!row) continue;
      for (let x = 0; x < row.length; x++) {
        if (row[x]?.owned && !isWaterCell(row[x])) {
          list.push({
            x,
            z,
            posX: x - gridSize / 2 + 0.5,
            posZ: z - gridSize / 2 + 0.5,
          });
        }
      }
    }
    return list;
  }, [gridData, gridSize]);

  const perimeterFence = useMemo(
    () => computePerimeterFence(gridData, gridSize),
    [gridData, gridSize]
  );

  const pastureClusters = useMemo(
    () => computePastureClusters(gridData, gridSize),
    [gridData, gridSize]
  );

  const purchasedCount = useMemo(() => getPurchasedFieldCount(gridData), [gridData]);
  const nextFieldCost = useMemo(() => getFieldBuyCost(purchasedCount), [purchasedCount]);

  const hoveredIsBuyable = useMemo(() => {
    if (!hoveredCell || selectedItem || isDemolishMode) return false;
    const cell = gridData[hoveredCell.z]?.[hoveredCell.x];
    if (cell?.owned) return false;
    return isAdjacentToOwned(hoveredCell.x, hoveredCell.z, gridData, gridSize);
  }, [hoveredCell, gridData, gridSize, selectedItem, isDemolishMode]);

  const placedItems = useMemo<PlacedItemEntry[]>(() => {
    const items: PlacedItemEntry[] = [];
    for (let z = 0; z < gridData.length; z++) {
      const row = gridData[z];
      for (let x = 0; x < row.length; x++) {
        const cell = row[x];
        if (!cell?.type || !cell.isMainTile) continue;
        const size = getFarmItemSize(cell.type, cell.rotation);
        const def = getFarmItemDef(cell.type);
        const posX = x - gridSize / 2 + size.width / 2;
        const posZ = z - gridSize / 2 + size.depth / 2;
        const cropState =
          def?.category === 'crop'
            ? computeCropState(cell, week, isCellIrrigated(x, z, gridData, cell.type))
            : undefined;

        items.push({
          x,
          z,
          type: cell.type,
          rotation: cell.rotation || 0,
          buildingId: cell.buildingId || `${cell.type}-${x}-${z}`,
          posX,
          posZ,
          cropState,
        });
      }
    }
    return items;
  }, [gridData, gridSize, week]);

  const previewData = useMemo(() => {
    if (!selectedItem || !hoveredCell) return null;
    const { x, z } = hoveredCell;
    const rotation = selectedItem === 'road-bridge' ? getBridgeRotation(gridData, x, z, previewRotation)
      : selectedItem === 'stall-chicken' ? getChickenStallRotation(gridData, x, z, previewRotation) : previewRotation;
    const size = getFarmItemSize(selectedItem, rotation);
    const placementError = getFarmPlacementError(gridData, x, z, selectedItem, previewRotation);
    const affordability = checkItemAffordability(selectedItem);
    const valid = !placementError && (affordability.canAfford);
    const posX = x - gridSize / 2 + size.width / 2;
    const posZ = z - gridSize / 2 + size.depth / 2;
    const color = !valid ? '#ff8b7b' : '#90e1ff';
    const def = getFarmItemDef(selectedItem);
    const front = def.category === 'building' || selectedItem.startsWith('stall-') ? def.size.depth / 2 : null;
    return { size, valid, posX, posZ, rotation, color, front };
  }, [selectedItem, hoveredCell, gridData, gridSize, previewRotation, checkItemAffordability]);

  const hoveredTile = hoveredCell && gridData[hoveredCell.z]?.[hoveredCell.x];
  const demolishAnchor = isDemolishMode && hoveredTile?.type ? hoveredTile.occupiedBy ?? hoveredCell : null;
  const demolishTile = demolishAnchor && gridData[demolishAnchor.z]?.[demolishAnchor.x];
  const demolishSize = demolishTile?.type ? getFarmItemSize(demolishTile.type, demolishTile.rotation) : null;
  const buildMode = Boolean(selectedItem || isDemolishMode);

  return (
    <div style={{position:'absolute',inset:0}}
      onPointerDownCapture={event => {
        const gesture = gestureRef.current;
        if (gesture.pointers.size === 0) {
          gesture.dragged = false;
          gesture.x = event.clientX; gesture.y = event.clientY;
        }
        gesture.pointers.add(event.pointerId);
        if (gesture.pointers.size > 1) gesture.dragged = true;
      }}
      onPointerMoveCapture={event => {
        const gesture = gestureRef.current;
        if (gesture.pointers.size && Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 6) gesture.dragged = true;
      }}
      onPointerUpCapture={event => {
        const gesture = gestureRef.current;
        gesture.pointers.delete(event.pointerId);
        if (event.button === 2 && !gesture.dragged && (selectedItem || isDemolishMode)) onCancelMode();
      }}
      onContextMenuCapture={event => {
        // Right drag rotates; cancel construction only after an actual right click.
        event.preventDefault();
        event.stopPropagation();
      }}
      onPointerCancelCapture={event => {
        gestureRef.current.pointers.delete(event.pointerId);
        gestureRef.current.dragged = true;
      }}>
      <Canvas shadows={graphics.shadows} camera={{ position: [0, 18, 22], fov: 45, near: 0.1, far: 350 }}
        dpr={[Math.min(1, graphics.dpr), graphics.dpr]}>
        <Suspense fallback={null}>
          <FarmPerformanceMonitor level={graphicsLevel} onSample={onPerformance} />
          <SceneEnvironmentSync skyColor={seasonTheme.skyColor} onReady={onCameraReady} />
          <fog attach="fog" args={[seasonTheme.skyColor, 40, 175]} />

          <ambientLight intensity={0.38} />
          <hemisphereLight args={[seasonTheme.skyColor, '#a08b6e', 0.72]} />
          <directionalLight
            key={graphics.shadowMapSize}
            castShadow={graphics.shadows}
            position={[20, 28, 16]}
            intensity={1.65}
            color={seasonTheme.lightColor}
            shadow-mapSize={[graphics.shadowMapSize, graphics.shadowMapSize]}
            shadow-camera-left={-Math.max(60, gridSize * 0.8)}
            shadow-camera-right={Math.max(60, gridSize * 0.8)}
            shadow-camera-top={Math.max(60, gridSize * 0.8)}
            shadow-camera-bottom={-Math.max(60, gridSize * 0.8)}
            shadow-camera-near={1}
            shadow-camera-far={Math.max(160, gridSize * 3.5)}
          />

          <FarmCameraNavigation controlsRef={controlsRef} gridSize={gridSize} />

          {/* Äußere endlose Wiese in alle Richtungen */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]} receiveShadow>
            <planeGeometry args={[1400, 1400]} />
            <meshStandardMaterial color={seasonTheme.foliagePrimary} roughness={0.96} />
          </mesh>

          {/* Bebaubare, freigeschaltete Hofland-Felder im Besitz des Spielers */}
          {ownedTiles.map((tile) => (
            <mesh
              key={`owned-${tile.x}-${tile.z}`}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[tile.posX, 0.002, tile.posZ]}
              receiveShadow
            >
              <planeGeometry args={[1.0, 1.0]} />
              <meshStandardMaterial color={seasonTheme.groundColor} roughness={0.92} />
            </mesh>
          ))}

          <FarmWaterTerrain3D grid={gridData} gridSize={gridSize} />
          <FarmRockTerrain3D grid={gridData} gridSize={gridSize}
            onRockPointerDown={event => { pointerDownPosRef.current = { x: event.clientX, y: event.clientY }; }}
            onRockHover={(x, z) => { if (x >= 0 && z >= 0 && x < gridSize && z < gridSize) setHoveredCell({ x, z }); }}
            onRockClick={(x, z, event) => { if (!isDragEvent(event) && x >= 0 && z >= 0 && x < gridSize && z < gridSize) onCellClick(x, z); }} />

          {/* Der schützende Hofzaun um den gesamten Besitz */}
          <FarmPerimeterFence3D
            segments={perimeterFence.segments}
            posts={perimeterFence.posts}
          />

          {/* Individuelle Weidezäune um alle zusammenhängenden Weideflächen */}
          <PastureFences3D clusters={pastureClusters} />

          {/* Animierte Weidetiere, die auf den Weideflächen grasen & picken */}
          <PastureAnimals3D clusters={pastureClusters} gridSize={gridSize} />

          {/* Malerische Naturstaffage in der endlosen Wiese außerhalb des Hofes */}
          {DISTANT_SCENERY.filter(item => {
            if (item.type === 'rock') return false;
            const cell = gridData[Math.floor(item.z + gridSize / 2)]?.[Math.floor(item.x + gridSize / 2)]
              ?? { terrain: terrainAtWorld(Math.floor(item.x), Math.floor(item.z)) } as FarmGridCell;
            return !isWaterCell(cell) && !isRockCell(cell);
          }).map((item, idx) => (
            <group key={idx} position={[item.x, 0, item.z]} scale={item.scale}>
              {item.type === 'rock' ? (
                <mesh castShadow receiveShadow position={[0, 0.25, 0]} rotation={[0.4, 0.5, 0]}>
                  <dodecahedronGeometry args={[0.5, 0]} />
                  <meshStandardMaterial color="#78716c" roughness={0.9} />
                </mesh>
              ) : item.type === 'tree-pine' ? (
                <group>
                  <mesh castShadow position={[0, 0.5, 0]}>
                    <cylinderGeometry args={[0.08, 0.12, 1.0, 5]} />
                    <meshStandardMaterial color="#54351b" roughness={0.88} />
                  </mesh>
                  <mesh castShadow position={[0, 1.2, 0]}>
                    <coneGeometry args={[0.75, 1.0, 6]} />
                    <meshStandardMaterial color={seasonTheme.foliageSecondary} roughness={0.85} />
                  </mesh>
                  <mesh castShadow position={[0, 1.8, 0]}>
                    <coneGeometry args={[0.55, 0.85, 6]} />
                    <meshStandardMaterial color={seasonTheme.foliageSecondary} roughness={0.85} />
                  </mesh>
                </group>
              ) : (
                <group>
                  <mesh castShadow position={[0, 0.6, 0]}>
                    <cylinderGeometry args={[0.1, 0.14, 1.2, 6]} />
                    <meshStandardMaterial color="#54351b" roughness={0.88} />
                  </mesh>
                  <mesh castShadow position={[0, 1.7, 0]}>
                    <sphereGeometry args={[0.85, 7, 6]} />
                    <meshStandardMaterial color={seasonTheme.foliagePrimary} roughness={0.85} />
                  </mesh>
                </group>
              )}
            </group>
          ))}

          {/* Unsichtbare Klick- und Koordinaten-Ebene über der weiten Landschaft */}
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.005, 0]}
            visible={false}
            onPointerDown={(e) => {
              pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerMove={(e) => {
              setHoveredCell(worldToCell(e.point));
            }}
            onPointerOut={() => setHoveredCell(null)}
            onClick={(e) => {
              e.stopPropagation();
              if (isDragEvent(e)) return;
              const cell = worldToCell(e.point);
              if (cell) onCellClick(cell.x, cell.z);
            }}
            onContextMenu={(e) => {
              if (selectedItem || isDemolishMode) {
                e.nativeEvent.preventDefault();
                onCancelMode();
              }
            }}
          >
            <planeGeometry args={[Math.max(600, gridSize * 3), Math.max(600, gridSize * 3)]} />
          </mesh>

          {(showGrid || buildMode) && (
            <Grid
              args={[gridSize, gridSize]}
              position={[0, 0.022, 0]}
              cellSize={1}
              cellThickness={buildMode ? 0.8 : 0.5}
              cellColor="#e4ede1"
              sectionSize={5}
              sectionThickness={buildMode ? 1 : 0.65}
              sectionColor="#d0dfcb"
              fadeDistance={buildMode ? 36 : 28}
              fadeStrength={1.25}
            />
          )}

          {/* Kauf-Vorschau beim Überfahren einer kaufbaren Randwiese */}
          {hoveredIsBuyable && hoveredCell && (
            <group position={[hoveredCell.x - gridSize / 2 + 0.5, 0, hoveredCell.z - gridSize / 2 + 0.5]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.065, 0]}>
                <planeGeometry args={[0.96, 0.96]} />
                <meshBasicMaterial color="#f59e0b" transparent opacity={0.35} depthWrite={false} />
              </mesh>
              <Html position={[0, 0.45, 0]} center pointerEvents="none" distanceFactor={14}>
                <div style={{display:'flex',gap:5,alignItems:'center',padding:8,background:'white',borderRadius:8,whiteSpace:'nowrap'}}>
                  <Coins className="w-3.5 h-3.5 farm-text shrink-0" />
                  <span>{landLabel}: {nextFieldCost.toLocaleString()}</span>
                </div>
              </Html>
            </group>
          )}

          {/* Dezenter Kachel-Fokus auf eigenem Land beim Überfahren mit der Maus */}
          {hoveredCell && !hoveredIsBuyable && !buildMode && (
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              position={[
                hoveredCell.x - gridSize / 2 + 0.5,
                0.065,
                hoveredCell.z - gridSize / 2 + 0.5,
              ]}
            >
              <planeGeometry args={[0.96, 0.96]} />
              <meshBasicMaterial
                color="#ffffff"
                transparent
                opacity={0.18}
                depthWrite={false}
              />
            </mesh>
          )}

      {/* Platzierte Farm-Objekte */}
      {placedItems.map((item) => (
        <group
          key={item.buildingId}
          onPointerDown={(e) => {
            pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={isDemolishMode ? (e) => {
            e.stopPropagation();
            setHoveredCell({ x: item.x, z: item.z });
          } : undefined}
          onPointerOut={isDemolishMode ? () => setHoveredCell(null) : undefined}
          onClick={(e) => {
            if (selectedItem) return;
            e.stopPropagation();
            if (isDragEvent(e)) return;
            onCellClick(item.x, item.z);
          }}
        >
          <ProceduralFarmModel
            type={item.type}
            position={[item.posX, 0, item.posZ]}
            rotation={item.rotation}
            cropState={item.cropState}
            seasonTheme={seasonTheme}
            gridData={gridData}
            gridX={item.x}
            gridZ={item.z}
            onRightClick={(e) => {
              if (selectedItem || isDemolishMode) {
                e.nativeEvent?.preventDefault?.();
                onCancelMode();
              }
            }}
          />
        </group>
      ))}

      {demolishAnchor && demolishSize && (
        <FarmBuildFootprint
          posX={demolishAnchor.x - gridSize / 2 + demolishSize.width / 2}
          posZ={demolishAnchor.z - gridSize / 2 + demolishSize.depth / 2}
          size={demolishSize}
          color="#ff8b7b"
        />
      )}

      {selectedItem && hoveredCell && previewData && (
        <group>
          
          <FarmBuildFootprint posX={previewData.posX} posZ={previewData.posZ} size={previewData.size} color={previewData.color} />
          {previewData.front !== null && (
            <group position={[previewData.posX, 0.088, previewData.posZ]} rotation={[0, THREE.MathUtils.degToRad(previewData.rotation), 0]}>
              <Line points={[
                [-0.19, 0, previewData.front - 0.145], [0, 0, previewData.front - 0.052], [0.19, 0, previewData.front - 0.145],
              ]} color={previewData.color} lineWidth={3} depthWrite={false} toneMapped={false} raycast={() => null} />
            </group>
          )}
          <ProceduralFarmModel
            type={selectedItem}
            position={[previewData.posX, 0, previewData.posZ]}
            rotation={previewRotation}
            cropState="ripe"
            seasonTheme={seasonTheme}
            isPreview
            isInvalid={!previewData.valid}
            gridData={gridData}
            gridX={hoveredCell.x}
            gridZ={hoveredCell.z}
          />
        </group>
      )}

      {/* 3D Ernte-Effekte */}
      {harvestEffects.map((eff) => (
        <HarvestParticleBurst
          key={eff.id}
          position={[eff.posX, 0.05, eff.posZ]}
          reward={eff.reward}
          onComplete={() => onEffectComplete?.(eff.id)}
        />
      ))}
        </Suspense>
      </Canvas>
    </div>
  );
}
