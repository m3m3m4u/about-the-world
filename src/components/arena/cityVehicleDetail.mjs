import { BoxGeometry, Color, CylinderGeometry, ExtrudeGeometry, Shape, TorusGeometry, Quaternion, Vector3 } from 'three';
import { createVehicleLoft } from './cityVehicleLoft.mjs';

const metal = '#cfdbd6';
const recess = '#24323a';
const lens = '#f6f2d5';
const red = '#d85a42';
const blue = '#82c6e7';

function wheelArch(radius) {
  const outer = radius + 0.021;
  const inner = radius + 0.009;
  const profile = new Shape();
  profile.absarc(0, 0, outer, 0, Math.PI, false);
  profile.lineTo(-inner, 0);
  profile.absarc(0, 0, inner, Math.PI, 0, true);
  profile.closePath();
  return new ExtrudeGeometry(profile, { depth: 0.021, bevelEnabled: false, curveSegments: 16 });
}

export function drawWheelDetail({ add }, x, z, radius, alloy) {
  const side = Math.sign(x);
  const face = x + side * 0.042;
  const spokes = alloy ? 10 : 8;
  function ring(color, offset, ringRadius, tube, segments = 28) {
    add(new TorusGeometry(ringRadius, tube, 5, segments).rotateY(Math.PI / 2)
      .translate(face + side * offset, radius, z), color);
  }
  function disc(color, offset, r, depth, segments) {
    add(new CylinderGeometry(r, r, depth, segments).rotateZ(Math.PI / 2)
      .translate(face + side * offset, radius, z), color);
  }

  ring('#3a4345', -0.014, radius * 0.90, 0.005);
  ring(metal, 0, radius * 0.70, 0.005);
  ring('#78918e', -0.003, radius * 0.60, 0.005);
  disc(recess, -0.004, radius * 0.64, 0.008, 24);
  disc('#939992', -0.002, radius * 0.46, 0.007, 24);
  disc(metal, 0.009, radius * 0.19, 0.012, 16);
  for (let index = 0; index < spokes; index++) {
    const theta = index * Math.PI * 2 / spokes;
    add(new BoxGeometry(0.010, radius * 0.50, radius * 0.11)
      .rotateX(0.22).translate(0, radius * 0.40, 0)
      .rotateX(theta).translate(face + side * 0.006, radius, z), '#b7c8c4');
  }
  for (let bolt = 0; bolt < 5; bolt++) {
    const theta = bolt * Math.PI * 2 / 5;
    add(new CylinderGeometry(0.005, 0.005, 0.006, 6).rotateZ(Math.PI / 2)
      .translate(face + side * 0.014, radius + Math.cos(theta) * radius * 0.14, z + Math.sin(theta) * radius * 0.14), recess);
  }
  // Two chevron tread rows follow the circumference without extending below the tires.
  for (let block = 0; block < 24; block++) {
    for (const row of [-1, 1]) {
      const theta = (block + (row === 1 ? 0.5 : 0)) * Math.PI / 12;
      add(new BoxGeometry(0.019, 0.005, 0.011).rotateY(row * 0.52)
        .translate(row * 0.015, radius - 0.003, 0)
        .rotateX(theta).translate(x, radius, z), '#374045');
    }
  }
}

