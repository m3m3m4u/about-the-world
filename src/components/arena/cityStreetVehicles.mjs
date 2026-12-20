import { BufferGeometry, CylinderGeometry, Float32BufferAttribute } from 'three';
import { createVehicleLoft } from './cityVehicleLoft.mjs';
import { drawStreetVehicleDetail } from './cityVehicleDetail.mjs';
import { drawCityLettering } from './cityModelLettering.mjs';
import { streetCarWheelTrack, touringCarProfile } from './cityTouringCar.mjs';

const profiles = {
  compact: { width: 0.53, axle: 0.30, hood: 0.224, back: -0.323, roof: 0.404, frontRoof: 0.075, cabinBack: -0.193, nose: 0.21, tail: 0.239 },
  wagon: { width: 0.55, axle: 0.31, hood: 0.239, back: -0.439, roof: 0.423, frontRoof: 0.093, cabinBack: -0.339, nose: 0.214, tail: 0.252 },
  utility: { width: 0.57, axle: 0.315, hood: 0.268, back: -0.444, roof: 0.474, frontRoof: 0.125, cabinBack: -0.375, nose: 0.242, tail: 0.266 },
  taxi: { width: 0.54, axle: 0.30, hood: 0.237, back: -0.322, roof: 0.409, frontRoof: 0.104, cabinBack: -0.183, nose: 0.215, tail: 0.246 },
  police: { width: 0.54, axle: 0.31, hood: 0.238, back: -0.407, roof: 0.425, frontRoof: 0.096, cabinBack: -0.307, nose: 0.220, tail: 0.241 },
  van: { width: 0.55, axle: 0.32, hood: 0.365, back: -0.452, roof: 0.513, frontRoof: 0.247, cabinBack: -0.418, nose: 0.245, tail: 0.278 },
  sports: { width: 0.564, axle: 0.322, hood: 0.197, back: -0.378, roof: 0.355, frontRoof: 0.016, cabinBack: -0.161, nose: 0.194, tail: 0.246 },
  race: { width: 0.58, axle: 0.324, hood: 0.200, back: -0.347, roof: 0.346, frontRoof: 0.035, cabinBack: -0.189, nose: 0.191, tail: 0.236 },
  touring: touringCarProfile,
  delivery: { width: 0.46, axle: 0.32, hood: 0.433, back: 0.065, roof: 0.414, frontRoof: 0.335, cabinBack: 0.100, nose: 0.210, tail: 0.225 },
  ambulance: { width: 0.49, axle: 0.322, hood: 0.415, back: 0.055, roof: 0.421, frontRoof: 0.318, cabinBack: 0.096, nose: 0.223, tail: 0.234 },
};

const graphite = '#2c3b42';
const silver = '#a8bdbe';
const glass = '#477182';
const lightGlass = '#7da7b4';
const pale = '#f9efcc';
const ruby = '#ae3d3f';

function sideLettering(box, side, x, y, z, text, color, width, height) {
  drawCityLettering((tint, dx, dy, w, h) => box(tint, side * x, y + dy, z - side * dx, 0.003, h, w),
    text, color, width, height);
}

function quad(add, color, a, b, c, d) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  geometry.computeVertexNormals();
  add(geometry, color);
}

