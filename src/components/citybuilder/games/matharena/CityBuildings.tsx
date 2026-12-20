"use client";

import type { ThreeEvent } from "@react-three/fiber";
import BuildingModel from "@/components/arena/digitalarena/BuildingModel";
import { getBuildingSize } from "@/components/arena/digitalarena/buildingData";
import type { GridCell } from "@/components/arena/digitalarena/types";
import { getPlacedCityPlot } from "@/components/arena/civicPlots";
import { isRailBuilding } from "@/components/arena/cityRailTypes";
import CityRoadBridge from "./CityRoadBridge";
import type { InfrastructureStyle } from "./cityInfrastructureStyles";
import { isCityBuildingAnchor } from "./cityPopulation";
import type { CityRailwayLayout } from "./cityRail";
import { getAutomaticRoadModel } from "./cityRoads";
import { getRoadBridgeSpan } from "./cityWater";

export default function CityBuildings({ grid, gridSize, railway, styles, onRightClick }: {
  grid: GridCell[][];
  gridSize: number;
  railway?: CityRailwayLayout | null;
  styles: ReadonlyMap<string, InfrastructureStyle>;
  onRightClick?: (x: number, z: number, event: ThreeEvent<MouseEvent>) => void;
}) {
  return grid.map((row, z) => row.map((cell, x) => {
    if (!isCityBuildingAnchor(cell) || cell.type === "water" || isRailBuilding(cell.type)) return null;
    const { width, depth, legacyCivic, legacyHighway, fitScale } = getPlacedCityPlot(grid, x, z, cell.type, getBuildingSize(cell.type));
    const position: [number, number, number] = [x - gridSize / 2 + width / 2, 0, z - gridSize / 2 + depth / 2];
    const key = `${x}:${z}`;
    const infrastructureStyle = styles.get(key);
    const handleRightClick = onRightClick && ((event: ThreeEvent<MouseEvent>) => onRightClick(x, z, event));
    if (cell.type === "road-bridge") {
      const span = getRoadBridgeSpan(cell, railway?.tiles.get(key)?.fixedAxis);
      return <CityRoadBridge key={key} position={position} rotation={cell.rotation} span={span}
        infrastructureStyle={infrastructureStyle} onRightClick={handleRightClick} />;
    }

    const roadModel = getAutomaticRoadModel(grid, { x, z }, cell.rotation, cell.type);
    return <BuildingModel key={key} type={roadModel?.type ?? cell.type} position={position}
      rotation={roadModel?.rotation ?? cell.rotation} legacyCivic={legacyCivic} legacyHighway={legacyHighway}
      fitScale={fitScale} infrastructureStyle={infrastructureStyle} onRightClick={handleRightClick} />;
  }));
}
