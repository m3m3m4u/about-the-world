import { BoxGeometry, Color, CylinderGeometry, Uint8BufferAttribute } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { createVehicleLoft } from './cityVehicleLoft.mjs';
import { drawStreetVehicle } from './cityStreetVehicles.mjs';
import { drawHeavyVehicleDetail, drawWheelDetail } from './cityVehicleDetail.mjs';
import { touringCarScale } from './cityTouringCar.mjs';
import { drawCityLettering } from './cityModelLettering.mjs';
import { cityBusDecks, cityBusWindowCenters, cityCoachDeck, drawRoadPassengerDeck, isCityBusDoor } from './cityRoadVehicleInteriors.mjs';

// Cars are roughly half a cell long and still fit entirely in one lane.
// Use the same dimensions for moving and parked models.
export const cityVehicleScale = {
  compact: 0.40, wagon: 0.42, utility: 0.42, taxi: 0.41, police: 0.43,
  delivery: 0.48, ambulance: 0.49, firetruck: 0.48, truck: 0.49, van: 0.45,
  race: 0.40, sports: 0.41, bus: 0.48, coach: 0.49, touring: touringCarScale,
};

const rubber = '#272d31';
const trim = '#354750';
const rim = '#b7c8cb';
const glass = '#688e9d';

/** @typedef {{ x: number, z: number, radius: number, geometry: import('three').BufferGeometry }} VehicleWheel */
/** @typedef {'head' | 'tail' | 'reverse' | 'turn-left' | 'turn-right'} VehicleLampKind */
/** @typedef {{ kind: VehicleLampKind, geometry: import('three').BufferGeometry }} VehicleLamp */

function mergeVehicleParts(parts) {
  const merged = mergeGeometries(parts);
  const result = mergeVertices(merged);
  merged.dispose();
  parts.forEach(part => part.dispose());
  return result;
}

/** Builds a single-mesh miniature, facing +Z with the tires at Y = 0. */
export function createCityVehicleGeometry(
  /** @type {keyof typeof cityVehicleScale} */ variant,
  /** @type {string} */ paint,
  highDetail = false,
) {
  return buildVehicleGeometry(variant, paint, highDetail);
}

/** Splits moving vehicles into a body, axle-centered wheels, lamp lenses and any transparent passenger panes. */
export function createCityVehicleParts(/** @type {keyof typeof cityVehicleScale} */ variant, /** @type {string} */ paint, highDetail = false) {
  /** @type {VehicleWheel[]} */
  const wheels = [];
  /** @type {Map<VehicleLampKind, import('three').BufferGeometry[]>} */
  const lenses = new Map();
  /** @type {import('three').BufferGeometry[]} */
  const panes = [];
  const body = buildVehicleGeometry(variant, paint, highDetail, wheel => wheels.push(wheel), lenses, panes);
  /** @type {VehicleLamp[]} */
  const lamps = Array.from(lenses, ([kind, parts]) => ({ kind, geometry: mergeVehicleParts(parts) }));
  return { body, wheels, lamps, glazing: panes.length ? mergeVehicleParts(panes) : null };
}