function cabin({ add, box }, p, paint, roofPaint, belt, longCabin) {
  const base = p.width * 0.458;
  const top = p.width * (longCabin ? 0.398 : 0.357);
  for (const [bottomZ, topZ, side] of [[p.hood, p.frontRoof, 1], [p.back, p.cabinBack, -1]]) {
    function windshield(color, low, high, width, offset) {
      function edge(t, sign) {
        return [
          sign * width * (base + (top - base) * t),
          belt + (p.roof - belt) * t,
          bottomZ + (topZ - bottomZ) * t + side * offset,
        ];
      }
      quad(add, color, edge(low, -side), edge(low, side), edge(high, side), edge(high, -side));
    }
    windshield(graphite, 0, 1, 1, 0);
    windshield(side > 0 ? '#608c9f' : glass, 0.08, 0.94, 0.88, 0.002);
    windshield(lightGlass, 0.70, 0.88, 0.88, 0.004);
  }
  for (const side of [-1, 1]) {
    function sidePanel(color, start, end, lower, upper, offset) {
      function corner(s, t) {
        const front = p.hood + (p.frontRoof - p.hood) * t;
        const rear = p.back + (p.cabinBack - p.back) * t;
        return [side * (base + (top - base) * t + offset), belt + (p.roof - belt) * t, front + (rear - front) * s];
      }
      const points = [corner(start, lower), corner(end, lower), corner(end, upper), corner(start, upper)];
      if (side < 0) points.reverse();
      quad(add, color, ...points);
    }
    sidePanel(graphite, 0, 1, 0, 1, 0);
    for (const [start, end] of longCabin ? [[0.06, 0.37], [0.41, 0.76], [0.79, 0.96]] : [[0.06, 0.51], [0.55, 0.94]]) {
      sidePanel(glass, start, end, 0.095, 0.92, 0.002);
      sidePanel(lightGlass, start, end, 0.73, 0.90, 0.003);
    }
    // Painted window sills and compact door mirrors keep the glasshouse framed.
    box(paint, side * base, belt + 0.004, (p.hood + p.back) / 2, 0.014, 0.015, p.hood - p.back - 0.025, 0.005);
    box(graphite, side * base, belt + 0.024, p.hood - 0.054, 0.065, 0.014, 0.029, 0.005);
    box(roofPaint, side * (base + 0.027), belt + 0.037, p.hood - 0.057, 0.045, 0.032, 0.044, 0.010);
    box(silver, side * (base + 0.027), belt + 0.037, p.hood - 0.080, 0.029, 0.018, 0.004);
  }
  add(createVehicleLoft([
    [p.cabinBack - 0.024, top * 1.87, p.roof - 0.012, p.roof + 0.010],
    [p.cabinBack + 0.02, top * 2.03, p.roof - 0.012, p.roof + 0.024],
    [p.frontRoof - 0.029, top * 2.03, p.roof - 0.012, p.roof + 0.024],
    [p.frontRoof + 0.025, top * 1.88, p.roof - 0.013, p.roof + 0.008],
  ]), roofPaint);
}

function bumpers({ add, box, lamp }, p, variant, sporty) {
  const frontLight = p.nose - 0.017;
  const rearLight = p.tail - 0.035;
  box(graphite, 0, p.nose - 0.053, 0.474, p.width * 0.77, 0.060, 0.056, 0.019);
  box(graphite, 0, 0.146, -0.477, p.width * 0.80, 0.057, 0.058, 0.017);
  box('#223138', 0, p.nose - 0.039, 0.498, p.width * 0.33, 0.035, 0.010, 0.004);
  box(silver, 0, p.nose - 0.034, 0.505, p.width * 0.26, 0.008, 0.006);
  box('#ede9d9', 0, 0.157, -0.503, 0.108, 0.027, 0.008, 0.003);
  for (const side of [-1, 1]) {
    const x = side * p.width * 0.293;
    box(graphite, x, frontLight, 0.474, p.width * 0.215, 0.037, 0.052, 0.010);
    if (variant === 'compact' || variant === 'taxi') {
      for (const dx of [-0.023, 0.023]) {
        add(new CylinderGeometry(0.018, 0.021, 0.015, 10).rotateX(Math.PI / 2)
          .translate(x + dx, frontLight + 0.003, 0.499), pale, 'head');
      }
    } else {
      lamp('head', pale, x, frontLight + 0.005, 0.495, p.width * 0.195, sporty ? 0.015 : 0.022, 0.019, 0.006);
    }
    box('#e4a654', side * p.width * 0.369, frontLight - 0.009, 0.485, 0.023, 0.014, 0.031, 0.005);
    box(ruby, x, rearLight, -0.479, p.width * 0.216, 0.040, 0.040, 0.008);
    lamp('tail', '#e67a69', x, rearLight + 0.008, -0.501, p.width * 0.176, 0.011, 0.008, 0.003);
  }
  if (sporty) {
    box(graphite, 0, 0.119, 0.465, p.width * 0.87, 0.024, 0.075, 0.009);
    box(ruby, 0, rearLight + 0.008, -0.474, p.width * 0.59, 0.011, 0.025, 0.004);
  }
  if (variant === 'touring') {
    box('#263b3d', 0, rearLight, -0.490, p.width * 0.76, 0.040, 0.035, 0.013);
    lamp('tail', '#ed5946', 0, rearLight + 0.005, -0.510, p.width * 0.72, 0.013, 0.010, 0.004);
    for (const x of [-0.113, 0.113]) {
      lamp('reverse', '#a7b3b0', x, rearLight - 0.015, -0.509, 0.041, 0.009, 0.008, 0.003);
    }
    box('#a2b3ad', 0, 0.123, -0.495, p.width * 0.57, 0.012, 0.030, 0.005);
    box('#a2b3ad', 0, p.nose - 0.073, 0.493, p.width * 0.61, 0.011, 0.022, 0.004);
    box('#e0d5b6', 0, p.tail - 0.007, -0.483, 0.265, 0.009, 0.012, 0.003);
    for (const x of [-0.154, 0.154]) {
      box('#708680', x, 0.134, -0.499, 0.049, 0.020, 0.018, 0.004);
      box(graphite, x, 0.134, -0.510, 0.026, 0.010, 0.004, 0.002);
    }
  }
}

