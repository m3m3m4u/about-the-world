import { CylinderGeometry, PlaneGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const cityBusWindowCenters = [-0.536, -0.320, -0.104, 0.112, 0.328, 0.544];
export const isCityBusDoor = z => z === 0.112 || z === 0.544;

export const cityBusDecks = [
  { floor: 0.183, upholstery: '#3e706c', headrest: '#9ac2ab',
    windows: cityBusWindowCenters.map(z => ({ z, y: 0.304, width: 0.151, height: 0.081, door: isCityBusDoor(z) })) },
  { floor: 0.440, upholstery: '#45697d', headrest: '#a9bdcb',
    windows: cityBusWindowCenters.map(z => ({ z, y: 0.539, width: 0.157, height: 0.102, door: false })) },
];

export const cityCoachDeck = {
  floor: 0.213, upholstery: '#804c3f', headrest: '#ecd7ae',
  windows: [-0.471, -0.237, -0.003, 0.231, 0.465].map(z => ({ z, y: 0.389, width: 0.176, height: 0.108, door: z === 0.465 })),
};

export function drawRoadPassengerDeck({ add, box, glaze }, { floor, upholstery, headrest, windows }, kind) {
  const coach = kind === 'coach';
  const lower = kind === 'lower';
  const first = windows[0];
  const last = windows.at(-1);
  const from = first.z - first.width / 2 - 0.017;
  const to = last.z + last.width / 2 + 0.017;
  const middle = (from + to) / 2;
  if (kind === 'upper') {
    const landing = -0.461;
    box('#6e7471', -0.090, floor, middle, 0.292, 0.011, to - from);
    box('#6e7471', 0.146, floor, (landing + to) / 2, 0.180, 0.011, to - landing);
    add(new CylinderGeometry(0.006, 0.006, 0.109, 8).translate(0.049, floor + 0.055, landing), '#d9bc6a');
    box('#d9bc6a', 0.049, floor + 0.109, (from + landing) / 2, 0.008, 0.009, landing - from);
  } else {
    box('#6e7471', 0, floor, middle, 0.472, 0.011, to - from);
  }
  box('#a69a79', 0, floor + 0.007, middle, 0.130, 0.003, to - from);
  box('#c1bb9e', 0, floor + 0.094, to, 0.457, 0.181, 0.010);
  if (coach) box('#c1bb9e', 0, floor + 0.094, from, 0.457, 0.181, 0.010);
  for (const side of [-1, 1]) {
    if (coach) box('#cfbea1', side * 0.172, 0.459, middle, 0.142, 0.015, to - from);
    for (const [index, { z, y, width, height, door }] of windows.entries()) {
      glaze(new PlaneGeometry(width + 0.002, height + 0.002).rotateY(side * Math.PI / 2).translate(side * 0.270, y, z));
      for (const edge of [-1, 1]) {
        box('#374c53', side * 0.270, y, z + edge * (width / 2 + 0.002), 0.010, height + 0.016, 0.010);
        box(edge > 0 ? '#a4b9b8' : '#354852', side * 0.270, y + edge * (height / 2 + 0.002), z,
          0.010, 0.010, width + 0.014);
      }

      if (door && side > 0) {
        // The curbside doors stay closed but reveal a clear vestibule through the glazing.
        add(new CylinderGeometry(0.006, 0.006, 0.198, 8).translate(0.086, floor + 0.100, z + 0.063), '#ddbc5b');
        continue;
      }

      if (!coach && side > 0 && index === 0) continue; // Stairwell at the rear of the double-decker.
      const seatZ = z - width * 0.10;
      const backZ = z - width * 0.30;
      const base = floor + (coach ? 0.080 : lower ? 0.060 : 0.044);
      for (const lane of [0.108, 0.192]) {
        const x = side * lane;
        box('#485359', x, (floor + base) / 2, seatZ, 0.059, base - floor, 0.054);
        add(new RoundedBoxGeometry(0.077, 0.027, width * 0.66, 1, 0.008).translate(x, base, seatZ), upholstery);
        add(new RoundedBoxGeometry(0.077, 0.080, 0.031, 1, 0.009).translate(x, base + 0.047, backZ), upholstery);
        add(new RoundedBoxGeometry(0.066, 0.028, 0.030, 1, 0.006).translate(x, base + 0.086, backZ), headrest);
      }
      box('#94a3a5', side * 0.066, base + 0.032, seatZ, 0.010, 0.010, width * 0.48);
      if (coach) box('#c4b197', side * 0.154, base + 0.047, backZ - 0.016, 0.155, 0.032, 0.010);
    }
  }
  if (lower) {
    for (let step = 0; step < 6; step++) {
      box('#8d8d79', 0.146, floor + 0.020 + step * 0.039, -0.704 + step * 0.044, 0.155, 0.036, 0.046);
      box('#d7ba70', 0.146, floor + 0.039 + step * 0.039, -0.686 + step * 0.044, 0.155, 0.003, 0.010);
    }
  }
}