function buildVehicleGeometry(variant, paint, highDetail, separateWheel = null, separateLamps = null, panes = null) {
  const parts = [];
  const visibleInterior = highDetail && panes !== null && (variant === 'bus' || variant === 'coach');

  function add(geometry, color, /** @type {VehicleLampKind | undefined} */ kind = undefined) {
    const piece = geometry.index ? geometry.toNonIndexed() : geometry;
    if (piece !== geometry) geometry.dispose();
    piece.deleteAttribute('uv');
    const tint = new Color(color).toArray().map(channel => Math.round(channel * 255));
    const vertexCount = piece.getAttribute('position').count;
    const colors = new Uint8Array(vertexCount * 3);
    for (let vertex = 0; vertex < vertexCount; vertex++) colors.set(tint, vertex * 3);
    piece.setAttribute('color', new Uint8BufferAttribute(colors, 3, true));
    if (kind && separateLamps) {
      const lenses = separateLamps.get(kind) ?? [];
      lenses.push(piece);
      separateLamps.set(kind, lenses);
    } else {
      parts.push(piece);
    }
  }

  function box(color, x, y, z, w, h, d, radius = 0, kind = undefined) {
    const geometry = radius ? new RoundedBoxGeometry(w, h, d, 1, radius) : new BoxGeometry(w, h, d);
    add(geometry.translate(x, y, z), color, kind);
  }

  function lamp(kind, color, x, y, z, w, h, d, radius = 0) {
    box(color, x, y, z, w, h, d, radius, kind);
  }

  function drawWheel(x, z, radius, alloy) {
    const side = Math.sign(x);
    const tire = new CylinderGeometry(radius, radius, 0.064, highDetail ? 32 : 12);
    add(tire.rotateZ(Math.PI / 2).translate(x, radius, z), rubber);
    if (highDetail) {
      drawWheelDetail({ add }, x, z, radius, alloy);
      return;
    }
    if (alloy) {
      const disc = new CylinderGeometry(radius * 0.72, radius * 0.72, 0.010, 12);
      add(disc.rotateZ(Math.PI / 2).translate(x + side * 0.030, radius, z), rim);
      const recess = new CylinderGeometry(radius * 0.57, radius * 0.57, 0.007, 10);
      add(recess.rotateZ(Math.PI / 2).translate(x + side * 0.036, radius, z), trim);
      for (let spoke = 0; spoke < 5; spoke++) {
        add(new BoxGeometry(0.005, radius * 0.51, radius * 0.16).translate(0, radius * 0.29, 0)
          .rotateX(spoke * Math.PI * 2 / 5).translate(x + side * 0.041, radius, z), rim);
      }
      add(new CylinderGeometry(radius * 0.16, radius * 0.16, 0.009, 8)
        .rotateZ(Math.PI / 2).translate(x + side * 0.043, radius, z), '#d9ddd5');
      return;
    }
    const wheelRim = new CylinderGeometry(radius * 0.57, radius * 0.57, 0.014, 10);
    add(wheelRim.rotateZ(Math.PI / 2).translate(x + side * 0.031, radius, z), rim);
    add(new CylinderGeometry(radius * 0.25, radius * 0.25, 0.010, 6)
      .rotateZ(Math.PI / 2).translate(x + side * 0.040, radius, z), trim);
  }

  function wheel(x, z, radius, alloy = false) {
    const start = parts.length;
    drawWheel(x, z, radius, alloy);
    if (!separateWheel) return;
    const geometry = mergeVehicleParts(parts.splice(start));
    geometry.translate(-x, -radius, -z);
    separateWheel({ x, z, radius, geometry });
  }

  function finish() {
    if (highDetail && (variant === 'bus' || variant === 'coach' || variant === 'truck' || variant === 'firetruck')) {
      drawHeavyVehicleDetail({ box, lamp }, variant, visibleInterior);
    }
    return mergeVehicleParts(parts);
  }

  if (variant === 'bus') {
    const belt = '#e5e8d1';
    const dark = '#223d49';
    box(trim, 0, 0.115, 0, 0.48, 0.13, 1.45, 0.038);
    if (visibleInterior) {
      add(createVehicleLoft([
        [-0.740, 0.489, 0.106, 0.653, 0.060],
        [-0.699, 0.535, 0.106, 0.656, 0.060],
        [0.699, 0.535, 0.106, 0.656, 0.060],
        [0.740, 0.489, 0.106, 0.653, 0.060],
      ], cityBusDecks.flatMap(deck => deck.windows)), paint);
      const tools = { add, box, glaze: shape => panes.push(shape) };
      drawRoadPassengerDeck(tools, cityBusDecks[0], 'lower');
      drawRoadPassengerDeck(tools, cityBusDecks[1], 'upper');
    } else {
      box(paint, 0, 0.381, 0, 0.535, 0.55, 1.48, 0.042);
    }
    box(belt, 0, 0.630, 0, 0.507, 0.081, 1.445, 0.038);
    box('#b2c5bd', 0, 0.674, -0.11, 0.295, 0.035, 0.41, 0.016);
    for (const z of [-0.245, -0.168, -0.091, -0.014]) {
      box('#5a7775', 0, 0.691, z, 0.225, 0.007, 0.026);
    }

    // Two full decks, a flat cab face and a lit destination board.
    for (const y of [0.301, 0.552]) {
      box(dark, 0, y, 0.739, 0.439, 0.133, 0.033, 0.016);
      box('#80a7af', 0, y + 0.031, 0.758, 0.387, 0.029, 0.008, 0.004);
      box(dark, 0, y, -0.739, 0.372, 0.107, 0.023, 0.011);
    }
    box('#22352c', 0, 0.427, 0.747, 0.323, 0.064, 0.025, 0.010);
    drawCityLettering((color, dx, dy, w, h) => box(color, dx, 0.427 + dy, 0.762, w, h, 0.004),
      'STADTBUS', '#f4c278', 0.230, 0.036);
    box('#31474b', 0, 0.119, 0.733, 0.428, 0.042, 0.028, 0.012);

    for (const side of [-1, 1]) {
      const x = side * 0.266;
      box(belt, x, 0.424, 0, 0.011, 0.044, 1.398, 0.005);
      box(dark, side * 0.276, 0.424, 0.279, 0.006, 0.037, 0.263);
      drawCityLettering((color, dx, dy, w, h) => box(color, side * 0.281, 0.424 + dy, 0.279 - side * dx,
        0.003, h, w), 'STADT', '#f4c278', 0.153, 0.025);
      for (const z of cityBusWindowCenters) {
        if (!visibleInterior) {
          box(dark, x, 0.539, z, 0.018, 0.123, 0.181, 0.008);
          box('#83a4aa', x + side * 0.009, 0.567, z, 0.005, 0.025, 0.150, 0.002);
        }
        if (side > 0 && isCityBusDoor(z)) {
          if (visibleInterior) {
            box('#354a4c', x, 0.194, z, 0.020, 0.135, 0.180, 0.006);
            box('#354a4c', x, 0.351, z, 0.020, 0.015, 0.180, 0.004);
          } else {
            box('#354a4c', x, 0.241, z, 0.020, 0.232, 0.184, 0.009);
            box('#658c98', x + 0.011, 0.280, z, 0.008, 0.123, 0.151, 0.004);
          }
          box('#bec8b9', x + 0.016, 0.241, z, 0.004, 0.211, 0.012);
          for (const dz of [-0.079, 0.079]) box('#e9c977', x + 0.014, 0.227, z + dz, 0.006, 0.205, 0.009);
          box('#bac4bc', x + 0.015, 0.147, z, 0.009, 0.014, 0.158);
        } else if (!visibleInterior) {
          box(dark, x, 0.304, z, 0.018, 0.097, 0.170, 0.008);
          box('#83a4aa', x + side * 0.009, 0.323, z, 0.005, 0.017, 0.139, 0.002);
        }
      }
      box('#364950', side * 0.290, 0.357, 0.646, 0.051, 0.057, 0.031, 0.012);
      box('#d7ede8', side * 0.318, 0.361, 0.647, 0.006, 0.032, 0.022);
      lamp('head', '#fbf0d7', side * 0.182, 0.170, 0.744, 0.087, 0.038, 0.023, 0.010);
      const indicator = side < 0 ? 'turn-right' : 'turn-left';
      lamp(indicator, '#eab66c', side * 0.210, 0.169, 0.760, 0.031, 0.022, 0.009, 0.003);
      lamp(indicator, '#eab66c', side * 0.184, 0.226, -0.752, 0.052, 0.019, 0.015, 0.003);
      lamp(indicator, '#eab66c', side * 0.319, 0.345, 0.645, 0.009, 0.010, 0.024, 0.003);
      box('#edcb7b', x, 0.159, -0.381, 0.010, 0.019, 0.045);
      lamp('tail', '#bd473a', side * 0.185, 0.174, -0.738, 0.063, 0.067, 0.023, 0.012);
      wheel(side * 0.233, -0.473, 0.105);
      wheel(side * 0.233, 0.473, 0.105);
    }
    return finish();
  }

  if (variant === 'coach') {
    const ivory = '#fff0d4';
    const dark = '#243c4e';
    add(createVehicleLoft([
      [-0.79, 0.38, 0.119, 0.417, 0.23],
      [-0.73, 0.502, 0.086, 0.519, 0.22],
      [-0.54, 0.535, 0.081, 0.535, 0.19],
      [0.43, 0.535, 0.081, 0.535, 0.19],
      [0.647, 0.510, 0.092, 0.495, 0.23],
      [0.757, 0.428, 0.103, 0.409, 0.24],
      [0.789, 0.318, 0.124, 0.313, 0.20],
    ], visibleInterior ? cityCoachDeck.windows : undefined), paint);
    if (visibleInterior) drawRoadPassengerDeck({ add, box, glaze: shape => panes.push(shape) }, cityCoachDeck, 'coach');
    add(createVehicleLoft([
      [-0.733, 0.413, 0.443, 0.500],
      [-0.57, 0.458, 0.490, 0.553],
      [0.39, 0.454, 0.490, 0.553],
      [0.60, 0.431, 0.479, 0.512],
    ]), ivory);
    add(createVehicleLoft([
      [0.545, 0.428, 0.425, 0.524],
      [0.669, 0.432, 0.328, 0.487],
      [0.762, 0.345, 0.276, 0.395],
      [0.785, 0.316, 0.265, 0.312],
    ]), dark);
    box('#9cb8bc', 0, 0.352, 0.749, 0.283, 0.028, 0.014, 0.006);
    box(dark, 0, 0.388, -0.763, 0.340, 0.103, 0.048, 0.018);
    box(trim, 0, 0.126, 0.749, 0.379, 0.053, 0.061, 0.019);
    if (!visibleInterior) box('#7a533a', 0, 0.335, -0.282, 0.504, 0.055, 0.781, 0.017);
    box('#bba998', 0, 0.550, -0.365, 0.29, 0.033, 0.41, 0.015);
    for (const side of [-1, 1]) {
      const x = side * 0.266;
      if (!visibleInterior) {
        box(dark, x, 0.383, -0.032, 0.025, 0.157, 1.064, 0.011);
        box('#7895a2', x + side * 0.013, 0.412, -0.032, 0.006, 0.055, 1.016, 0.003);
        for (const z of [-0.535, -0.297, -0.059, 0.179, 0.417]) {
          box('#b7c8ca', x + side * 0.015, 0.382, z, 0.007, 0.139, 0.018, 0.003);
        }
      }
      box(ivory, x, 0.263, -0.07, 0.019, 0.028, 1.165, 0.008);
      box('#795a3c', side * 0.279, 0.263, -0.025, 0.008, 0.048, 0.276);
      drawCityLettering((color, dx, dy, w, h) => box(color, side * 0.285, 0.263 + dy, -0.025 - side * dx,
        0.003, h, w), 'REGION', ivory, 0.217, 0.032);
      for (const z of [-0.471, -0.188, 0.102]) {
        box('#a86a35', x, 0.195, z, 0.017, 0.076, 0.244, 0.008);
        box('#f3d9b4', x + side * 0.010, 0.207, z, 0.006, 0.013, 0.065, 0.003);
        for (const dz of [-0.082, 0.082]) box('#cba480', x + side * 0.009, 0.168, z + dz, 0.008, 0.013, 0.021);
      }
      if (side > 0) {
        if (visibleInterior) {
          box('#7f562f', x, 0.234, 0.465, 0.021, 0.196, 0.191, 0.007);
          box(ivory, x + 0.011, 0.226, 0.497, 0.008, 0.018, 0.026, 0.003);
        } else {
          box('#7f562f', x, 0.265, 0.475, 0.021, 0.261, 0.135, 0.010);
          box(dark, x + 0.012, 0.351, 0.475, 0.007, 0.114, 0.105, 0.003);
        }
      }
      box(trim, side * 0.297, 0.383, 0.663, 0.060, 0.056, 0.036, 0.014);
      box('#d7e5df', side * 0.327, 0.384, 0.664, 0.006, 0.032, 0.022);
      lamp('head', '#fff3ce', side * 0.141, 0.195, 0.778, 0.087, 0.041, 0.032, 0.012);
      lamp('tail', '#b6483a', side * 0.164, 0.193, -0.777, 0.061, 0.088, 0.029, 0.012);
      const indicator = side < 0 ? 'turn-right' : 'turn-left';
      lamp(indicator, '#eab66c', side * 0.137, 0.224, 0.795, 0.048, 0.016, 0.014, 0.003);
      lamp(indicator, '#eab66c', side * 0.151, 0.247, -0.794, 0.049, 0.017, 0.013, 0.003);
      lamp(indicator, '#eab66c', side * 0.331, 0.369, 0.660, 0.009, 0.009, 0.023, 0.003);
      wheel(side * 0.232, -0.530, 0.104);
      wheel(side * 0.232, -0.308, 0.095);
      wheel(side * 0.232, 0.481, 0.104);
    }
    for (const z of [-0.495, -0.442, -0.389, -0.336, -0.283]) {
      box('#72685c', 0, 0.568, z, 0.22, 0.006, 0.022);
    }
    return finish();
  }

  if (variant === 'truck' || variant === 'firetruck') {
    const fire = variant === 'firetruck';
    const panel = fire ? '#a92f2d' : '#ccd3bc';
    const bodyWidth = fire ? 0.54 : 0.52;
    box(trim, 0, 0.127, 0, 0.48, 0.12, 1.36, 0.026);
    add(createVehicleLoft([
      [0.12, 0.51, 0.16, 0.56], [0.16, 0.56, 0.16, 0.59],
      [0.41, 0.56, 0.15, 0.59], [0.57, 0.51, 0.16, 0.54],
      [0.62, 0.46, 0.19, 0.43],
    ]), paint);
    add(createVehicleLoft([
      [0.468, 0.385, 0.518, 0.580, 0.10],
      [0.559, 0.442, 0.439, 0.554, 0.10],
      [0.574, 0.439, 0.410, 0.540, 0.10],
      [0.615, 0.388, 0.391, 0.452, 0.10],
    ]), '#4a7388');
    add(createVehicleLoft([
      [0.492, 0.331, 0.556, 0.578, 0.06],
      [0.533, 0.366, 0.548, 0.566, 0.06],
    ]), '#87aebc');
    box(trim, 0, 0.266, 0.616, 0.311, 0.095, 0.024, 0.011);
    for (const y of [0.24, 0.266, 0.292]) box(rim, 0, y, 0.631, 0.235, 0.008, 0.006);
    box('#bfc9be', 0, 0.160, 0.649, 0.410, 0.037, 0.030, 0.009);
    box('#e9e5d7', 0, 0.141, 0.668, 0.108, 0.022, 0.010, 0.003);
    box(panel, 0, 0.346, -0.259, bodyWidth, fire ? 0.34 : 0.40, 0.785, 0.020);
    box(fire ? '#ded9ce' : '#8caba7', 0, fire ? 0.52 : 0.546, -0.26, bodyWidth - 0.029, 0.029, 0.764, 0.013);
    for (const side of [-1, 1]) {
      const x = side * bodyWidth / 2;
      box(glass, side * 0.277, 0.449, 0.292, 0.015, 0.127, 0.218, 0.011);
      box(trim, side * 0.287, 0.338, 0.23, 0.016, 0.014, 0.054);
      box(trim, side * 0.30, 0.434, 0.511, 0.071, 0.075, 0.048, 0.014);
      lamp('head', '#fff1cd', side * 0.190, 0.236, 0.617, 0.073, 0.048, 0.026, 0.008);
      box('#df9e4c', side * 0.212, 0.225, 0.634, 0.028, 0.016, 0.013, 0.004);
      lamp('tail', '#ce5045', side * 0.180, 0.184, -0.668, 0.085, 0.029, 0.018, 0.005);
      box('#ecd18b', x, 0.21, -0.29, 0.014, 0.026, 0.734);
      if (fire) {
        for (const z of [-0.493, -0.243, -0.009]) {
          box('#899da1', x, 0.361, z, 0.017, 0.217, 0.185, 0.009);
          for (const y of [0.286, 0.317, 0.348, 0.379, 0.410, 0.441]) {
            box('#c9d4d1', x + side * 0.009, y, z, 0.008, 0.008, 0.157);
          }
        }
        box(rim, side * 0.074, 0.553, -0.246, 0.018, 0.025, 0.686);
        box('#932f30', side * 0.279, 0.488, -0.251, 0.012, 0.047, 0.540);
        drawCityLettering((color, dx, dy, w, h) => box(color, side * 0.287, 0.488 + dy, -0.251 - side * dx,
          0.004, h, w), 'FEUERWEHR', '#fff0c5', 0.440, 0.031);
        box('#67b4e6', side * 0.164, 0.612, 0.337, 0.091, 0.039, 0.077, 0.013);
        box(trim, side * 0.164, 0.594, 0.337, 0.093, 0.015, 0.077, 0.005);
      } else {
        box('#819e89', x, 0.486, -0.256, 0.015, 0.037, 0.741, 0.007);
        for (const z of [-0.56, -0.39, -0.22, -0.05, 0.12]) {
          box('#b4c3ac', x, 0.358, z, 0.011, 0.206, 0.013, 0.003);
        }
        box('#45675d', side * 0.269, 0.421, -0.262, 0.012, 0.113, 0.555);
        box('#d7ba78', side * 0.278, 0.381, -0.262, 0.009, 0.013, 0.506);
        drawCityLettering((color, dx, dy, w, h) => box(color, side * 0.278, 0.432 + dy, -0.262 - side * dx,
          0.004, h, w), 'FRACHT', '#f5eace', 0.357, 0.058);
      }
      for (const z of [-0.444, -0.239, 0.40]) wheel(side * 0.226, z, 0.105, true);
    }
    if (fire) {
      for (const z of [-0.529, -0.432, -0.335, -0.238, -0.141, -0.044, 0.053]) {
        box(rim, 0, 0.554, z, 0.148, 0.017, 0.016);
      }
      box('#b7513f', 0, 0.337, -0.657, 0.390, 0.231, 0.016, 0.006);
      for (const side of [-1, 1]) {
        for (const y of [0.271, 0.337, 0.403]) {
          add(new BoxGeometry(0.195, 0.028, 0.009).rotateZ(side * 0.34)
            .translate(side * 0.096, y, -0.668), '#efc369');
        }
      }
    } else {
      for (const x of [-0.193, 0, 0.193]) box(trim, x, 0.351, -0.658, 0.013, 0.351, 0.013);
      for (const x of [-0.105, 0.105]) box('#b0c1b4', x, 0.353, -0.656, 0.138, 0.279, 0.014, 0.005);
      box(rim, 0, 0.300, -0.670, 0.154, 0.015, 0.012);
      for (const x of [-0.084, 0.084]) {
        box(trim, x, 0.357, -0.667, 0.013, 0.257, 0.013);
        for (const y of [0.254, 0.449]) box(rim, x, y, -0.672, 0.044, 0.019, 0.012);
      }
    }
    return finish();
  }

  drawStreetVehicle({ add, box, lamp, wheel }, variant, paint, highDetail);
  return finish();
}