function cargoCab({ box }, p, paint, ambulance) {
  const high = ambulance ? 0.522 : 0.49;
  const cargo = ambulance ? '#e5e2d6' : '#dbdfd1';
  const accent = ambulance ? '#d06741' : paint;
  box(paint, 0, 0.181, 0.267, p.width, 0.146, 0.43, 0.039);
  box(cargo, 0, (0.12 + high) / 2, -0.186, p.width * 1.03, high - 0.12, 0.621, 0.024);
  box('#c1c6b8', 0, high, -0.186, p.width, 0.021, 0.591, 0.009);
  for (const side of [-1, 1]) {
    const x = side * p.width * 0.52;
    const doorX = side * p.width * 0.236;
    box('#bcc4b9', doorX, 0.333, -0.493, p.width * 0.46, 0.260, 0.015, 0.005);
    box(cargo, doorX, 0.333, -0.504, p.width * 0.412, 0.237, 0.010);
    box(ambulance ? glass : silver, doorX, 0.399, -0.511, p.width * 0.30, 0.074, 0.006);
    box(graphite, side * 0.025, 0.294, -0.512, 0.013, 0.054, 0.009);
    box(accent, x, 0.225, -0.179, 0.014, ambulance ? 0.056 : 0.035, 0.594, 0.005);
    if (ambulance) {
      box(glass, x, 0.361, -0.211, 0.011, 0.126, 0.30, 0.005);
      box('#dfe7df', x + side * 0.006, 0.358, -0.126, 0.010, 0.105, 0.107);
      box('#457f99', x + side * 0.012, 0.358, -0.126, 0.004, 0.079, 0.025);
      box('#457f99', x + side * 0.012, 0.358, -0.126, 0.005, 0.025, 0.079);
      box('#586d74', x + side * 0.003, 0.454, -0.215, 0.010, 0.057, 0.434);
      drawCityLettering((color, dx, dy, w, h) => box(color, x + side * 0.010, 0.454 + dy, -0.215 - side * dx,
        0.004, h, w), 'RETTUNG', '#f8ead2', 0.357, 0.040);
      for (const z of [-0.431, -0.378, 0.054]) box('#f3d581', x + side * 0.008, 0.226, z, 0.004, 0.031, 0.033);
      box(graphite, side * 0.136, high + 0.012, 0.050, 0.091, 0.020, 0.081, 0.006);
      box('#67badf', side * 0.137, high + 0.027, 0.052, 0.084, 0.025, 0.070, 0.008);
    } else {
      const flank = Math.abs(x);
      box('#395b61', x, 0.351, -0.175, 0.012, 0.132, 0.427, 0.005);
      sideLettering(box, side, flank + 0.008, 0.352, -0.175 - side * 0.051, 'PAKET', pale, 0.235, 0.046);
      const parcelZ = -0.175 + side * 0.147;
      box('#dcac67', side * (flank + 0.009), 0.350, parcelZ, 0.006, 0.070, 0.082, 0.004);
      box('#f8df9f', side * (flank + 0.013), 0.362, parcelZ, 0.004, 0.043, 0.018);
      box('#d7aa5d', side * 0.134, 0.217, -0.509, 0.113, 0.014, 0.008);
    }
  }
}