export function drawStreetVehicleDetail({ add, box, lamp }, p, variant, paint, belt) {
  const cargo = variant === 'delivery' || variant === 'ambulance';
  const sporty = variant === 'sports' || variant === 'race';
  const left = p.width * 0.5;
  const front = 0.506;
  const rear = -0.510;
  const highlight = '#' + new Color(paint).offsetHSL(0, -0.018, 0.028).getHexString();
  const radius = sporty || variant === 'touring' || variant === 'utility' || variant === 'wagon' || variant === 'van' ? 0.105 : 0.095;
  const arch = wheelArch(radius);

  // Dark grilles get real mesh relief, and the light clusters get separate optics.
  for (let fin = -4; fin <= 4; fin++) {
    box(metal, fin * p.width * 0.026, p.nose - 0.038, front + 0.002, 0.006, 0.028, 0.007);
  }
  box(metal, 0, p.nose - 0.061, front - 0.008, p.width * 0.49, 0.009, 0.015);
  box('#eee8d5', 0, p.nose - 0.078, front - 0.005, 0.102, 0.026, 0.009);
  box('#527a9c', -0.045, p.nose - 0.078, front + 0.001, 0.012, 0.022, 0.002);
  for (const side of [-1, 1]) {
    for (const offset of [-0.025, 0, 0.025]) {
      if (variant !== 'compact' && variant !== 'taxi') {
        lamp('head', lens, side * p.width * 0.293 + offset, p.nose - 0.010, 0.507, 0.016, 0.012, 0.007);
      }
      if (variant !== 'touring') {
        lamp(offset ? 'tail' : 'reverse', offset ? red : lens, side * p.width * 0.293 + offset, p.tail - 0.036, rear,
          0.016, 0.012, 0.008);
      }
    }
    box('#687371', side * p.width * 0.28, 0.131, rear + 0.006, 0.050, 0.021, 0.016, 0.005);
    box(lens, side * p.width * 0.373, p.nose - 0.050, front - 0.013, 0.022, 0.014, 0.013, 0.004);

    // Panel gaps follow the wheelbase; arches hug the wheels with shallow rolled lips.
    for (const axle of [-p.axle, p.axle]) {
      add(arch.clone().rotateY(side * Math.PI / 2).translate(side * (left - 0.012), radius, axle),
        variant === 'utility' ? recess : paint);
    }
    const seam = cargo ? p.hood - 0.17 : -0.046;
    const seamX = side * (left + 0.002);
    box(recess, seamX, belt - 0.069, seam, 0.006, 0.116, 0.007);
    box(metal, side * (left + 0.005), belt - 0.005, (p.hood + p.back) / 2,
      0.010, 0.009, Math.max(0.10, p.hood - p.back - 0.047));
    box('#bacccc', side * (p.width * 0.458 + 0.052), belt + 0.040, p.hood - 0.058,
      0.013, 0.010, 0.026, 0.003);
    if (!cargo) {
      box(recess, seamX, 0.152, -0.028, 0.007, 0.009, 0.32);
      box(metal, side * (left + 0.006), belt - 0.040, seam + 0.031, 0.010, 0.010, 0.044, 0.003);
      box(metal, side * (left + 0.006), belt - 0.040, seam - 0.061, 0.010, 0.010, 0.042, 0.003);
    }
    const wiper = (along, t) => [
      along, belt + (p.roof - belt) * t + 0.003, p.hood + (p.frontRoof - p.hood) * t + 0.006,
    ];
    const pivot = new Vector3(...wiper(side * 0.105, 0.12));
    const axis = new Vector3(...wiper(side * 0.026, 0.33)).sub(pivot);
    const blade = new BoxGeometry(axis.length(), 0.008, 0.010);
    blade.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), axis.clone().normalize()));
    add(blade.translate(...pivot.addScaledVector(axis, 0.5).toArray()), recess);
  }
  arch.dispose();

  if (cargo) {
    const high = variant === 'ambulance' ? 0.522 : 0.49;
    for (const side of [-1, 1]) {
      for (let rib = 0; rib < 9; rib++) {
        box('#b2beb4', side * p.width * 0.516, 0.265 + rib * 0.018, -0.448, 0.010, 0.008, 0.059);
      }
      for (const y of [0.253, 0.367, 0.444]) {
        box(metal, side * p.width * 0.428, y, -0.515, 0.024, 0.017, 0.012, 0.003);
      }
      box('#d7ded4', side * p.width * 0.358, high + 0.013, -0.211, 0.016, 0.018, 0.458);
    }
    box(recess, 0, high + 0.014, -0.28, 0.223, 0.020, 0.188, 0.006);
    for (let slat = 0; slat < 8; slat++) {
      box(metal, 0, high + 0.026, -0.349 + slat * 0.020, 0.190, 0.007, 0.008);
    }
  } else {
    // A raised, chamfered bonnet follows the fall of the body instead of
    // painting a highlight across the old flat surface.
    const hood = Math.max(p.hood + 0.012, 0.208);
    add(createVehicleLoft([
      [hood, p.width * 0.55, belt + 0.006, belt + 0.021],
      [hood + 0.025, p.width * 0.67, belt + 0.006, belt + 0.032],
      [0.408, p.width * 0.65, p.nose + 0.018, p.nose + 0.039],
      [0.454, p.width * 0.57, p.nose + 0.006, p.nose + 0.027],
    ]), highlight);
    if (sporty) {
      for (let vent = 0; vent < 6; vent++) {
        for (const side of [-1, 1]) {
          box(recess, side * 0.103, belt + 0.035 - vent * 0.003, 0.243 + vent * 0.023, 0.052, 0.007, 0.011);
        }
      }
    } else {
      const roofLength = p.frontRoof - p.cabinBack;
      const center = (p.frontRoof + p.cabinBack) / 2;
      for (const side of [-1, 1]) {
        box(variant === 'utility' ? metal : highlight, side * p.width * 0.288, p.roof + 0.027, center,
          0.014, 0.012, roofLength * 0.72, 0.004);
      }
    }
  }
  if (variant === 'police') {
    for (const side of [-1, 1]) {
      for (let optic = 0; optic < 4; optic++) {
        box(optic % 2 ? blue : '#558ab8', side * (0.079 + optic * 0.017), p.roof + 0.053,
          -0.055, 0.010, 0.017, 0.007);
      }
    }
  }
}

