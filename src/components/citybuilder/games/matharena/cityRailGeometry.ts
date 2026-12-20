import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, PlaneGeometry, Shape } from "three";
import { isRailStop } from "@/components/arena/cityRailTypes";
import { drawCityLettering } from "@/components/arena/cityModelLettering.mjs";
import { oppositeRailDirection, RAIL_BRIDGE_HEIGHT, railShapePairs, railVectors, type RailTile } from "./cityRail";
import { getRailCurve, offsetRail, railPlatformDeckLength, RAIL_HALF_GAUGE, RAIL_LANE_OFFSET, RAIL_SURFACE } from "./cityRailPaths";
import { getBridgeSupportBoxes } from "./cityBridgeSupports";
import { railPlatformBoard } from "./cityRailBoardState";

import { coloredGeometry } from "./cityColoredGeometry";
import type { InfrastructureStyle } from "./cityInfrastructureStyles";

const railBridgeStyles = [
  { steel: "#7e4037", trim: "#a8624c", height: 0.237 },
  { steel: "#345961", trim: "#75a0a4", height: 0.215 },
  { steel: "#5e604c", trim: "#a6a482", height: 0.175 },
] as const;
const stationStyles = [
  { wall: "#e3c59a", roof: ["#ae5c49", "#b96350", "#a95745", "#b8674f"], edge: "#984e3d", ridge: "#a65343", tiles: ["#bc6d53", "#cb8066"], tower: "#ae7458", canopy: "#55665d", ribs: "#b0aa83", frame: "#465a4d" },
  { wall: "#bd7965", roof: ["#455562", "#536775", "#495d6d", "#617180"], edge: "#45505a", ridge: "#4b5c6e", tiles: ["#5d7084", "#6a7b8b"], tower: "#a26558", canopy: "#43647b", ribs: "#acccd2", frame: "#344955" },
  { wall: "#cfdbbd", roof: ["#637350", "#74845d", "#5a7055", "#879568"], edge: "#4e644e", ridge: "#567354", tiles: ["#70875d", "#94a17b"], tower: "#aab18f", canopy: "#847759", ribs: "#d4bf93", frame: "#726650" },
] as const;
const stopStyles = [
  { canopy: "#718b9c", ribs: "#bacbd3", frame: "#384d61", fascia: "#d49843", glass: "#81acc4", rise: 0.042 },
  { canopy: "#617e6a", ribs: "#a7bd9b", frame: "#3d5a50", fascia: "#c5ab76", glass: "#8bac9f", rise: 0.026 },
  { canopy: "#986750", ribs: "#d8b198", frame: "#665045", fascia: "#dab078", glass: "#8ca3a9", rise: 0.060 },
] as const;

// Cross sections are ordered across the rails. Open undersides are buried in the track bed.
const ballastSection = [[-0.115, 0.002], [-0.097, 0.028], [0.097, 0.028], [0.115, 0.002]] as const;
const railSection = [[-0.0115, 0.046], [-0.0035, 0.053], [-0.006, RAIL_SURFACE],
  [0.006, RAIL_SURFACE], [0.0035, 0.053], [0.0115, 0.046]] as const;
const ballastFaces = ["#69665e", "#857e71", "#69665e"];
const railFaces = ["#6f6760", "#484e53", "#b8c5c6", "#484e53", "#6f6760"];