function passengerLivery({ add, box }, p, variant, roofPaint, belt) {
  if (variant === 'compact') {
    box('#e7caaa', 0, p.nose - 0.007, 0.490, p.width * 0.74, 0.016, 0.012, 0.004);
    for (const side of [-1, 1]) {
      box('#dec6ab', side * (p.width / 2 + 0.002), 0.171, -0.035, 0.007, 0.012, 0.406, 0.003);
    }
  }
  if (variant === 'taxi') {
    box(graphite, 0, p.roof + 0.024, -0.015, 0.169, 0.023, 0.077, 0.007);
    box(pale, 0, p.roof + 0.050, -0.015, 0.146, 0.044, 0.057, 0.013);
    for (const side of [-1, 1]) {
      drawCityLettering((color, dx, dy, w, h) => box(color, side * dx, p.roof + 0.051 + dy,
        -0.015 + side * 0.030, w, h, 0.005), 'TAXI', '#594131', 0.101, 0.022);
      const x = side * (p.width / 2 + 0.003);
      box(pale, x, 0.181, 0, 0.008, 0.043, 0.323);
      for (let square = 0; square < 12; square++) {
        box(graphite, x + side * 0.005, 0.172 + (square % 2) * 0.018, -0.143 + square * 0.026,
          0.004, 0.018, 0.026);
      }
    }
  }
  if (variant === 'police') {
    box(graphite, 0, p.roof + 0.031, -0.091, 0.298, 0.026, 0.073, 0.009);
    box(silver, 0, p.roof + 0.048, -0.091, 0.081, 0.023, 0.061, 0.005);
    for (const side of [-1, 1]) {
      box('#59b7df', side * 0.105, p.roof + 0.052, -0.091, 0.081, 0.032, 0.065, 0.010);
      box('#d9e3dd', side * p.width * 0.498, 0.187, -0.033, 0.017, 0.085, 0.425, 0.009);
      box('#b7c761', side * p.width * 0.518, 0.155, -0.033, 0.008, 0.018, 0.393, 0.003);
      sideLettering(box, side, p.width / 2 + 0.014, 0.187, -0.033, 'POLIZEI', '#2e597a', 0.326, 0.036);
    }
  }
  if (variant === 'utility' || variant === 'wagon' || variant === 'van') {
    for (const side of [-1, 1]) {
      const x = side * p.width * 0.28;
      box(variant === 'van' ? roofPaint : graphite, x, p.roof + 0.029, (p.frontRoof + p.cabinBack) / 2,
        0.025, variant === 'van' ? 0.011 : 0.024, (p.frontRoof - p.cabinBack) * 0.82, 0.005);
      if (variant === 'utility') box(silver, x, p.roof + 0.042, (p.frontRoof + p.cabinBack) / 2, 0.020, 0.008, 0.31, 0.004);
    }
  }
  if (variant === 'utility') {
    for (const z of [-0.245, -0.039]) {
      box('#a2b3ad', 0, p.roof + 0.036, z, p.width * 0.56, 0.019, 0.035, 0.006);
    }
    box('#9caaa2', 0, 0.163, 0.497, p.width * 0.51, 0.032, 0.018, 0.007);
    box('#9caaa2', 0, 0.146, -0.493, p.width * 0.53, 0.027, 0.018, 0.006);
    for (const side of [-1, 1]) {
      box('#859590', side * p.width * 0.51, 0.135, 0, 0.017, 0.010, 0.326, 0.003);
    }
  }
  if (variant === 'van') {
    for (const side of [-1, 1]) {
      const x = side * (p.width / 2 + 0.002);
      // The centre seam and low sliding guide sit below the passenger windows.
      box(graphite, x, 0.192, 0.111, 0.007, 0.103, 0.008);
      box('#cbbec9', x, 0.178, -0.098, 0.009, 0.021, 0.386, 0.004);
      box(graphite, x + side * 0.006, 0.178, -0.098, 0.005, 0.006, 0.317);
      box(ruby, side * 0.183, 0.263, -0.467, 0.028, 0.056, 0.018, 0.007);
    }
    box(graphite, 0, 0.189, -0.491, 0.313, 0.014, 0.012, 0.005);
  }
  if (variant === 'wagon' || variant === 'touring') {
    const trimColor = variant === 'touring' ? '#e5d6b7' : '#c1d0d5';
    for (const side of [-1, 1]) {
      box(trimColor, side * (p.width / 2 + 0.002), belt - 0.062, -0.026,
        0.008, 0.012, variant === 'touring' ? 0.434 : 0.462, 0.004);
    }
    if (variant === 'wagon') {
      box('#96a7ab', 0, p.tail - 0.031, -0.476, 0.262, 0.012, 0.019, 0.004);
      box(graphite, 0, p.tail - 0.056, -0.493, 0.123, 0.019, 0.012, 0.004);
    }
  }
  if (variant === 'sports') {
    for (const side of [-1, 1]) {
      box(graphite, side * 0.077, belt + 0.006, 0.242, 0.052, 0.013, 0.095, 0.004);
      box('#667d7f', side * 0.077, belt + 0.013, 0.248, 0.041, 0.005, 0.023);
      const intakeX = p.width * 0.504;
      box(graphite, side * intakeX, 0.187, -0.179, 0.015, 0.056, 0.119, 0.012);
      for (const y of [0.175, 0.188, 0.201]) {
        box('#75837f', side * (intakeX + 0.009), y, -0.179, 0.005, 0.004, 0.083);
      }
      box(graphite, side * 0.138, 0.143, 0.482, 0.118, 0.034, 0.024, 0.009);
      box('#ce8782', side * 0.137, 0.162, 0.487, 0.099, 0.008, 0.014, 0.003);
    }
  }
  if (variant === 'race') {
    for (const x of [-0.031, 0.031]) {
      box('#edcc72', x, belt + 0.006, 0.258, 0.043, 0.012, 0.148, 0.004);
      box('#edcc72', x, p.roof + 0.025, -0.074, 0.043, 0.008, 0.141, 0.004);
    }
    for (const side of [-1, 1]) {
      box(graphite, side * 0.146, 0.274, -0.41, 0.028, 0.097, 0.034);
      add(new CylinderGeometry(0.048, 0.048, 0.006, 12).rotateZ(Math.PI / 2)
        .translate(side * p.width * 0.507, 0.177, -0.041), pale);
      sideLettering(box, side, p.width * 0.507 + 0.005, 0.177, -0.041, '27', graphite, 0.061, 0.043);
    }
    box(graphite, 0, 0.322, -0.409, 0.492, 0.024, 0.110, 0.007);
    for (const x of [-0.244, 0.244]) box('#368884', x, 0.322, -0.409, 0.020, 0.053, 0.116, 0.007);
    box('#edcc72', 0, 0.335, -0.409, 0.257, 0.003, 0.045);
  }
}

