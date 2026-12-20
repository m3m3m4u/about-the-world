'use client';
import { useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import { MOUSE, type Vector3 } from 'three';
import type { BuildingType, GridCell } from '../arena/digitalarena/types';
import { getBuildingSize } from '../arena/digitalarena/buildingData';
import { createCrossingSignalState } from '../arena/cityCrossings';
import { CityGraphicsScene } from '../arena/CityGraphics';
import CityTerrain from '../citybuilder/games/matharena/CityTerrain';
import CityBuildings from '../citybuilder/games/matharena/CityBuildings';
import CityTraffic from '../citybuilder/games/matharena/CityTraffic';
import CityRailway from '../citybuilder/games/matharena/CityRailway';
import CityWaterfront from '../citybuilder/games/matharena/CityWaterfront';
import { getCityRailway } from '../citybuilder/games/matharena/cityRail';
import { getCityTrafficLayout } from '../citybuilder/games/matharena/cityTrafficLayout';
import { getCityInfrastructureStyles } from '../citybuilder/games/matharena/cityInfrastructureStyles';
import { getCityFerryRoutes, getCityShipping } from '../citybuilder/games/matharena/cityShipping';
import { getTransitService, readTransitFleet } from '../citybuilder/games/matharena/cityTransit';
import { getCityPlacementIssue } from '../citybuilder/games/matharena/cityPlacement';

function Landscape({ grid }: { grid: GridCell[][] }) {
  const signals = useRef(createCrossingSignalState());
  const railway = useMemo(() => getCityRailway(grid), [grid]);
  const traffic = useMemo(() => getCityTrafficLayout(grid), [grid]);
  const styles = useMemo(() => getCityInfrastructureStyles(grid), [grid]);
  // In free play, vehicles start running automatically when a route is complete.
  const transit = useMemo(
    () =>
      getTransitService(
        railway,
        traffic,
        readTransitFleet({ regional: 2, cityBus: 3, cargoShip: 2, carFerry: 2 }),
        getCityShipping(grid),
        getCityFerryRoutes(grid),
      ),
    [railway, traffic, grid],
  );
  return (
    <>
      <CityTerrain size={grid.length} color="#82a674" />
      <CityWaterfront grid={grid} gridSize={grid.length} ships={transit.ships} ferries={transit.ferries} />
      <CityBuildings grid={grid} gridSize={grid.length} railway={railway} styles={styles} />
      <CityTraffic layout={traffic} busRoutes={transit.buses} signals={signals} />
      <CityRailway
        layout={railway}
        trains={transit.trains}
        signals={signals}
        gridSize={grid.length}
        styles={styles}
      />
    </>
  );
}

export default function CityScene({
  showGrid,
  controls,
  grid,
  selected,
  rotate,
  onCell,
  remove,
}: {
  showGrid: boolean;
  controls: React.RefObject<import('three-stdlib').OrbitControls | null>;
  grid: GridCell[][];
  selected: BuildingType | null;
  rotate: number;
  onCell: (x: number, z: number) => void;
  remove: boolean;
}) {
  const [level, setLevel] = useState(2);
  const [hover, setHover] = useState<{ x: number; z: number } | null>(null);
  const size = grid.length;
  const cell = (p: Vector3) => ({ x: Math.floor(p.x + size / 2), z: Math.floor(p.z + size / 2) });
  const { width, depth } = selected ? getBuildingSize(selected, rotate) : { width: 1, depth: 1 };
  const invalid = hover && selected && getCityPlacementIssue(grid, hover.x, hover.z, selected, rotate);
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [7, 9, 11], fov: 44, near: 0.3, far: 220 }}>
      <color attach="background" args={['#dcedf3']} />
      <fog attach="fog" args={['#dcedf3', 32, 98]} />
      <hemisphereLight intensity={1.85} groundColor="#c5b598" />
      <directionalLight position={[6, 14, 9]} intensity={2.1} />
      <CityGraphicsScene mode="auto" level={level} onAutoLevelChange={setLevel}>
        <Landscape grid={grid} />
      </CityGraphicsScene>
      <OrbitControls
        ref={controls}
        makeDefault
        maxPolarAngle={1.35}
        minDistance={3}
        maxDistance={54}
        mouseButtons={{ LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE }}
      />
      {(showGrid || selected || remove) && (
        <Grid
          args={[size, size]}
          position={[0, 0.023, 0]}
          cellColor="#e9f4dc"
          sectionColor="#dae8d2"
          sectionSize={5}
          fadeDistance={65}
        />
      )}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
        onPointerMove={(e) => setHover(cell(e.point))}
        onPointerOut={() => setHover(null)}
        onClick={(e) => {
          if (e.delta > 5) return;
          const { x, z } = cell(e.point);
          onCell(x, z);
        }}
      >
        <planeGeometry args={[size, size]} />
      </mesh>
      {hover && (selected || remove) && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[hover.x - size / 2 + width / 2, 0.09, hover.z - size / 2 + depth / 2]}
        >
          <planeGeometry args={[width, depth]} />
          <meshBasicMaterial
            transparent
            opacity={0.55}
            depthTest={false}
            color={invalid || remove ? '#fa654c' : '#56eefa'}
          />
        </mesh>
      )}
    </Canvas>
  );
}
