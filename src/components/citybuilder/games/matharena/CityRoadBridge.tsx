"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { MathUtils } from "three";
import BuildingModel from "@/components/arena/digitalarena/BuildingModel";
import { createRoadBridgeGeometry, ROAD_BRIDGE_DECK, type RoadBridgeSpan } from "./cityRoadBridgeGeometry";
import { infrastructureStyles, type InfrastructureStyle } from "./cityInfrastructureStyles";

const bridgeGeometry = {
  ground: infrastructureStyles.map(style => createRoadBridgeGeometry("ground", style)),
  overland: infrastructureStyles.map(style => createRoadBridgeGeometry("overland", style)),
  water: infrastructureStyles.map(style => createRoadBridgeGeometry("water", style)),
};

interface CityRoadBridgeProps {
  position: [number, number, number];
  rotation: number;
  span: RoadBridgeSpan;
  onRightClick?: (event: ThreeEvent<MouseEvent>) => void;
  isPreview?: boolean;
  isInvalid?: boolean;
  infrastructureStyle?: InfrastructureStyle;
}

export default function CityRoadBridge({ position, rotation, span, onRightClick, isPreview, isInvalid, infrastructureStyle = 0 }: CityRoadBridgeProps) {
  // Match the dry bridge's orientation and the half-tile rise of the ramp model.
  return (
    <group position={position} rotation={[0, MathUtils.degToRad(rotation + 90), 0]} onContextMenu={onRightClick}>
      <BuildingModel type="road-straight" position={[0, ROAD_BRIDGE_DECK, 0]} rotation={0}
        isPreview={isPreview} isInvalid={isInvalid} />
      <mesh geometry={bridgeGeometry[span][infrastructureStyle]} castShadow={!isPreview} receiveShadow>
        <meshStandardMaterial vertexColors color={isInvalid ? "#fa827a" : "#ffffff"} roughness={0.75}
          transparent={isPreview} opacity={isPreview ? 0.65 : 1} depthWrite={!isPreview} />
      </mesh>
    </group>
  );
}
