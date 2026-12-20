import { CylinderGeometry, TorusGeometry, type BufferGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { createVehicleLoft } from '@/components/arena/cityVehicleLoft.mjs';
import { drawCityLettering } from '@/components/arena/cityModelLettering.mjs';
import { coloredGeometry } from './cityColoredGeometry';
import { RAIL_HALF_GAUGE } from './cityRailPaths';
import { transitVehicles, type TrainModel } from './cityTransit';
import {
  detailedBogie, detailedContainer, detailedTank, trainCabFace, trainConnection, trainDoor,
  trainPantograph, trainPassengerSaloon, trainRoofGrille, trainWindow,
} from './cityTrainDetails';

const darkGlass = '#283b4b';
const reflectedGlass = '#7094a1';
const alloy = '#7b8384';
const runningGear = '#2c3135';
const warmWhite = '#fff2d1';
export const bogieAxleOffset = 0.035;
export const trainWheelRadius = 0.030;
export const trainAxleHeight = 0.031;
export const commuterDoorWidth = 0.062;
const commuterDoorHeight = 0.116;
const commuterDoorY = 0.177;

type TrainParts = ReturnType<typeof coloredGeometry> & {
  bogies: number[];
  doors: number[];
  glaze?: (shape: BufferGeometry) => void;
  lens?: (x: number, y: number, z: number, width: number, height: number) => void;
};

function rounded(add: TrainParts['add'], tint: string, x: number, y: number, z: number,
  width: number, height: number, length: number, radius: number) {
  add(new RoundedBoxGeometry(width, height, length, 2, radius).translate(x, y, z), tint);
}

function trainLamp(parts: TrainParts, x: number, y: number, z: number, width: number, height: number, depth: number) {
  parts.box('#353e42', x, y, z, width, height, depth);
  parts.lens?.(x, y, z + Math.sign(z) * (depth / 2 + 0.0005), width - 0.004, height - 0.004);
}

function sidePlate(box: TrainParts['box'], side: number, x: number, y: number, z: number,
  width: number, height: number, label: string, background: string, foreground = warmWhite) {
  const letterWidth = label.length === 1 ? height * 0.41 : width - height * 0.37;
  box(background, side * x, y, z, 0.004, height, width);
  drawCityLettering((color, dx, dy, w, h) => box(color, side * (x + 0.003), y + dy, z - side * dx,
    0.002, h, w), label, foreground, letterWidth, height * 0.64);
}

function regionalTrain(parts: TrainParts, paint: string, coach: boolean, detail: boolean) {
  const { add, box } = parts;
  const end = coach ? 0.215 : 0.267;
  const belt = coach ? '#eddfbc' : warmWhite;
  const roof = coach ? '#56595b' : '#656964';
  const windows = coach ? [-0.111, -0.037, 0.037, 0.111] : [-0.205, 0.205];
  const openings = coach && detail ? windows.map(z => ({ z, width: 0.045, y: 0.205, height: 0.045 })) : [];
  add(createVehicleLoft([
    [-end, 0.188, 0.087, 0.251],
    [-end + 0.020, 0.220, 0.078, 0.267],
    [end - 0.019, 0.220, 0.078, 0.267],
    [end, 0.188, 0.087, 0.251],
  ], openings), paint);
  add(createVehicleLoft([
    [-end + 0.004, 0.173, 0.248, 0.272, 0.20],
    [-end + 0.026, 0.215, 0.248, 0.301, 0.23],
    [end - 0.026, 0.215, 0.248, 0.301, 0.23],
    [end - 0.004, 0.173, 0.248, 0.272, 0.20],
  ]), roof);
  box(runningGear, 0, 0.064, 0, 0.172, 0.047, end * 2 - 0.018);
  box('#636963', 0, 0.058, 0, 0.150, 0.046, 0.134);
  if (openings.length) trainPassengerSaloon(parts, openings, '#84564a', 'regional');
  for (const side of [-1, 1]) {
    const beltLength = end * 2 - 0.043;
    if (openings.length) {
      box(belt, side * 0.109, 0.162, 0, 0.006, 0.040, beltLength);
      box(belt, side * 0.109, 0.231, 0, 0.006, 0.006, beltLength);
      let start = -beltLength / 2;
      for (const { z, width } of openings) {
        const edge = z - width / 2;
        box(belt, side * 0.109, 0.205, (start + edge) / 2, 0.006, 0.046, edge - start);
        start = z + width / 2;
      }
      box(belt, side * 0.109, 0.205, (start + beltLength / 2) / 2, 0.006, 0.046, beltLength / 2 - start);
    } else {
      box(belt, side * 0.109, 0.188, 0, 0.006, coach ? 0.092 : 0.046, beltLength);
    }
    box('#e8ac62', side * 0.110, 0.127, 0, 0.006, 0.007, end * 2 - 0.057);
    if (!openings.length) {
      for (const z of windows) {
        rounded(add, darkGlass, side * 0.112, 0.205, z, 0.007, 0.058, coach ? 0.053 : 0.041, 0.003);
        box(reflectedGlass, side * 0.117, 0.216, z, 0.002, 0.012, coach ? 0.043 : 0.031);
        box('#9eaaab', side * 0.116, 0.181, z, 0.003, 0.006, coach ? 0.048 : 0.036);
        if (detail) trainWindow(parts, side, z, 0.040, 0.117);
      }
    }
    if (coach) {
      for (const z of [-0.174, 0.174]) {
        box('#dfc7a6', side * 0.111, 0.168, z, 0.008, 0.139, 0.040);
        box(darkGlass, side * 0.117, 0.197, z, 0.006, 0.055, 0.027);
        box('#826e5b', side * 0.117, 0.148, z - 0.011, 0.006, 0.009, 0.010);
        box(alloy, side * 0.106, 0.081, z, 0.020, 0.009, 0.047);
        if (detail) trainDoor(parts, side, z, 0.039);
      }
      sidePlate(box, side, 0.113, 0.144, -0.128, 0.023, 0.025, '2', '#8e4a3e');
      box('#ccb6a1', side * 0.112, 0.244, 0, 0.006, 0.008, 0.354);
    } else {
      rounded(add, '#7f332d', side * 0.108, 0.180, 0, 0.009, 0.061, 0.188, 0.004);
      for (const z of [-0.073, -0.048, -0.023, 0.002, 0.027, 0.052, 0.077]) {
        box('#462e30', side * 0.114, 0.181, z, 0.003, 0.049, 0.009);
      }
      sidePlate(box, side, 0.113, 0.228, 0, 0.138, 0.032, 'REGIO', '#70372f');
      box('#e0b87c', side * 0.112, 0.127, 0, 0.006, 0.007, 0.327);
      if (detail) {
        for (let vent = 0; vent < 16; vent++) {
          box(vent % 3 ? alloy : '#573330', side * 0.116, 0.181, -0.084 + vent * 0.011,
            0.004, 0.043, 0.004);
        }
        for (const run of [-0.13, 0.13]) {
          box('#773933', side * 0.110, 0.152, run, 0.007, 0.046, 0.069);
          box(alloy, side * 0.115, 0.161, run + 0.024, 0.006, 0.006, 0.021);
        }
      }
    }
    parts.bogies.push(side * end * 0.66);
  }
  if (coach) {
    box(runningGear, 0, 0.157, -end, 0.123, 0.145, 0.021);
    for (const x of [-0.074, 0.074]) trainLamp(parts, x, 0.132, -end, 0.020, 0.015, 0.009);
    rounded(add, '#7b8480', 0, 0.298, 0.017, 0.090, 0.018, 0.123, 0.006);
    for (const z of [-0.020, 0.007, 0.034, 0.061]) box('#4f6162', 0, 0.308, z, 0.069, 0.006, 0.009);
    if (detail) {
      trainRoofGrille(parts, 0, 0.308, 0.021, 0.081, 0.099);
      trainConnection(parts, -end + 0.004, -1);
      trainConnection(parts, end - 0.012, 1);
    }
  } else {
    for (const z of [-end, end]) {
      rounded(add, belt, 0, 0.181, z, 0.184, 0.113, 0.016, 0.007);
      for (const x of [-0.046, 0.046]) {
        rounded(add, darkGlass, x, 0.201, z * 1.030, 0.066, 0.044, 0.010, 0.004);
        trainLamp(parts, x * 1.31, 0.133, z * 1.034, 0.028, 0.024, 0.012);
      }
      box(runningGear, 0, 0.066, z, 0.141, 0.029, 0.042);
      box('#9c9886', 0, 0.082, z * 1.061, 0.058, 0.013, 0.012);
      if (detail) trainCabFace(parts, Math.sign(z) * (end + 0.012), Math.sign(z), true);
    }
    trainLamp(parts, 0, 0.235, end + 0.005, 0.019, 0.016, 0.013);
    rounded(add, '#8e9690', 0, 0.304, -0.059, 0.089, 0.022, 0.128, 0.010);
    for (const z of [-0.098, -0.070, -0.042, -0.014]) box('#5a6663', 0, 0.315, z, 0.066, 0.006, 0.010);
    box('#595e5a', 0, 0.307, 0.115, 0.082, 0.011, 0.055);
    if (detail) trainRoofGrille(parts, 0, 0.310, -0.056, 0.089, 0.121);
  }
}

function expressTrain(parts: TrainParts, paint: string, short: boolean, detail: boolean) {
  const { add, box } = parts;
  const end = short ? 0.216 : 0.281;
  const cab = end - 0.139;
  const silver = '#e3eceb';
  const windowEnd = cab - 0.018;
  const windowStart = -end + 0.071;
  const windowLength = windowEnd - windowStart;
  const windowCenter = (windowStart + windowEnd) / 2;
  const windows = short ? 4 : 6;
  const openings = detail ? Array.from({ length: windows }, (_, pane) => ({
    z: windowStart + ((pane + 0.5) / windows) * windowLength, width: windowLength / windows - 0.010, y: 0.205, height: 0.046,
  })) : [];
  add(createVehicleLoft([
    [-end, 0.190, 0.072, 0.248, 0.18],
    [-end + 0.021, 0.215, 0.064, 0.280, 0.19],
    [cab, 0.215, 0.064, 0.280, 0.19],
    [cab + 0.043, 0.202, 0.069, 0.263, 0.21],
    [end - 0.042, 0.158, 0.077, 0.201, 0.25],
    [end - 0.013, 0.112, 0.086, 0.152, 0.25],
    [end, 0.074, 0.106, 0.128, 0.21],
  ], openings), silver);
  add(createVehicleLoft([
    [-end, 0.191, 0.084, 0.148],
    [-end + 0.021, 0.219, 0.076, 0.146],
    [cab, 0.219, 0.076, 0.146],
    [end - 0.043, 0.173, 0.082, 0.135],
    [end - 0.010, 0.111, 0.091, 0.128],
    [end + 0.002, 0.071, 0.105, 0.125],
  ]), paint);
  add(createVehicleLoft([
    [cab - 0.017, 0.162, 0.234, 0.284, 0.17],
    [cab + 0.026, 0.164, 0.230, 0.280, 0.21],
    [end - 0.052, 0.134, 0.191, 0.221, 0.21],
    [end - 0.030, 0.098, 0.173, 0.186, 0.18],
  ]), darkGlass);
  // The contrasting nose strip follows the loft, below the windscreen.
  add(createVehicleLoft([
    [cab + 0.025, 0.200, 0.160, 0.176],
    [end - 0.054, 0.177, 0.133, 0.151],
    [end - 0.011, 0.107, 0.109, 0.124],
  ]), paint);
  box(runningGear, 0, 0.062, -0.035, 0.168, 0.046, end * 2 - 0.111);
  box('#4d5b62', 0, 0.161, -end + 0.005, 0.150, 0.160, 0.021);
  if (detail) trainPassengerSaloon(parts, openings, '#376775', 'tables');
  for (const side of [-1, 1]) {
    if (!detail) {
      rounded(add, darkGlass, side * 0.107, 0.203, windowCenter, 0.010, 0.061, windowLength, 0.005);
      box(reflectedGlass, side * 0.113, 0.215, windowCenter, 0.002, 0.012, windowLength - 0.018);
      for (const fraction of [0.23, 0.47, 0.71]) {
        box('#b7c8c9', side * 0.114, 0.204, windowStart + windowLength * fraction, 0.004, 0.055, 0.008);
      }
    }
    box('#e09b55', side * 0.111, 0.145, -0.018, 0.004, 0.010, end * 2 - 0.110);
    sidePlate(box, side, 0.111, 0.164, windowCenter + 0.017, short ? 0.140 : 0.171, 0.030, 'EXPRESS', paint);
    box('#b4c3c4', side * 0.108, 0.168, -end + 0.042, 0.005, 0.128, 0.038);
    box(darkGlass, side * 0.111, 0.198, -end + 0.042, 0.005, 0.042, 0.022);
    trainLamp(parts, side * 0.045, 0.135, end - 0.010, 0.026, 0.015, 0.018);
    if (detail) {
      trainDoor(parts, side, -end + 0.042, 0.038, 0.112);
      box(alloy, side * 0.089, 0.060, -0.054, 0.013, 0.023, 0.128);
    }
  }
  if (!short) trainLamp(parts, 0, 0.176, end - 0.029, 0.024, 0.012, 0.010);
  parts.bogies.push(-end * 0.70, cab + 0.014);
  rounded(add, '#9dafb0', 0, 0.281, -end * 0.31, 0.082, 0.016, 0.102, 0.007);
  for (const x of [-0.023, 0, 0.023]) box('#4d656c', x, 0.290, -end * 0.31, 0.007, 0.005, 0.070);
  if (detail) {
    trainRoofGrille(parts, 0, 0.288, -end * 0.31, 0.079, 0.098);
    trainConnection(parts, -end + 0.003, -1);
    for (const x of [-0.060, 0.060]) {
      box('#abbab9', x, 0.282, -end * 0.37, 0.007, 0.006, 0.167);
      box(paint, x * 0.81, 0.255, cab + 0.041, 0.016, 0.008, 0.028, -0.68);
    }
  }
}

function passengerCar(parts: TrainParts, paint: string, commuter: boolean, detail: boolean, cab?: 'front' | 'rear') {
  const { add, box } = parts;
  const end = commuter ? 0.222 : 0.204;
  const shell = commuter ? paint : '#e3ded9';
  const windows = commuter ? (cab ? [-0.043, 0.035, 0.119, 0.169] : [-0.056, 0, 0.056]) : [-0.080, -0.019, 0.042, 0.103, 0.157];
  const panes = windows.map(z => ({ z, width: commuter && cab && z > 0.1 ? 0.030 : 0.040, y: 0.206, height: 0.044 }));
  const doors = commuter ? (cab ? [-0.126] : [-0.132, 0.132]) : [-0.145];
  const openings = detail ? [...panes] : [];
  if (commuter) {
    parts.doors.push(...doors);
    openings.push(...doors.map(z => ({ z, width: commuterDoorWidth, y: commuterDoorY, height: commuterDoorHeight })));
    openings.sort((a, b) => a.z - b.z);
    for (const z of doors) {
      box('#767e72', 0, 0.114, z, 0.209, 0.010, 0.069);
      box('#c1bb9c', 0, 0.120, z, 0.202, 0.003, 0.046);
      box('#e2d9bd', 0, 0.243, z, 0.204, 0.007, 0.061);
      for (const side of [-1, 1]) for (const edge of [-1, 1]) {
        box('#d7ba62', side * 0.077, 0.180, z + edge * 0.026, 0.005, 0.084, 0.005);
      }
    }
  }
  add(createVehicleLoft([
    [-end, 0.185, 0.091, 0.248, 0.18],
    [-end + 0.024, 0.222, 0.082, 0.274, 0.17],
    [end - 0.029, 0.222, 0.082, 0.274, 0.17],
    [end, 0.184, 0.092, 0.249, 0.18],
  ], openings), shell);
  rounded(add, '#9ca7a9', 0, 0.275, -0.015, 0.180, 0.046, end * 2 - 0.053, 0.021);
  const roofPanel = commuter ? '#718d83' : '#829499';
  for (const z of [-0.098, 0.058]) {
    rounded(add, roofPanel, 0, 0.302, z, 0.111, 0.020, 0.080, 0.008);
    for (const x of [-0.025, 0.025]) box(alloy, x, 0.313, z, 0.012, 0.005, 0.057);
    if (detail) trainRoofGrille(parts, 0, 0.311, z, 0.106, 0.075);
  }
  box(runningGear, 0, 0.067, 0, 0.166, 0.038, end * 2 - 0.030);
  box('#697779', 0, 0.054, 0, 0.153, 0.032, 0.089);
  parts.bogies.push(-end * 0.60, end * 0.60);
  if (detail) trainPassengerSaloon(parts, panes, commuter ? '#507583' : '#843e5a', commuter ? 'commuter' : 'tables');
  for (const side of [-1, 1]) {
    const x = side * 0.110;
    if (commuter) {
      const stripeEnd = end - 0.0285;
      const trimOffset = commuterDoorWidth / 2 + 0.002;
      let stripeStart = -stripeEnd;
      for (const z of doors) {
        const stripeLimit = z - trimOffset;
        box('#bce2be', x, 0.133, (stripeStart + stripeLimit) / 2, 0.005, 0.024, stripeLimit - stripeStart);
        stripeStart = z + trimOffset;
        for (const edge of [-1, 1]) {
          box('#b0c185', x, commuterDoorY, z + edge * trimOffset, 0.014, commuterDoorHeight + 0.007, 0.005);
          box('#c5cfbd', x, commuterDoorY + edge * 0.059, z, 0.014, 0.005, commuterDoorWidth);
        }
        box(alloy, x, 0.092, z, 0.023, 0.013, 0.068);
        box('#e1c572', side * 0.110, 0.118, z, 0.014, 0.004, 0.065);
      }
      box('#bce2be', x, 0.133, (stripeStart + stripeEnd) / 2, 0.005, 0.024, stripeEnd - stripeStart);
    } else {
      box(paint, x, 0.133, 0, 0.005, 0.035, end * 2 - 0.057);
      for (const z of doors) {
        rounded(add, '#c1b9b9', x, 0.164, z, 0.013, 0.144, 0.039, 0.005);
        box(darkGlass, side * 0.119, 0.206, z, 0.004, 0.048, 0.026);
        box(alloy, x, 0.090, z, 0.023, 0.010, 0.039);
        if (detail) trainDoor(parts, side, z, 0.039);
      }
    }
    if (!detail) {
      for (const { z, width } of panes) {
        rounded(add, darkGlass, x, 0.206, z, 0.012, 0.050, width + 0.009, 0.005);
        box(reflectedGlass, side * 0.117, 0.219, z, 0.002, 0.009, width);
      }
    }
    if (commuter) {
      add(new CylinderGeometry(0.019, 0.019, 0.005, 14).rotateZ(Math.PI / 2)
        .translate(side * 0.114, 0.149, 0.036), '#276140');
      drawCityLettering((color, dx, dy, w, h) => box(color, side * 0.118, 0.149 + dy, 0.036 - side * dx, 0.002, h, w),
        'S', '#ecf1d8', 0.020, 0.024);
    } else {
      sidePlate(box, side, 0.112, 0.159, 0.025, 0.191, 0.027, 'INTERCITY', paint);
      sidePlate(box, side, 0.113, 0.160, -0.112, 0.021, 0.028, '2', '#586e74');
    }
    if (detail) {
      for (const z of [-0.081, 0, 0.081]) {
        box(alloy, side * 0.103, 0.110, z, 0.016, 0.020, 0.049);
        box('#596e70', side * 0.112, 0.110, z, 0.004, 0.011, 0.043);
      }
    }
  }
  if (cab) {
    rounded(add, darkGlass, 0, 0.208, end - 0.001, 0.158, 0.061, 0.018, 0.008);
    box(reflectedGlass, 0, 0.224, end + 0.009, 0.126, 0.011, 0.004);
    box('#dfc56e', 0, 0.178, end + 0.010, 0.045, 0.009, 0.006);
    for (const x of [-0.062, 0.062]) trainLamp(parts, x, 0.127, end + 0.001, 0.032, 0.015, 0.021);
    if (cab === 'front') trainLamp(parts, 0, 0.242, end + 0.002, 0.020, 0.013, 0.010);
    if (detail) trainCabFace(parts, end + 0.010, 1, true);
  } else {
    box(runningGear, 0, 0.157, end - 0.002, 0.124, 0.130, 0.017);
    if (!commuter) {
      for (const x of [-0.075, 0.075]) trainLamp(parts, x, 0.128, -end - 0.002, 0.021, 0.016, 0.009);
    }
  }
  box(runningGear, 0, 0.157, -end + 0.002, 0.124, 0.130, 0.017);
  if (detail) {
    trainConnection(parts, -end + 0.003, -1);
    if (!cab) trainConnection(parts, end - 0.003, 1);
  }
}

function intercityEngine(parts: TrainParts, paint: string, detail: boolean) {
  const { add, box } = parts;
  add(createVehicleLoft([
    [-0.271, 0.196, 0.076, 0.253], [-0.228, 0.220, 0.073, 0.277],
    [0.139, 0.220, 0.073, 0.277], [0.201, 0.217, 0.085, 0.259],
    [0.273, 0.169, 0.109, 0.197],
  ]), '#e3ded9');
  add(createVehicleLoft([
    [-0.266, 0.199, 0.110, 0.144], [-0.220, 0.226, 0.106, 0.146],
    [0.151, 0.225, 0.106, 0.146], [0.272, 0.172, 0.112, 0.143],
  ]), paint);
  add(createVehicleLoft([
    [0.149, 0.206, 0.231, 0.277], [0.206, 0.201, 0.198, 0.257],
    [0.253, 0.172, 0.174, 0.216],
  ]), darkGlass);
  box(runningGear, 0, 0.064, -0.009, 0.177, 0.042, 0.480);
  rounded(add, paint, 0, 0.144, 0.266, 0.156, 0.070, 0.021, 0.006);
  for (const side of [-1, 1]) {
    trainLamp(parts, side * 0.055, 0.145, 0.277, 0.033, 0.017, 0.009);
    box(darkGlass, side * 0.112, 0.215, 0.115, 0.008, 0.046, 0.049);
    for (const z of [-0.161, -0.130, -0.099, -0.068, -0.037]) {
      box('#64777c', side * 0.111, 0.193, z, 0.005, 0.046, 0.017);
    }
    sidePlate(box, side, 0.112, 0.160, 0.025, 0.194, 0.035, 'INTERCITY', paint);
    box('#aa5367', side * 0.103, 0.255, -0.066, 0.011, 0.007, 0.316);
    if (!detail) box('#6f575e', side * 0.034, 0.315, -0.064, 0.009, 0.080, 0.009, 0, Math.PI / 4);
    if (detail) {
      trainWindow(parts, side, 0.115, 0.047, 0.115);
      for (let vent = 0; vent < 16; vent++) {
        box(vent % 2 ? alloy : '#55676c', side * 0.114, 0.194, -0.169 + vent * 0.0091,
          0.003, 0.044, 0.0045);
      }
    }
    parts.bogies.push(side * 0.156);
  }
  trainLamp(parts, 0, 0.212, 0.257, 0.022, 0.014, 0.012);
  rounded(add, '#7d8889', 0, 0.281, -0.068, 0.147, 0.023, 0.212, 0.009);
  if (detail) {
    trainPantograph(parts);
    trainCabFace(parts, 0.278, 1, false);
    trainConnection(parts, -0.265, -1);
  } else {
    box('#4d5360', 0, 0.343, -0.064, 0.139, 0.008, 0.015);
  }
  box(runningGear, 0, 0.152, -0.266, 0.124, 0.130, 0.012);
}

function dieselEngine(parts: TrainParts, paint: string, detail: boolean) {
  const { add, box } = parts;
  const safetyStripe = '#f0d47a';
  box(runningGear, 0, 0.072, 0, 0.209, 0.046, 0.444);
  rounded(add, paint, 0, 0.152, -0.082, 0.150, 0.120, 0.252, 0.011);
  rounded(add, '#343d45', 0, 0.205, 0.091, 0.209, 0.191, 0.121, 0.013);
  rounded(add, paint, 0, 0.130, 0.176, 0.149, 0.074, 0.073, 0.009);
  box('#6e787a', 0, 0.301, 0.087, 0.218, 0.017, 0.133);
  box(darkGlass, 0, 0.240, 0.153, 0.151, 0.054, 0.007);
  box(reflectedGlass, 0, 0.256, 0.158, 0.130, 0.009, 0.004);
  for (const side of [-1, 1]) {
    box(reflectedGlass, side * 0.105, 0.245, 0.091, 0.009, 0.054, 0.082);
    box(safetyStripe, side * 0.106, 0.086, 0, 0.007, 0.019, 0.411);
    box('#b2a898', side * 0.091, 0.129, -0.075, 0.009, 0.010, 0.258);
    for (const z of [-0.195, -0.045, 0.054]) box('#d7bb79', side * 0.091, 0.112, z, 0.008, 0.027, 0.008);
    for (const z of [-0.148, -0.127, -0.106, -0.085]) {
      box('#714e31', side * 0.076, 0.166, z, 0.004, 0.054, 0.010);
    }
    sidePlate(box, side, 0.105, 0.190, 0.085, 0.105, 0.037, 'FRACHT', '#513e32', safetyStripe);
    for (const dx of [0.022, 0.054, 0.082]) {
      box('#515049', side * dx, 0.087, 0.225, 0.015, 0.025, 0.002, 0, side * 0.56);
    }
    trainLamp(parts, side * 0.048, 0.137, 0.214, 0.026, 0.018, 0.009);
    parts.bogies.push(side * 0.139);
    if (detail) {
      for (let vent = 0; vent < 15; vent++) {
        box('#654e3b', side * 0.078, 0.168, -0.194 + vent * 0.012, 0.005, 0.049, 0.005);
      }
      box(safetyStripe, side * 0.095, 0.110, -0.069, 0.009, 0.007, 0.286);
      for (let post = 0; post < 8; post++) {
        box(alloy, side * 0.095, 0.095, -0.200 + post * 0.053, 0.007, 0.037, 0.006);
      }
      for (const z of [-0.182, 0.191]) {
        for (const y of [0.059, 0.074, 0.089, 0.104]) {
          box(alloy, side * 0.100, y, z, 0.012, 0.004, 0.027);
        }
      }
    }
  }
  trainLamp(parts, 0, 0.281, 0.153, 0.020, 0.015, 0.012);
  box(safetyStripe, 0, 0.088, 0.219, 0.192, 0.032, 0.015);
  box('#4f5551', 0, 0.225, -0.011, 0.048, 0.034, 0.039);
  if (detail) {
    for (const z of [-0.160, -0.077]) trainRoofGrille(parts, 0, 0.216, z, 0.113, 0.062);
    trainCabFace(parts, 0.219, 1, false);
    trainConnection(parts, -0.213, -1);
  }
}

function freightWagon(parts: TrainParts, type: 'tankWagon' | 'containerWagon' | 'containerWagonAlt', detail: boolean) {
  const { add, box } = parts;
  box(runningGear, 0, 0.071, 0, 0.188, 0.041, 0.360);
  for (const x of [-0.071, 0.071]) trainLamp(parts, x, 0.084, -0.176, 0.019, 0.017, 0.008);
  parts.bogies.push(-0.109, 0.109);
  if (type === 'tankWagon') {
    const metal = '#b7c3c4';
    add(new CylinderGeometry(0.083, 0.083, 0.280, 20).rotateX(Math.PI / 2).translate(0, 0.177, 0), metal);
    for (const z of [-0.143, 0.143]) {
      add(new CylinderGeometry(0.073, 0.083, 0.018, 20).rotateX(z < 0 ? -Math.PI / 2 : Math.PI / 2).translate(0, 0.177, z), metal);
    }
    for (const z of [-0.083, 0.083]) {
      add(new CylinderGeometry(0.085, 0.085, 0.016, 20).rotateX(Math.PI / 2).translate(0, 0.177, z), '#6e7c7d');
      box(runningGear, 0, 0.101, z, 0.133, 0.035, 0.034);
    }
    add(new CylinderGeometry(0.026, 0.026, 0.021, 12).translate(0, 0.266, 0), '#677a79');
    sidePlate(box, 1, 0.084, 0.179, 0, 0.099, 0.037, 'TANK', '#8b673e');
    sidePlate(box, -1, 0.084, 0.194, 0.068, 0.049, 0.025, 'TANK', '#8b673e');
    for (const z of [-0.028, 0.028]) box('#687679', -0.085, 0.170, z, 0.011, 0.137, 0.006);
    for (const y of [0.116, 0.146, 0.176, 0.206, 0.236]) box(alloy, -0.090, y, 0, 0.006, 0.006, 0.058);
    if (detail) detailedTank(parts);
  } else {
    const [container, rib, cap] = type === 'containerWagonAlt'
      ? ['#a85b48', '#bd7960', '#753f39'] : ['#477993', '#6895a7', '#315a6d'];
    box(container, 0, 0.177, 0, 0.184, 0.163, 0.329);
    for (const side of [-1, 1]) {
      for (let z = -0.150; z <= 0.15; z += 0.025) {
        box(rib, side * 0.095, 0.177, z, 0.006, 0.148, 0.009);
      }
      box('#b1c2bd', side * 0.050, 0.176, -0.167, 0.006, 0.131, 0.005);
      sidePlate(box, side, 0.100, 0.195, -0.012, 0.167, 0.038, type === 'containerWagonAlt' ? 'DEPOT' : 'HAFEN', cap);
    }
    box(cap, 0, 0.255, 0, 0.197, 0.012, 0.339);
    for (const x of [-0.065, -0.025, 0.025, 0.065]) box('#bcc9bd', x, 0.177, -0.166, 0.005, 0.122, 0.005);
    if (detail) detailedContainer(parts, rib, cap);
  }
}

type TrainCar = (typeof transitVehicles)[TrainModel]['cars'][number];

function createTrainCar(car: TrainCar, paint: string, detail = false) {
  const reversed = car === 'expressRear' || car === 'commuterRear';
  let head: ReturnType<typeof coloredGeometry> | undefined;
  let tail: ReturnType<typeof coloredGeometry> | undefined;
  let glass: ReturnType<typeof coloredGeometry> | undefined;
  const parts: TrainParts = { ...coloredGeometry(), bogies: [], doors: [] };
  if (detail) parts.glaze = shape => (glass ??= coloredGeometry()).add(shape, '#b8dce2');
  if (!detail) {
    parts.lens = (x, y, z, width, height) => {
      const pointsForward = reversed ? z < 0 : z > 0;
      const lenses = pointsForward ? (head ??= coloredGeometry()) : (tail ??= coloredGeometry());
      lenses.box('#ffffff', x, y, z, width, height, 0.002);
    };
  }
  switch (car) {
    case 'regionalEngine':
    case 'regionalCoach': regionalTrain(parts, paint, car === 'regionalCoach', detail); break;
    case 'expressFront':
    case 'expressRear': expressTrain(parts, paint, car === 'expressRear', detail); break;
    case 'commuterFront': passengerCar(parts, paint, true, detail, 'front'); break;
    case 'commuterCoach': passengerCar(parts, paint, true, detail); break;
    case 'commuterRear': passengerCar(parts, paint, true, detail, 'rear'); break;
    case 'intercityEngine': intercityEngine(parts, paint, detail); break;
    case 'intercityCoach': passengerCar(parts, paint, false, detail); break;
    case 'dieselEngine': dieselEngine(parts, paint, detail); break;
    case 'containerWagon':
    case 'containerWagonAlt':
    case 'tankWagon': freightWagon(parts, car, detail); break;
  }
  const merged = parts.finish();
  const geometry = detail ? mergeVertices(merged) : merged;
  if (geometry !== merged) merged.dispose();
  const glazing = glass?.finish() ?? null;
  const lenses = { head: head?.finish() ?? null, tail: tail?.finish() ?? null };
  for (const mesh of [geometry, glazing, lenses.head, lenses.tail]) {
    if (reversed) mesh?.rotateY(Math.PI);
    mesh?.computeBoundingBox();
  }
  const [rear, front] = parts.bogies;
  const bogies: readonly [number, number] = reversed ? [-front, -rear] : [rear, front];
  const doors = reversed ? parts.doors.map(z => -z) : parts.doors;
  return { geometry, glass: glazing, bogies, doors, ...lenses };
}

function createTrainConsist(model: TrainModel) {
  const { cars, paint } = transitVehicles[model];
  const geometries = new Map<TrainCar, ReturnType<typeof createTrainCar>>();
  const couplerGap = 0.018;
  let length = 0;
  const units = cars.map((car, index) => {
    const meshes = geometries.get(car) ?? createTrainCar(car, paint);
    geometries.set(car, meshes);
    const { geometry, bogies, doors } = meshes;
    const { min, max } = geometry.boundingBox!;
    const offset = -length - max.z;
    const bodyLength = max.z - min.z;
    length += bodyLength + couplerGap;
    // Both timetable directions place the locomotive first; coupled ends stay dark.
    const end = index === 0 ? 'head' : 'tail';
    const lens = index === 0 || index === cars.length - 1 ? meshes[end] : null;
    const lights: { end: 'head' | 'tail'; geometry: BufferGeometry } | null = lens ? { end, geometry: lens } : null;
    return { car, geometry, bogies, doors, offset, length: bodyLength, lights };
  });
  length -= couplerGap;
  return { length, units: units.map(unit => ({ ...unit, offset: unit.offset + length / 2 })) };
}

const trainConsists = new Map<TrainModel, ReturnType<typeof createTrainConsist>>();
const detailedCars = new Map<string, Pick<ReturnType<typeof createTrainCar>, 'geometry' | 'glass'>>();
const wheelsets = new Map<boolean, BufferGeometry>();
const bogieMeshes = new Map<boolean, BufferGeometry>();
let commuterDoorLeaf: BufferGeometry | undefined;

export function getCommuterDoorLeaf() {
  if (commuterDoorLeaf) return commuterDoorLeaf;
  const { box, finish } = coloredGeometry();
  const width = commuterDoorWidth / 2 + 0.0004;
  box('#dedfd2', 0, commuterDoorY, 0, 0.008, commuterDoorHeight, width);
  for (const side of [-1, 1]) {
    box('#495b62', side * 0.0045, 0.202, 0, 0.0015, 0.045, 0.023);
    box('#8aacb6', side * 0.0055, 0.219, 0, 0.001, 0.006, 0.020);
    box('#e5ba60', side * 0.005, 0.158, 0, 0.002, 0.0055, 0.017);
    for (const edge of [-1, 1]) box('#4f5551', side * 0.0045, commuterDoorY, edge * 0.0145, 0.002, 0.113, 0.002);
  }
  commuterDoorLeaf = finish();
  return commuterDoorLeaf;
}

export function getTrainBogie(detail: boolean) {
  let geometry = bogieMeshes.get(detail);
  if (geometry) return geometry;
  const parts = coloredGeometry();
  parts.box(runningGear, 0, 0.055, 0, 0.160, 0.045, 0.109);
  for (const side of [-1, 1]) {
    parts.box(alloy, side * 0.081, 0.054, 0, 0.018, 0.019, 0.049);
    parts.box('#a2a19a', side * 0.082, 0.064, 0, 0.021, 0.009, 0.025);
  }
  if (detail) detailedBogie(parts, bogieAxleOffset);
  geometry = parts.finish();
  bogieMeshes.set(detail, geometry);
  return geometry;
}

export function getTrainWheelset(detail: boolean) {
  let geometry = wheelsets.get(detail);
  if (geometry) return geometry;
  const { add, box, finish } = coloredGeometry();
  const segments = detail ? 24 : 16;
  const boltCount = detail ? 6 : 3;
  function disc(color: string, radius: number, width: number, x: number) {
    add(new CylinderGeometry(radius, radius, width, segments).rotateZ(Math.PI / 2).translate(x, 0, 0), color);
  }
  for (const side of [-1, 1]) {
    const rim = RAIL_HALF_GAUGE + 0.020;
    disc(runningGear, trainWheelRadius, 0.019, side * (RAIL_HALF_GAUGE + 0.009));
    disc('#828c8d', 0.025, 0.004, side * rim);
    disc('#455055', 0.021, 0.005, side * (rim + 0.002));
    disc('#a5aeaf', 0.009, 0.007, side * (rim + 0.004));
    if (detail) {
      add(new TorusGeometry(0.023, 0.0016, 5, segments).rotateY(Math.PI / 2)
        .translate(side * (rim + 0.002), 0, 0), '#97a0a0');
    }
    for (let bolt = 0; bolt < boltCount; bolt++) {
      const angle = bolt * Math.PI * 2 / boltCount;
      const x = side * (rim + 0.005);
      const y = Math.cos(angle) * 0.015;
      const z = Math.sin(angle) * 0.015;
      if (detail) {
        add(new CylinderGeometry(0.0020, 0.0024, 0.003, 6).rotateZ(-side * Math.PI / 2)
          .translate(x, y, z), '#abb5b5');
      } else {
        box('#abb5b5', x, y, z, 0.003, 0.004, 0.004);
      }
    }
    box('#cba75d', side * (rim + 0.004), 0, 0.023, 0.002, 0.004, 0.004);
  }
  geometry = finish();
  wheelsets.set(detail, geometry);
  return geometry;
}

export function getDetailedTrainCar(model: TrainModel, car: TrainCar) {
  const paint = transitVehicles[model].paint;
  const key = car + ":" + paint;
  let detail = detailedCars.get(key);
  if (!detail) {
    const { geometry, glass } = createTrainCar(car, paint, true);
    detail = { geometry, glass };
    detailedCars.set(key, detail);
  }
  return detail;
}

export function getTrainConsist(model: TrainModel) {
  let consist = trainConsists.get(model);
  if (!consist) {
    consist = createTrainConsist(model);
    trainConsists.set(model, consist);
  }
  return consist;
}
