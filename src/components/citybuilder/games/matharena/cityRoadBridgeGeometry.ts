import { CylinderGeometry } from "three";
import { getBridgeSupportBoxes } from "./cityBridgeSupports";
import { coloredGeometry } from "./cityColoredGeometry";
import type { InfrastructureStyle } from "./cityInfrastructureStyles";

export type RoadBridgeSpan = "ground" | "overland" | "water";
export const ROAD_BRIDGE_DECK = 0.5;
export const ROAD_BRIDGE_UNDERSIDE = 0.43;
export const ROAD_BRIDGE_RAIL = { offset: 0.459, width: 0.060 };

const bridgeFinishes = [
  { steel: "#337a9a", cap: "#71acc2", dry: "#686963", dryCap: "#e4d7b8", concrete: "#a5aaab" },
  { steel: "#426856", cap: "#83a287", dry: "#426856", dryCap: "#92a48a", concrete: "#b1ae9c" },
  { steel: "#ab6842", cap: "#d8a775", dry: "#825847", dryCap: "#dfc19d", concrete: "#b6a690" },
] as const;

const bridgeProfiles = [
  [[-0.472, 0.58], [-0.35, 0.711], [-0.18, 0.799], [0, 0.824], [0.18, 0.799], [0.35, 0.711], [0.472, 0.58]],
  [[-0.472, 0.59], [-0.332, 0.785], [0.332, 0.785], [0.472, 0.59]],
  [[-0.472, 0.60], [-0.31, 0.688], [0, 0.736], [0.31, 0.688], [0.472, 0.60]],
] as const;

export function createRoadBridgeGeometry(span: RoadBridgeSpan, style: InfrastructureStyle = 0) {
  const { add, box, finish } = coloredGeometry();
  const underside = ROAD_BRIDGE_UNDERSIDE;
  const wet = span === "water";
  const finishStyle = bridgeFinishes[style];
  const concrete = !wet && style === 0 ? "#b9b5a8" : finishStyle.concrete;
  const rail = wet ? finishStyle.steel : finishStyle.dry;
  const cap = wet ? finishStyle.cap : finishStyle.dryCap;
  function brace(color: string, z: number, x1: number, y1: number, x2: number, y2: number, width: number) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    box(color, (x1 + x2) / 2, (y1 + y2) / 2, z,
      Math.hypot(dx, dy) + 0.012, width, width, 0, Math.atan2(dy, dx));
  }

  box(concrete, 0, (ROAD_BRIDGE_DECK + underside) / 2, 0, 1, ROAD_BRIDGE_DECK - underside, 0.9);
  for (const part of getBridgeSupportBoxes(underside, span)) {
    box(part.color, part.x, part.y, part.z, part.width, part.height, part.depth);
  }

  for (const side of [-1, 1]) {
    const z = side * ROAD_BRIDGE_RAIL.offset;
    box(concrete, 0, 0.543, z, 1, 0.065, 0.058);
    box(cap, 0, 0.581, z, 1, 0.018, ROAD_BRIDGE_RAIL.width);
    for (const x of [-0.376, 0.376]) {
      box(rail, x, 0.552, z - side * 0.032, 0.048, 0.031, 0.010);
      box("#ebce8a", x, 0.552, z - side * 0.038, 0.033, 0.013, 0.007);
    }
    if (wet) {
      // The bow sits above the deck, leaving the full waterway free below.
      const arc = bridgeProfiles[style];
      for (let index = 1; index < arc.length; index++) {
        const [startX, startY] = arc[index - 1];
        const [endX, endY] = arc[index];
        brace(rail, z, startX, startY, endX, endY, 0.032);
      }
      for (const [x, y] of arc.slice(1, -1)) {
        box(rail, x, (0.586 + y) / 2, z, 0.014, y - 0.586, 0.022);
      }
      for (const [x, y] of arc) {
        box(cap, x, y, z + side * 0.012, 0.031, 0.026, 0.012);
        for (const dx of [-0.0075, 0.0075]) {
          add(new CylinderGeometry(0.004, 0.005, 0.005, 7).rotateX(Math.PI / 2)
            .translate(x + dx, y, z + side * 0.020), rail);
        }
      }
      if (style === 1) {
        brace(rail, z, -0.332, 0.785, 0, 0.59, 0.024);
        brace(rail, z, 0, 0.59, 0.332, 0.785, 0.024);
        box(cap, 0, 0.704, z, 0.017, 0.164, 0.022);
      }
    } else {
      box(rail, 0, 0.653, z, 1, 0.019, 0.028);
      for (const x of style === 1 ? [-0.45, -0.15, 0.15, 0.45] : [-0.458, -0.23, 0, 0.23, 0.458]) {
        box(rail, x, 0.616, z, style === 2 ? 0.049 : 0.022, 0.073, 0.027);
      }
      if (style === 1) box(rail, 0, 0.617, z, 1, 0.013, 0.020);
      for (const x of [-0.38, 0.38]) {
        box("#bad2cf", x, 0.557, z + side * 0.031, 0.034, 0.018, 0.006);
      }
    }
  }
  return finish();
}