export function drawStreetVehicle(tools, variant, paint, highDetail = false) {
  const { add, box, wheel } = tools;
  const p = profiles[variant];
  const cargo = variant === 'delivery' || variant === 'ambulance';
  const sporty = variant === 'sports' || variant === 'race' || variant === 'touring';
  const longCabin = variant === 'utility' || variant === 'van' || variant === 'wagon';
  const roofPaint = { utility: '#e1decb', police: '#e0e5db', ambulance: '#eee8d6', touring: '#e9e3ce' }[variant] ?? paint;
  const belt = cargo ? p.nose + 0.022 : p.nose + 0.035;
  box(graphite, 0, 0.129, 0, p.width * 0.927, 0.085, 0.90, 0.017);
  if (cargo) {
    cargoCab(tools, p, paint, variant === 'ambulance');
  } else {
    add(createVehicleLoft([
      [-0.481, p.width * 0.81, 0.125, p.tail],
      [-0.414, p.width * 0.96, 0.118, p.tail + 0.019],
      [-0.300, p.width, 0.112, belt + 0.009],
      [0.155, p.width, 0.112, belt + 0.009],
      [0.295, p.width * 0.985, 0.120, belt - 0.004],
      [0.423, p.width * 0.935, 0.121, p.nose + 0.020],
      [0.483, p.width * 0.80, 0.132, p.nose],
    ]), paint);
    for (const side of [-1, 1]) {
      const x = side * p.width * 0.493;
      box(graphite, x, 0.132, 0, 0.020, variant === 'utility' ? 0.048 : 0.024, 0.415, 0.007);
      for (const z of longCabin ? [-0.207, 0.02] : [0.026, -0.141]) {
        box(variant === 'police' ? graphite : silver, x + side * 0.008, belt - 0.042, z, 0.011, 0.012, 0.050, 0.004);
      }
    }
  }
  cabin(tools, p, paint, roofPaint, belt, longCabin);
  bumpers(tools, p, variant, sporty);
  passengerLivery(tools, p, variant, roofPaint, belt);
  if (highDetail) drawStreetVehicleDetail(tools, p, variant, paint, belt);
  for (const side of [-1, 1]) {
    for (const z of [-p.axle, p.axle]) {
      wheel(side * p.width * streetCarWheelTrack, z, longCabin || sporty ? 0.105 : 0.095, !cargo);
    }
  }
}