export function createRailTileGeometry(tile: RailTile, style: InfrastructureStyle = 0, highDetail = false,
  addGlass?: (geometry: BufferGeometry, color: string) => void) {
  const { add, box, finish } = coloredGeometry();
  const local = { ...tile, x: -tile.width / 2, z: -tile.depth / 2 };
  const ties = new Set<string>();
  const switching = tile.connections.length > 2;
  const crossing = tile.type === "rail-crossing";
  if (switching) box("#7d776d", 0, 0.011, 0, 0.76, 0.021, 0.76);

  function sweep(curve: ReturnType<typeof getRailCurve>, center: number,
    profile: readonly (readonly [number, number])[], colors: readonly string[], depthBias: number) {
    const rings = curve.map(sample => {
      // Separate overlapping routes inside a turnout, but keep their end heights identical.
      const taper = Math.min(1, Math.max(0, (0.50 - Math.max(Math.abs(sample.x), Math.abs(sample.z))) * 12));
      return profile.map(([across, height]) => {
        const { x, y, z } = offsetRail(sample, center + across);
        return [x, y + height - depthBias * taper, z];
      });
    });
    for (let face = 0; face < colors.length; face++) {
      const vertices: number[] = [];
      for (let i = 1; i < rings.length; i++) {
        const [from, to] = [rings[i - 1], rings[i]];
        vertices.push(...from[face], ...from[face + 1], ...to[face + 1], ...from[face], ...to[face + 1], ...to[face]);
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(new Float32Array(vertices), 3));
      geometry.computeVertexNormals();
      add(geometry, colors[face]);
    }
  }

  for (const [route, [entry, exit]] of railShapePairs(local).entries()) {
    const curve = getRailCurve(local, entry, exit);
    const step = oppositeRailDirection(entry) === exit ? 1 : 2;
    const depthBias = switching ? route * 0.00035 : 0;
    for (const side of [-1, 1]) {
      const lane = side * RAIL_LANE_OFFSET;
      if (!crossing) {
        sweep(curve, lane, ballastSection, ballastFaces, depthBias);
        for (let i = step; i < curve.length - 1; i += step) {
          const sample = curve[i];
          const { x, y, z } = offsetRail(sample, lane);
          const tie = `${Math.round(x * 35)}:${Math.round(z * 35)}`;
          if (ties.has(tie) || (switching && Math.max(Math.abs(x), Math.abs(z)) < 0.27)) continue;
          ties.add(tie);
          const yaw = Math.atan2(-sample.dz, sample.dx);
          const pitch = Math.atan(sample.slope);
          const sleeper = switching ? "#655445" : i % 3 === 0 ? "#9e9484" : "#b3a896";
          box(sleeper, x, y + 0.036, z, 0.026, 0.014, 0.173, yaw, pitch);
          for (const gauge of [-RAIL_HALF_GAUGE, RAIL_HALF_GAUGE]) {
            const clip = offsetRail(sample, lane + gauge);
            box("#6d5951", clip.x, y + 0.045, clip.z, 0.020, 0.009, 0.029, yaw, pitch);
          }
          if (!switching) {
            const stone = offsetRail(sample, lane + (i % 3 === 0 ? -1 : 1) * 0.090);
            box(i % 4 === 0 ? "#ada18c" : "#6f6b63", stone.x, y + 0.028, stone.z, 0.018, 0.004, 0.010, yaw + 0.28, pitch);
          }
        }
      }
      for (const rail of [-RAIL_HALF_GAUGE, RAIL_HALF_GAUGE]) {
        sweep(curve, lane + rail, railSection, railFaces, depthBias);
      }
    }
  }

  if (switching) {
    // Keep the switching gear beside the pointwork, clear of the rolling stock.
    for (const side of [-1, 1]) {
      box("#5c5a51", side * 0.406, 0.018, side * 0.406, 0.095, 0.030, 0.067);
      box("#84867a", side * 0.406, 0.040, side * 0.406, 0.077, 0.018, 0.049);
      box("#ddac5b", side * 0.406, 0.050, side * 0.406, 0.052, 0.006, 0.026);
    }
  }
  if (tile.type === "rail-track" && !tile.fixedAxis && tile.connections.length === 1) {
    const end = railVectors[oppositeRailDirection(tile.connections[0])];
    const angle = Math.atan2(-end.z, end.x);
    for (const side of [-1, 1]) {
      const lane = side * RAIL_LANE_OFFSET;
      const part = (color: string, along: number, y: number, width: number, height: number, depth: number) => {
        box(color, along * end.x - lane * end.z, y, along * end.z + lane * end.x, width, height, depth, angle);
      };
      part("#535352", 0.410, 0.048, 0.057, 0.066, 0.132);
      part("#a65544", 0.414, 0.086, 0.039, 0.024, 0.148);
      part("#f0d7a8", 0.391, 0.086, 0.008, 0.012, 0.104);
    }
  }

  if (tile.type === "rail-ramp" || tile.type === "rail-bridge") {
    const angle = tile.rotation * Math.PI / 180;
    const deckWidth = 0.74;
    const deckTop = 0.024;
    const deckThickness = 0.109;
    const concrete = "#b4ac9a";
    const length = Math.max(tile.width, tile.depth);
    const deck = getRailCurve({ ...local, x: -length / 2, z: -0.5, width: length, depth: 1, rotation: 0 }, 2, 0);
    const bottom = (height: number) => Math.max(0, height + deckTop - deckThickness);
    const profile = new Shape().moveTo(deck[0].x, bottom(deck[0].y));
    for (const { x, y } of deck.slice(1)) profile.lineTo(x, bottom(y));
    for (const { x, y } of [...deck].reverse()) profile.lineTo(x, y + deckTop);
    profile.closePath();
    add(new ExtrudeGeometry(profile, { depth: deckWidth, bevelEnabled: false })
      .translate(0, 0, -deckWidth / 2).rotateY(angle), concrete);

    if (tile.type === "rail-bridge") {
      const { steel: girder, trim, height } = railBridgeStyles[style];
      for (const side of [-1, 1]) {
        const offset = side * 0.35;
        const member = (color: string, x: number, y: number, width: number, height: number, depth: number, pitch = 0) => {
          box(color, x * Math.cos(angle) + offset * Math.sin(angle), RAIL_BRIDGE_HEIGHT + y,
            offset * Math.cos(angle) - x * Math.sin(angle), width, height, depth, angle, pitch);
        };
        member(girder, 0, -0.02, 1, 0.117, 0.050);
        member(trim, 0, height, 0.94, 0.035, 0.042);
        for (const x of [-0.465, 0, 0.465]) {
          member(girder, x, (height + 0.043) / 2, 0.034, height - 0.027, 0.046);
        }
        // Alternating diagonals distinguish the truss from the road bridge's arch.
        const opening = height - 0.043;
        for (const [index, x] of [-0.353, -0.118, 0.118, 0.353].entries()) {
          const rise = (index % 2 === style % 2 ? 1 : -1) * opening;
          member(girder, x, (height + 0.043) / 2, Math.hypot(0.235, rise), 0.027, 0.032, Math.atan2(rise, 0.235));
        }
        if (style === 2) {
          for (const x of [-0.235, 0.235]) member(girder, x, 0.104, 0.025, 0.139, 0.039);
        }
        for (const x of [-0.465, -0.235, 0, 0.235, 0.465]) {
          member(trim, x, 0.045, 0.036, 0.073, 0.059);
          for (const y of [0.026, 0.060]) {
            add(new CylinderGeometry(0.007, 0.008, 0.006, 7).rotateX(Math.PI / 2)
              .translate(x, RAIL_BRIDGE_HEIGHT + y, side * 0.381).rotateY(angle), girder);
          }
        }
        for (const x of [-0.465, 0, 0.465]) {
          member(trim, x, height - 0.021, 0.054, 0.050, 0.053);
          for (const dx of [-0.013, 0.013]) {
            add(new CylinderGeometry(0.006, 0.007, 0.006, 7).rotateX(Math.PI / 2)
              .translate(x + dx, RAIL_BRIDGE_HEIGHT + height - 0.021, side * 0.377).rotateY(angle), girder);
          }
        }
        member(girder, 0, 0.045, 0.135, 0.048, 0.063);
        member("#eee0ad", 0, 0.045, 0.089, 0.019, 0.067);
      }
    } else {
      // Small precast lips follow the existing ramp profile; nothing protrudes into the wheel path.
      const { trim } = railBridgeStyles[style];
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      for (let index = 1; index < deck.length; index++) {
        const from = deck[index - 1];
        const to = deck[index];
        const run = to.x - from.x;
        if (run <= 0.006) continue;
        const rise = to.y - from.y;
        const x = (from.x + to.x) / 2;
        const y = (from.y + to.y) / 2 + deckTop - 0.007;
        for (const side of [-1, 1]) {
          const z = side * 0.366;
          box(trim, x * cos + z * sin, y, -x * sin + z * cos,
            Math.hypot(run, rise) - 0.006, 0.014, 0.021, angle, Math.atan2(rise, run));
        }
      }
    }
    // Ramps carry their uphill half on a pier instead of closing the space
    // underneath with a solid wedge. The low end rests on the ground.
    const support = tile.type === "rail-bridge" ? { x: 0, y: RAIL_BRIDGE_HEIGHT } : deck[Math.round((deck.length - 1) * 0.7)];
    const span = tile.overWater ? 'water' : tile.overRoad ? 'overland' : 'ground';
    for (const part of getBridgeSupportBoxes(bottom(support.y), span)) {
      const x = support.x + part.x;
      box(part.color, x * Math.cos(angle) + part.z * Math.sin(angle), part.y, part.z * Math.cos(angle) - x * Math.sin(angle),
        part.width, part.height, part.depth, angle);
    }
  }

  if (isRailStop(tile.type)) {
    const station = tile.type === "rail-station";
    const hasHall = station && tile.width === 2 && tile.depth === 2;
    const axis = tile.rotation % 180 === 0;
    const angle = tile.rotation * Math.PI / 180;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const facing = (color: string, x: number, y: number, z: number, w: number, h: number, d: number) => {
      box(color, x * cos + z * sin, y, -x * sin + z * cos, axis ? w : d, h, axis ? d : w);
    };
    const platform = (color: string, x: number, y: number, z: number, w: number, h: number, d: number) =>
      facing(color, x, y, z - (hasHall ? 0.5 : 0), w, h, d);
    const hallStyle = stationStyles[style];
    const stopStyle = stopStyles[style];
    function pane(x: number, y: number, z: number, width: number, height: number, color: string, side = 0) {
      if (!addGlass) return;
      addGlass(new PlaneGeometry(width, height).rotateY(side * Math.PI / 2).translate(x, y, z).rotateY(angle), color);
    }
    function windowWall(color: string, left: number, right: number, bottom: number, top: number, z: number,
      windows: readonly number[], width: number, sill: number, lintel: number) {
      const depth = 0.035;
      facing(color, (left + right) / 2, (bottom + sill) / 2, z, right - left, sill - bottom, depth);
      facing(color, (left + right) / 2, (lintel + top) / 2, z, right - left, top - lintel, depth);
      let end = left;
      for (const x of windows) {
        const start = x - width / 2;
        facing(color, (start + end) / 2, (sill + lintel) / 2, z, start - end, lintel - sill, depth);
        end = x + width / 2;
      }
      facing(color, (end + right) / 2, (sill + lintel) / 2, z, right - end, lintel - sill, depth);
    }
    const { canopy: roof, ribs: canopyTrim, frame: canopyFrame } = station ? hallStyle : stopStyle;
    const platformLength = railPlatformDeckLength(tile);
    for (const side of [-1, 1]) {
      platform("#a99e8d", 0, 0.039, side * 0.371, platformLength, 0.075, 0.218);
      platform("#d3c8b3", 0, 0.081, side * 0.371, platformLength, 0.017, 0.215);
      platform("#ecc77c", 0, 0.092, side * 0.277, platformLength - 0.08, 0.007, 0.021);
      for (const x of station ? [-0.62, -0.31, 0, 0.31, 0.62] : [-0.27, 0, 0.27]) {
        platform("#b7ad9a", x, 0.091, side * 0.379, 0.009, 0.004, 0.173);
        platform("#f6e1aa", x, 0.097, side * 0.278, 0.040, 0.004, 0.013);
      }
      const ticketHall = station && !hasHall && side === 1;
      const canopyCenter = ticketHall ? 0.31 : 0.02;
      const canopyLength = ticketHall ? 0.76 : station ? 1.34 : 0.48;
      const canopyHeight = station ? 0.36 : 0.295;
      if (highDetail) {
        const slabs = station ? 22 : 10;
        const length = platformLength / slabs;
        for (let slab = 0; slab < slabs; slab++) {
          const x = (slab + 0.5) * length - platformLength / 2;
          platform(slab % 3 ? "#d7cdb9" : "#c2b9a2", x, 0.092, side * 0.379, length - 0.007, 0.007, 0.169);
          for (const z of [0.273, 0.285]) {
            platform("#f4d396", x - length * 0.18, 0.099, side * z, 0.018, 0.007, 0.008);
            platform("#f4d396", x + length * 0.18, 0.099, side * z, 0.018, 0.007, 0.008);
          }
        }
        for (const x of station ? [-0.39, 0.44] : [-0.19]) {
          platform(canopyFrame, x, 0.194, side * 0.452, 0.065, 0.119, 0.043);
          platform("#d7decf", x, 0.222, side * 0.424, 0.044, 0.039, 0.014);
          platform("#c4a86d", x, 0.182, side * 0.421, 0.045, 0.027, 0.016);
          platform("#536b73", x + 0.017, 0.171, side * 0.411, 0.010, 0.016, 0.009);
        }
      }
      // The main station has a ribbed barrel roof; the small stop uses a light, single-slope shelter.
      const canopyProfile = station
        ? [[0.310, 0], [0.328, 0.035], [0.359, 0.060], [0.401, 0.069], [0.443, 0.060], [0.470, 0.035], [0.486, 0]]
        : [[0.306, stopStyle.rise], [0.485, 0]];
      for (let index = 1; index < canopyProfile.length; index++) {
        const [start, low] = canopyProfile[index - 1];
        const [end, high] = canopyProfile[index];
        const tilt = -side * Math.atan2(high - low, end - start);
        const depth = Math.hypot(end - start, high - low) + 0.003;
        const y = canopyHeight + (low + high) / 2;
        const z = side * (start + end) / 2 - (hasHall ? 0.5 : 0);
        add(new BoxGeometry(canopyLength, 0.017, depth).rotateX(tilt)
          .translate(canopyCenter, y, z).rotateY(angle), roof);
        const ribs = highDetail ? [-0.48, -0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36, 0.48] : [-0.48, -0.24, 0, 0.24, 0.48];
        for (const fraction of ribs) {
          add(new BoxGeometry(0.014, 0.023, depth).rotateX(tilt)
            .translate(canopyCenter + canopyLength * fraction, y + 0.006, z).rotateY(angle), canopyTrim);
        }
      }
      for (const [z, rise] of [canopyProfile[0], canopyProfile[canopyProfile.length - 1]]) {
        const fascia = station || rise === 0 ? canopyFrame : stopStyle.fascia;
        platform(fascia, canopyCenter, canopyHeight + rise - 0.002, side * z, canopyLength, 0.023, 0.015);
      }
      platform("#fbefd0", canopyCenter, canopyHeight - 0.023, side * 0.399, canopyLength * 0.70, 0.010, 0.018);
      for (const x of ticketHall ? [0.02, 0.64] : station ? [-0.60, 0, 0.64] : [-0.19, 0.24]) {
        platform(canopyFrame, x, station ? 0.225 : 0.19, side * 0.467, 0.026, station ? 0.24 : 0.19, 0.026);
        platform(canopyFrame, x, canopyHeight - 0.011, side * 0.404, 0.024, 0.025, 0.160);
      }
      platform("#c78d57", 0.07, 0.145, side * 0.435, station ? 0.47 : 0.24, 0.026, 0.06);
      const signX = station ? 0.63 : 0.24;
      const platformName = side > 0 ? "1" : "2";
      const signColor = station ? "#3e5f67" : "#925e32";
      platform(canopyFrame, signX, 0.233, side * 0.441, 0.014, 0.29, 0.014);
      platform(signColor, signX, 0.323, side * 0.423, 0.155, 0.066, 0.018);
      platform("#debe85", signX, 0.294, side * 0.411, 0.145, 0.008, 0.008);
      drawCityLettering((color, x, y, w, h) => platform(color, signX - x * side, 0.327 + y, side * 0.411, w, h, 0.004),
        `GLEIS ${platformName}`, "#fff0cb", 0.125, 0.026);
      const boardX = station ? railPlatformBoard.stationX : railPlatformBoard.stopX;
      platform(canopyFrame, boardX, railPlatformBoard.y, side * railPlatformBoard.z,
        railPlatformBoard.width, railPlatformBoard.height, railPlatformBoard.depth);
      // Glass windbreak, bench supports and the paved platform edge.
      const screenCenter = canopyCenter;
      const screenWidth = canopyLength * (station ? 0.58 : 0.73);
      pane(screenCenter, 0.204, side * 0.478 - (hasHall ? 0.5 : 0), screenWidth, 0.168, stopStyle.glass);
      for (const edge of [-screenWidth / 2, 0, screenWidth / 2]) {
        platform(canopyFrame, screenCenter + edge, 0.202, side * 0.479, 0.011, 0.178, 0.021);
      }
      for (const y of [0.115, 0.290]) {
        platform(canopyFrame, screenCenter, y, side * 0.479, screenWidth + 0.01, 0.013, 0.021);
      }
      if (!station) {
        platform(canopyFrame, 0.333, 0.185, side * 0.429, 0.060, 0.112, 0.020);
        platform("#f1e7cd", 0.333, 0.198, side * 0.416, 0.046, 0.060, 0.008);
        for (const y of [0.182, 0.196, 0.211]) platform("#6b8887", 0.333, y, side * 0.411, 0.028, 0.004, 0.004);
        // Frosted decals sit on the shelter glass instead of covering the view behind it.
        for (const x of [-0.105, -0.061, -0.017, 0.027, 0.071, 0.115, 0.159]) {
          platform("#e9dfc5", x, 0.231, side * 0.474, 0.017, 0.009, 0.005);
        }
        const route = `H${platformName}`;
        platform(canopyFrame, -0.153, 0.260, side * 0.436, 0.079, 0.057, 0.016);
        platform(stopStyle.fascia, -0.153, 0.260, side * 0.427, 0.068, 0.045, 0.006);
        drawCityLettering((color, x, y, w, h) => platform(color, -0.153 - x * side, 0.262 + y, side * 0.423, w, h, 0.004),
          route, "#fff0cb", 0.048, 0.028);
      }
      for (const x of [0.01, 0.14]) platform("#4a5555", x, 0.111, side * 0.435, 0.019, 0.054, 0.048);
      const benchWidth = station ? 0.47 : 0.24;
      platform(canopyFrame, 0.07, 0.182, side * 0.458, benchWidth, 0.042, 0.011);
      platform("#d5a26e", 0.07, 0.190, side * 0.449, benchWidth - 0.011, 0.021, 0.012);
      for (const x of station ? [-0.73, 0.75] : [-0.32, 0.32]) {
        platform("#7e7c6f", x, 0.091, side * 0.349, 0.016, 0.009, 0.13);
        platform("#536264", x, 0.135, side * 0.445, 0.038, 0.092, 0.043);
      }
      const lampX = ticketHall ? 0.79 : station ? -0.77 : -0.33;
      platform(canopyFrame, lampX, 0.224, side * 0.459, 0.015, 0.26, 0.015);
      platform(canopyFrame, lampX, 0.362, side * 0.421, 0.027, 0.015, 0.091);
      platform("#f3ddb0", lampX, 0.351, side * 0.400, 0.021, 0.009, 0.035);
      if (ticketHall) {
        windowWall(hallStyle.wall, -0.78, -0.32, 0.091, 0.411, 0.468, [-0.68, -0.43], 0.112, 0.185, 0.301);
        platform(hallStyle.wall, -0.55, 0.251, 0.300, 0.46, 0.32, 0.028);
        for (const x of [-0.765, -0.335]) platform(hallStyle.wall, x, 0.251, 0.385, 0.030, 0.32, 0.165);
        platform(hallStyle.edge, -0.55, 0.429, 0.385, 0.51, 0.056, 0.225);
        platform(hallStyle.ridge, -0.55, 0.474, 0.385, 0.43, 0.043, 0.142);
        for (const x of [-0.68, -0.43]) {
          pane(x, 0.243, 0.487, 0.112, 0.116, "#8bb2bb");
          platform("#f5e1b9", x, 0.186, 0.489, 0.137, 0.016, 0.016);
          platform("#c78d57", x, 0.184, 0.402, 0.108, 0.173, 0.066);
        }
        platform("#507082", -0.55, 0.205, 0.279, 0.128, 0.226, 0.020);
        platform("#faf0d7", -0.55, 0.365, 0.496, 0.165, 0.047, 0.008);
      }
    }
    if (hasHall) {
      const trim = "#f5e1b9";
      const streetWindows = [-0.58, -0.36, 0.23, 0.45];
      const platformWindows = [-0.51, 0.37];
      facing("#b7ad97", 0, 0.023, 0.475, 1.84, 0.045, 1.01);
      windowWall(hallStyle.wall, -0.75, 0.61, 0.044, 0.604, 0.803, streetWindows, 0.129, 0.234, 0.456);
      windowWall(hallStyle.wall, -0.75, 0.61, 0.044, 0.604, 0.257, platformWindows, 0.235, 0.276, 0.433);
      for (const side of [-1, 1]) {
        const x = -0.07 + side * 0.663;
        for (const z of [0.346, 0.708]) facing(hallStyle.wall, x, 0.324, z, 0.034, 0.56, 0.212);
        facing(hallStyle.wall, x, 0.174, 0.553, 0.034, 0.260, 0.172);
        facing(hallStyle.wall, x, 0.531, 0.553, 0.034, 0.146, 0.172);
      }
      facing("#a49069", -0.07, 0.145, 0.53, 1.30, 0.025, 0.53);
      for (const x of [-0.44, 0.28]) {
        facing("#7f8e71", x, 0.206, 0.57, 0.30, 0.031, 0.108);
        facing("#7f8e71", x, 0.257, 0.615, 0.30, 0.10, 0.023);
        facing("#8b6a46", x, 0.175, 0.56, 0.24, 0.071, 0.050);
      }
      facing("#bc8b5d", -0.07, 0.237, 0.37, 0.29, 0.17, 0.133);
      facing(trim, -0.07, 0.331, 0.37, 0.31, 0.024, 0.149);
      facing("#b79876", -0.07, 0.109, 0.53, 1.39, 0.10, 0.60);
      facing(trim, -0.07, 0.572, 0.53, 1.40, 0.044, 0.60);
      const gable = new Shape().moveTo(-0.355, 0).lineTo(0.355, 0).lineTo(0, 0.265).closePath();
      add(new ExtrudeGeometry(gable, { depth: 1.49, bevelEnabled: false })
        .rotateY(Math.PI / 2).translate(-0.815, 0.594, 0.53).rotateY(angle), hallStyle.edge);
      const roofDepth = Math.hypot(0.355, 0.265) / 4;
      const roofSlope = Math.atan2(0.265, 0.355);
      for (const side of [-1, 1]) {
        const roofColors = hallStyle.roof;
        roofColors.forEach((color, index) => {
          const across = (index + 0.5) / roofColors.length;
          add(new BoxGeometry(1.51, 0.018, roofDepth - 0.005).rotateX(side * roofSlope)
            .translate(-0.07, 0.873 - 0.265 * across, 0.53 + side * 0.355 * across).rotateY(angle), color);
        });
        facing("#754638", -0.07, 0.603, 0.53 + side * 0.354, 1.52, 0.025, 0.028);
      }
      facing(hallStyle.ridge, -0.07, 0.869, 0.53, 1.52, 0.033, 0.053);
      for (const [i, x] of [-0.64, -0.46, -0.28, -0.10, 0.08, 0.26, 0.44, 0.62].entries()) {
        facing(hallStyle.tiles[i % 2], x, 0.884, 0.53, 0.166, 0.017, 0.047);
      }
      // Eaves and downpipes on the long sides give the hall a finished roof edge.
      for (const z of [0.168, 0.892]) {
        facing("#745449", -0.07, 0.605, z, 1.525, 0.024, 0.026);
        facing("#806355", -0.73, 0.327, z, 0.025, 0.533, 0.024);
      }

      for (const x of streetWindows) {
        pane(x, 0.345, 0.826, 0.129, 0.222, "#8bb2bb");
        for (const dx of [-0.073, 0.073]) facing(trim, x + dx, 0.344, 0.834, 0.018, 0.242, 0.026);
        facing(trim, x, 0.467, 0.834, 0.165, 0.023, 0.026);
        facing(trim, x, 0.349, 0.846, 0.013, 0.220, 0.008);
        facing(trim, x, 0.333, 0.846, 0.129, 0.012, 0.008);
        facing(trim, x, 0.210, 0.850, 0.198, 0.026, 0.055);
      }
      facing(trim, -0.07, 0.27, 0.832, 0.33, 0.42, 0.048);
      facing("#385b68", -0.07, 0.261, 0.861, 0.243, 0.358, 0.023);
      facing("#b5c7be", -0.07, 0.335, 0.876, 0.195, 0.155, 0.008);
      facing(trim, -0.07, 0.265, 0.881, 0.018, 0.350, 0.011);
      facing("#48736a", -0.07, 0.492, 0.897, 0.43, 0.047, 0.185);
      facing("#79a096", -0.07, 0.516, 0.885, 0.40, 0.014, 0.143);
      for (const x of [-0.253, 0.111]) facing("#48736a", x, 0.413, 0.883, 0.023, 0.112, 0.024);
      facing("#b4a183", -0.07, 0.064, 0.910, 0.48, 0.033, 0.169);
      facing(trim, -0.07, 0.088, 0.886, 0.42, 0.026, 0.117);
      facing("#846b51", -0.07, 0.106, 0.907, 0.245, 0.010, 0.061);
      facing("#4a6566", -0.07, 0.553, 0.854, 0.305, 0.049, 0.022);
      drawCityLettering((color, x, y, w, h) => facing(color, -0.07 + x, 0.553 + y, 0.867, w, h, 0.004),
        "BAHNHOF", "#fff0cb", 0.252, 0.029);
      facing(hallStyle.frame, -0.500, 0.158, 0.844, 0.219, 0.107, 0.025);
      facing("#f5e1b9", -0.500, 0.157, 0.859, 0.190, 0.082, 0.007);
      facing(hallStyle.frame, -0.500, 0.181, 0.864, 0.181, 0.021, 0.007);
      drawCityLettering((color, x, y, w, h) => facing(color, -0.50 + x, 0.183 + y, 0.870, w, h, 0.003),
        "ABFAHRT", "#fff0cb", 0.139, 0.014);
      for (const y of [0.130, 0.147, 0.161]) {
        facing("#84978e", -0.531, y, 0.865, 0.090, 0.005, 0.004);
        facing(hallStyle.tower, -0.440, y, 0.865, 0.035, 0.005, 0.004);
      }
      // Flush platform direction markings leave the cobbled entrance open.
      for (const x of [-0.313, 0.173]) {
        const direction = x < 0 ? 1 : -1;
        facing("#a58c64", x, 0.060, 0.935, 0.087, 0.005, 0.041);
        facing("#ece2c9", x, 0.064, 0.935, 0.050, 0.003, 0.008);
        for (const side of [-1, 1]) {
          add(new BoxGeometry(0.022, 0.003, 0.007).rotateY(side * direction * 0.69)
            .translate(x + direction * 0.018, 0.064, 0.935 + side * 0.007).rotateY(angle), "#ece2c9");
        }
      }
      // The clock marks the entrance in the isometric view.
      facing(hallStyle.tower, -0.07, 0.755, 0.769, 0.313, 0.497, 0.253);
      facing(trim, -0.07, 0.640, 0.777, 0.337, 0.027, 0.268);
      facing(trim, -0.07, 0.973, 0.769, 0.344, 0.037, 0.275);
      for (const x of [-0.208, 0.068]) facing(trim, x, 0.8, 0.897, 0.031, 0.32, 0.023);
      for (const x of [-0.233, 0.093]) {
        facing("#41677b", x, 0.885, 0.785, 0.016, 0.073, 0.074);
        facing(trim, x, 0.846, 0.785, 0.029, 0.016, 0.090);
      }
      facing("#784639", -0.07, 1.005, 0.769, 0.38, 0.029, 0.353);
      const towerRoof = style === 1 ? 0.125 : 0.194;
      add(new CylinderGeometry(style === 2 ? 0.151 : 0.052, 0.268, towerRoof, 4)
        .rotateY(Math.PI / 4).translate(-0.07, 1.015 + towerRoof / 2, 0.769).rotateY(angle), hallStyle.edge);
      const capWidth = style === 2 ? 0.224 : 0.082;
      facing(hallStyle.ridge, -0.07, 1.017 + towerRoof, 0.769, capWidth, 0.025, capWidth);
      add(new CylinderGeometry(0.123, 0.123, 0.025, 24)
        .rotateX(Math.PI / 2).translate(-0.07, 0.812, 0.904).rotateY(angle), "#795b48");
      add(new CylinderGeometry(0.102, 0.102, 0.013, 24)
        .rotateX(Math.PI / 2).translate(-0.07, 0.812, 0.916).rotateY(angle), "#fff0cb");
      for (const [x, y, width, height] of [
        [-0.07, 0.881, 0.011, 0.021], [-0.07, 0.743, 0.011, 0.021],
        [-0.139, 0.812, 0.021, 0.011], [-0.001, 0.812, 0.021, 0.011],
      ]) facing("#5c5347", x, y, 0.924, width, height, 0.007);
      facing("#404747", -0.07, 0.831, 0.929, 0.012, 0.053, 0.008);
      facing("#404747", -0.049, 0.811, 0.929, 0.053, 0.012, 0.008);
      // Door and shelter opening on the platform side of the building.
      facing(trim, -0.07, 0.265, 0.235, 0.31, 0.40, 0.026);
      facing("#48736a", -0.07, 0.265, 0.217, 0.236, 0.345, 0.018);
      for (const x of platformWindows) {
        pane(x, 0.3545, 0.232, 0.235, 0.157, "#8bb2bb");
        for (const dx of [-0.126, 0.126]) facing(trim, x + dx, 0.354, 0.227, 0.018, 0.172, 0.024);
        facing(trim, x, 0.445, 0.227, 0.272, 0.021, 0.024);
        facing(trim, x, 0.355, 0.200, 0.012, 0.160, 0.008);
        facing(trim, x, 0.234, 0.215, 0.30, 0.018, 0.045);
      }
      for (const side of [-1, 1]) {
        pane(-0.07 + side * 0.686, 0.381, 0.553, 0.171, 0.154, "#8bb2bb", side);
        for (const dz of [-0.093, 0.093]) facing(trim, -0.07 + side * 0.692, 0.381, 0.553 + dz, 0.027, 0.180, 0.019);
        facing(trim, -0.07 + side * 0.692, 0.465, 0.553, 0.027, 0.019, 0.204);
        facing(trim, -0.07 + side * 0.719, 0.385, 0.553, 0.009, 0.151, 0.014);
        facing(trim, -0.07 + side * 0.706, 0.267, 0.553, 0.050, 0.020, 0.231);
      }
      facing("#c78d57", 0.57, 0.106, 0.935, 0.27, 0.040, 0.084);
      facing("#b09d7d", 0.74, 0.076, 0.196, 0.272, 0.062, 0.208);
      facing("#83936b", 0.74, 0.110, 0.196, 0.253, 0.016, 0.188);
      add(new CylinderGeometry(0.017, 0.024, 0.24, 7).translate(0.74, 0.227, 0.208).rotateY(angle), "#815f47");
      for (const [x, y, z, radius, color] of [
        [0.74, 0.398, 0.21, 0.137, "#64845b"],
        [0.69, 0.361, 0.25, 0.095, "#829862"],
        [0.79, 0.431, 0.19, 0.095, "#91a36b"],
      ] as const) {
        add(new IcosahedronGeometry(radius, 1).scale(1, 1.28, 1).translate(x, y, z).rotateY(angle), color);
      }
      // Buff cobbles lead from the street edge to the entrance and side garden.
      for (const [index, x] of [-0.62, -0.42, -0.22, -0.02, 0.18, 0.38, 0.58].entries()) {
        facing(index % 2 ? "#cbb798" : "#dfcdae", x, 0.051, 0.933, 0.189, 0.012, 0.093);
        facing(index % 2 ? "#d9c6a9" : "#c4ad8e", x + 0.065, 0.052, 0.833, 0.188, 0.012, 0.092);
      }
      for (const z of [0.35, 0.53, 0.71]) {
        facing("#a7997b", 0.777, 0.050, z, 0.235, 0.009, 0.151);
        facing("#cfc6ab", 0.777, 0.056, z, 0.211, 0.008, 0.133);
      }
      facing("#a59981", -0.793, 0.067, 0.59, 0.208, 0.054, 0.41);
      facing("#85966a", -0.793, 0.101, 0.59, 0.180, 0.021, 0.38);
      for (const [i, z] of [0.445, 0.54, 0.63, 0.73].entries()) {
        facing("#667a56", -0.791, 0.140, z, 0.026, 0.068, 0.024);
        facing(i % 2 ? "#cc7b72" : "#dcb66c", -0.791, 0.179, z, 0.054, 0.028, 0.049);
      }
      for (const x of [-0.31, 0.17]) {
        facing("#694f3f", x, 0.392, 0.839, 0.036, 0.097, 0.030);
        facing("#f3d390", x, 0.392, 0.859, 0.022, 0.051, 0.015);
      }
      facing("#998670", -0.79, 0.074, 0.925, 0.20, 0.057, 0.115);
      facing("#687d59", -0.79, 0.114, 0.926, 0.174, 0.039, 0.086);
      for (const [x, color] of [[-0.842, "#cf8057"], [-0.79, "#dbbf7a"], [-0.737, "#c77754"]] as const) {
        facing(color, x, 0.143, 0.932, 0.032, 0.023, 0.026);
      }
      facing("#a98665", -0.49, 0.851, 0.66, 0.10, 0.21, 0.10);
      facing("#705c50", -0.49, 0.957, 0.66, 0.125, 0.035, 0.122);
      for (const x of [-0.725, 0.586]) {
        for (const y of [0.16, 0.22, 0.28, 0.34, 0.4, 0.46, 0.52]) {
          facing("#e0bd92", x, y, 0.824, 0.048, 0.022, 0.026);
        }
      }
      if (highDetail) {
        for (const side of [-1, 1]) {
          const wallZ = 0.53 + side * 0.29;
          for (let course = 0; course < 11; course++) {
            for (let brick = 0; brick < 14; brick++) {
              const x = -0.676 + brick * 0.089 + course % 2 * 0.043;
              const y = 0.164 + course * 0.035;
              const windows = side > 0 ? streetWindows : platformWindows;
              const halfWidth = side > 0 ? 0.065 : 0.118;
              if (y + 0.015 > (side > 0 ? 0.234 : 0.276) && y - 0.015 < (side > 0 ? 0.456 : 0.433) &&
                windows.some(center => Math.abs(center - x) < halfWidth + 0.042)) continue;
              facing(course % 3 ? hallStyle.wall : "#d4b68f", x, y,
                wallZ + side * 0.004, 0.084, 0.030, 0.011);
            }
          }
          for (let row = 0; row < 7; row++) {
            const across = (row + 0.5) / 7;
            for (let col = row % 2 ? -0.5 : 0; col < 16; col++) {
              const from = Math.max(0, col);
              const to = Math.min(16, col + 1);
              const color = hallStyle.roof[(row + Math.ceil(col) * 3) % hallStyle.roof.length];
              add(new BoxGeometry((to - from) * 1.50 / 16 - 0.005, 0.012, Math.hypot(0.355, 0.265) / 7 - 0.005)
                .rotateX(side * roofSlope).translate(-0.82 + (from + to) * 1.50 / 32, 0.888 - 0.265 * across,
                  0.53 + side * 0.355 * across).rotateY(angle), color);
            }
          }
        }
        for (let hour = 0; hour < 12; hour++) {
          const theta = hour * Math.PI / 6;
          add(new BoxGeometry(0.009, hour % 3 ? 0.011 : 0.016, 0.005).rotateZ(-theta)
            .translate(-0.07 + Math.sin(theta) * 0.082, 0.812 + Math.cos(theta) * 0.082, 0.932).rotateY(angle), "#5c5347");
        }
      }
    }
  }
  return finish();
}