export function drawHeavyVehicleDetail({ box, lamp }, variant, visibleInterior = false) {
  const bus = variant === 'bus';
  const coach = variant === 'coach';
  const fire = variant === 'firetruck';
  const passenger = bus || coach;
  const front = bus ? 0.752 : coach ? 0.786 : 0.656;
  const end = bus ? -0.750 : coach ? -0.789 : -0.675;
  const x = passenger ? 0.280 : fire ? 0.282 : 0.270;
  const headlightY = bus ? 0.169 : coach ? 0.195 : 0.238;

  for (let slat = -6; slat <= 6; slat++) {
    box(metal, slat * 0.022, headlightY - 0.035, front + 0.003, 0.006, 0.021, 0.008);
  }
  box('#ece9cf', 0, headlightY - 0.068, front + 0.002, 0.104, 0.021, 0.012);
  for (const side of [-1, 1]) {
    for (let optic = 0; optic < 4; optic++) {
      lamp('head', lens, side * ((coach ? 0.111 : 0.151) + optic * 0.016), headlightY, front + 0.008, 0.009, 0.014, 0.009);
      lamp(optic === 0 ? 'reverse' : 'tail', optic === 0 ? lens : red,
        side * (coach ? 0.160 : 0.182), 0.150 + optic * 0.017, end - 0.003,
        0.041, 0.010, 0.015);
    }
    if (passenger) {
      if (!visibleInterior) {
        for (const height of bus ? [0.308, 0.541] : [0.382]) {
          for (const z of bus ? [-0.536, -0.320, -0.104, 0.112, 0.328, 0.544] : [-0.43, -0.193, 0.046, 0.285]) {
            box('#779ca6', side * x, height + 0.026, z, 0.008, 0.013, 0.155);
            box('#a2bfc1', side * (x + 0.004), height - 0.025, z, 0.007, 0.008, 0.155);
            box(recess, side * (x + 0.004), height, z + 0.065, 0.009, 0.093, 0.008);
          }
        }
      }
      for (const z of [-0.60, -0.22, 0.11, 0.42, 0.62]) {
        box('#f3b365', side * (x - 0.006), 0.149, z, 0.012, 0.014, 0.038, 0.004);
      }
    } else {
      for (const z of [-0.49, -0.24, -0.01]) {
        box(recess, side * x, 0.216, z, 0.012, 0.033, 0.091, 0.004);
        box(metal, side * (x + 0.008), 0.221, z, 0.012, 0.009, 0.069, 0.002);
        if (fire) {
          for (let groove = 0; groove < 8; groove++) {
            box('#54717a', side * (x + 0.008), 0.277 + groove * 0.022, z, 0.006, 0.004, 0.162);
          }
        } else {
          box('#9aaea4', side * x, 0.338, z, 0.010, 0.237, 0.007);
        }
      }
      box(recess, side * 0.282, 0.227, 0.279, 0.030, 0.069, 0.197, 0.007);
      for (const height of [0.204, 0.239]) {
        box(metal, side * 0.300, height, 0.279, 0.018, 0.009, 0.183);
      }
    }
  }
  const roofY = bus ? 0.692 : coach ? 0.568 : fire ? 0.565 : 0.563;
  const roofZ = fire ? -0.27 : -0.31;
  if (fire) {
    for (const side of [-1, 1]) {
      box(recess, side * 0.113, roofY, roofZ, 0.027, 0.020, 0.587);
      box(metal, side * 0.116, roofY + 0.011, roofZ, 0.022, 0.020, 0.592);
    }
    for (let step = 0; step < 13; step++) {
      box(metal, 0, roofY + 0.012, -0.54 + step * 0.042, 0.230, 0.012, 0.013);
    }
    for (const side of [-1, 1]) {
      const hoseX = side * 0.204;
      box('#4b5150', hoseX, 0.565, -0.285, 0.081, 0.036, 0.46, 0.007);
      box('#ac814d', hoseX, 0.585, -0.284, 0.047, 0.021, 0.385, 0.008);
      for (const z of [-0.447, -0.314, -0.172]) {
        box(metal, hoseX, 0.596, z, 0.052, 0.012, 0.020, 0.004);
      }
      box('#e4bf70', side * 0.201, 0.428, end - 0.003, 0.067, 0.018, 0.012);
    }
  } else {
    for (let vent = 0; vent < 9; vent++) {
      box(recess, 0, roofY, roofZ + vent * 0.028, 0.180, 0.013, 0.011);
      box(metal, 0, roofY + 0.006, roofZ + vent * 0.028 + 0.009, 0.180, 0.011, 0.009);
    }
    if (passenger) {
      for (const hatch of [0.23, -0.51]) {
        box('#758a86', 0, roofY - 0.012, hatch, 0.192, 0.027, 0.134, 0.011);
        box('#ccd0b8', 0, roofY + 0.003, hatch, 0.164, 0.020, 0.107, 0.009);
        box(metal, 0, roofY + 0.015, hatch - 0.038, 0.094, 0.011, 0.013);
      }
    }
  }
}
