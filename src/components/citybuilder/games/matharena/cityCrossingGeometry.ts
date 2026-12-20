import { CylinderGeometry, ExtrudeGeometry, Shape } from "three";
import { crossingBarrier } from "@/components/arena/cityCrossings";
import { coloredGeometry } from "./cityColoredGeometry";
import { RAIL_HALF_GAUGE, RAIL_LANE_OFFSET } from "./cityRailPaths";

const asphalt = "#666b80";
const pavement = "#e0ddd4";
const stripe = "#f5edd8";
const deckHeight = 0.055;
const approachStart = 0.24;
const railCentres = [-RAIL_LANE_OFFSET - RAIL_HALF_GAUGE, -RAIL_LANE_OFFSET + RAIL_HALF_GAUGE,
  RAIL_LANE_OFFSET - RAIL_HALF_GAUGE, RAIL_LANE_OFFSET + RAIL_HALF_GAUGE];

export function createCrossingDeckGeometry() {
  const { add, box, finish } = coloredGeometry();
  const surfaceAt = (z: number) => deckHeight + (0.010 - deckHeight) * (z - approachStart) / (0.5 - approachStart);
  box("#514f4d", 0, 0.024, 0, 1, 0.048, approachStart * 2);

  for (const side of [-1, 1]) {
    function approach(color: string, x: number, width: number, height: number) {
      const shape = new Shape().moveTo(approachStart * side, 0);
      shape.lineTo(0.5 * side, 0);
      shape.lineTo(0.5 * side, 0.010 + height);
      shape.lineTo(approachStart * side, deckHeight);
      shape.closePath();
      add(new ExtrudeGeometry(shape, { depth: width, bevelEnabled: false })
        .translate(0, 0, -width / 2).rotateY(-Math.PI / 2).translate(x, 0, 0), color);
    }
    const slope = Math.atan((0.010 - deckHeight) / (0.5 - approachStart));
    function marking(color: string, x: number, along: number, w: number, d: number, extra = 0.001) {
      box(color, x, surfaceAt(along) + extra, side * along, d / Math.cos(slope), 0.001, w, -Math.PI / 2, slope * side);
    }
    approach(asphalt, 0, 0.7, 0);
    marking(stripe, -side * 0.174, 0.466, 0.305, 0.020);
    marking(stripe, 0, 0.402, 0.013, 0.153);
    for (const edge of [-1, 1]) {
      approach(pavement, edge * 0.425, 0.15, 0.010);
      marking("#929ab4", edge * 0.320, 0.369, 0.008, 0.230);
      const studHeight = 0.010 * (0.406 - approachStart) / (0.5 - approachStart);
      for (let stud = -2; stud <= 2; stud++) {
        marking("#c5a274", edge * 0.425 + stud * 0.020, 0.406, 0.016, 0.057, studHeight + 0.0016);
      }
    }
  }

  // Separate rubber panels leave a channel on each side of the rail head.
  const edges = [-approachStart, ...railCentres.flatMap(z => [z - 0.012, z + 0.012]), approachStart];
  for (let i = 1; i < edges.length; i += 2) {
    const z = (edges[i] + edges[i - 1]) / 2;
    const depth = edges[i] - edges[i - 1];
    for (let panel = 0; panel < 6; panel++) {
      const width = 0.7 / 6;
      box(panel % 2 ? "#5c5b59" : "#656360", (panel + 0.5) * width - 0.35, deckHeight - 0.004,
        z, width - 0.003, 0.008, depth - 0.002);
    }
    for (const side of [-1, 1]) {
      box("#bfb6a5", side * 0.425, deckHeight - 0.004, z, 0.15, 0.008, depth - 0.002);
    }
  }
  return finish();
}

export const crossingBeaconOffsets = [-0.023, 0.023];

export function createCrossingPostGeometry() {
  const { add, box, finish } = coloredGeometry();
  box("#a8a397", 0, 0.013, 0, crossingBarrier.postWidth, 0.026, crossingBarrier.postDepth);
  box("#d5d0bb", 0, 0.086, 0, crossingBarrier.postWidth - 0.006, 0.125, crossingBarrier.postDepth - 0.006);
  box("#597174", 0, 0.080, 0.030, 0.037, 0.063, 0.005);
  box("#dfba72", 0, 0.121, 0.031, 0.035, 0.013, 0.005);
  box("#526065", 0, 0.226, 0, 0.023, 0.189, 0.026);
  box("#353d42", 0, 0.272, 0.019, 0.104, 0.049, 0.018);
  for (const x of crossingBeaconOffsets) {
    add(new CylinderGeometry(0.019, 0.022, 0.019, 12).rotateX(Math.PI / 2).translate(x, 0.270, 0.034), "#393a39");
    box("#393a39", x, 0.288, 0.041, 0.036, 0.007, 0.017);
  }
  for (const pitch of [-Math.PI / 4, Math.PI / 4]) {
    box("#ae4135", 0, 0.340, 0.023, 0.117, 0.026, 0.012, 0, pitch);
    box("#f4eedc", 0, 0.340, 0.031, 0.086, 0.014, 0.005, 0, pitch);
  }
  return finish();
}

export function createCrossingArmGeometry() {
  const { box, finish } = coloredGeometry();
  const length = crossingBarrier.width / 8;
  const halfDepth = crossingBarrier.thickness / 2;
  for (let index = 0; index < 8; index++) {
    const x = (index + 0.5) * length;
    box(index % 2 ? "#ba3c36" : "#f2eee2", x, 0, 0, length, 0.024, crossingBarrier.thickness);
    if (index % 2 === 0) {
      for (const side of [-1, 1]) {
        box("#e9bf73", x, -0.003, side * halfDepth, length * 0.57, 0.006, 0.002);
      }
    }
  }
  return finish();
}
