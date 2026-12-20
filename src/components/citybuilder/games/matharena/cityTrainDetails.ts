import { BoxGeometry, CylinderGeometry, PlaneGeometry, Quaternion, TorusGeometry, Vector3, type BufferGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { coloredGeometry } from "./cityColoredGeometry";

type TrainParts = ReturnType<typeof coloredGeometry>;
export type PassengerWindow = { z: number; width: number; y: number; height: number };

const steel = "#a3afb0";
const charcoal = "#37464c";
const aluminum = "#ced6ce";
const deepGlass = "#314e61";
const brightGlass = "#8aacb6";
const amber = "#ddb860";

export function detailedBogie({ box }: TrainParts, axleOffset: number) {
  for (const side of [-1, 1]) {
    for (const offset of [-axleOffset, axleOffset]) {
      box(charcoal, side * 0.076, 0.049, offset + 0.014, 0.027, 0.015, 0.014);
    }

    // Axle-box covers, leaf springs and the equalizer beam are separate pieces.
    box(steel, side * 0.087, 0.048, 0, 0.014, 0.011, 0.079);
    for (const z of [-0.017, 0.017]) {
      for (let spring = 0; spring < 5; spring++) {
        box(spring % 2 ? charcoal : aluminum, side * 0.088, 0.048 + spring * 0.005, z, 0.016, 0.003, 0.014);
      }
    }
  }
}

export function trainRoofGrille({ add, box }: TrainParts, x: number, y: number, z: number, width: number, length: number) {
  box(steel, x, y, z, width, 0.007, length);
  box(charcoal, x, y + 0.004, z, width - 0.012, 0.004, length - 0.014);
  const radius = Math.min(width * 0.36, length * 0.31);
  add(new TorusGeometry(radius, 0.0023, 5, 14).rotateX(-Math.PI / 2)
    .translate(x, y + 0.009, z), aluminum);
  for (let blade = 0; blade < 7; blade++) {
    const angle = blade * Math.PI * 2 / 7;
    add(new BoxGeometry(radius * 0.36, 0.003, radius * 0.80).rotateY(angle + 0.35)
      .translate(x + Math.sin(angle) * radius * 0.5, y + 0.008, z + Math.cos(angle) * radius * 0.5), steel);
  }
  for (let slat = -3; slat <= 3; slat++) {
    box(steel, x, y + 0.011, z + slat * length * 0.115, width - 0.012, 0.002, 0.003);
  }
}

export function trainDoor({ box }: TrainParts, side: number, z: number, width: number, x = 0.116) {
  for (const edge of [-1, 1]) {
    box(charcoal, side * x, 0.165, z + edge * width * 0.47, 0.006, 0.125, 0.003);
    box(aluminum, side * (x + 0.001), 0.197, z + edge * width * 0.34, 0.004, 0.059, 0.003);
    box(amber, side * (x + 0.001), 0.147, z + edge * width * 0.22, 0.004, 0.007, 0.006);
  }
  box(charcoal, side * x, 0.164, z, 0.004, 0.134, 0.0025);
  for (const y of [0.096, 0.105, 0.114]) {
    box(y === 0.114 ? amber : aluminum, side * (x - 0.003), y, z, 0.010, 0.003, width * 0.94);
  }
}

export function trainWindow({ box }: TrainParts, side: number, z: number, width: number, x: number) {
  // Narrow glazing channels and individually shaded panes read from either side.
  box(steel, side * x, 0.182, z, 0.005, 0.005, width + 0.003);
  box(aluminum, side * x, 0.230, z, 0.004, 0.004, width + 0.002);
  box(brightGlass, side * x, 0.213, z - width * 0.13, 0.004, 0.007, width * 0.64);
  box(deepGlass, side * x, 0.197, z + width * 0.11, 0.004, 0.011, width * 0.62);
  box(steel, side * (x + 0.001), 0.203, z - width * 0.25, 0.004, 0.044, 0.003);
}

export function trainPassengerSaloon({ add, box, glaze }: TrainParts & { glaze?: (shape: BufferGeometry) => void },
  windows: readonly PassengerWindow[], upholstery: string, layout: "tables" | "commuter" | "regional") {
  const first = windows[0];
  const last = windows[windows.length - 1];
  const from = first.z - first.width / 2 - 0.006;
  const to = last.z + last.width / 2 + 0.006;
  const middle = (from + to) / 2;
  box("#585957", 0, 0.115, middle, 0.187, 0.009, to - from);
  box("#a59a80", 0, 0.121, middle, 0.031, 0.003, to - from);
  box("#f1e4c2", 0, 0.249, middle, 0.035, 0.004, to - from);
  for (const z of [from, to]) box("#c9b99b", 0, 0.184, z, 0.163, 0.127, 0.005);

  for (const [row, { z, width, y, height }] of windows.entries()) {
    const facing = layout === "tables" && row % 2 ? 1 : -1;
    for (const side of [-1, 1]) {
      // Recess the pane inside the rubber seal; the bright top trim catches daylight.
      glaze?.(new PlaneGeometry(width + 0.001, height + 0.001).rotateY(side * Math.PI / 2).translate(side * 0.113, y, z));
      for (const edge of [-1, 1]) {
        box(charcoal, side * 0.111, y, z + edge * (width / 2 + 0.001), 0.014, height + 0.007, 0.005);
        box(edge > 0 ? aluminum : charcoal, side * 0.111, y + edge * (height / 2 + 0.001), z,
          0.014, 0.004, width + 0.009);
      }

      const seatZ = z + facing * width * 0.13;
      const backZ = seatZ + facing * width * 0.17;
      box(charcoal, side * 0.057, 0.132, seatZ, 0.045, 0.022, 0.014);
      add(new RoundedBoxGeometry(0.061, 0.014, width * 0.76, 1, 0.003).translate(side * 0.056, 0.148, seatZ), upholstery);
      add(new RoundedBoxGeometry(0.061, 0.057, 0.011, 1, 0.003).translate(side * 0.056, 0.179, backZ), upholstery);
      add(new RoundedBoxGeometry(0.049, 0.017, 0.013, 1, 0.003).translate(side * 0.057, 0.208, backZ),
        layout === "commuter" ? brightGlass : "#e4d3b6");
      box(steel, side * 0.024, 0.164, seatZ, 0.005, 0.004, width * 0.55);
      if (layout === "tables" && row % 2 === 0 && row + 1 < windows.length) {
        const tableZ = (z + windows[row + 1].z) / 2;
        box("#dfc99e", side * 0.056, 0.179, tableZ, 0.063, 0.006, 0.021);
        box(steel, side * 0.057, 0.146, tableZ, 0.007, 0.057, 0.007);
      }
      if (layout === "commuter" && row % 2 === 0) {
        box(amber, side * 0.017, 0.183, z + width / 2, 0.004, 0.127, 0.004);
      }
    }
  }
}

export function trainConnection({ add, box }: TrainParts, z: number, side: number) {
  for (const x of [-0.059, 0.059]) {
    add(new CylinderGeometry(0.013, 0.013, 0.008, 12).rotateX(Math.PI / 2)
      .translate(x, 0.092, z), steel);
    add(new CylinderGeometry(0.0075, 0.0075, 0.010, 10).rotateX(Math.PI / 2)
      .translate(x, 0.092, z + side * 0.005), charcoal);
  }
  for (let fold = 0; fold < 5; fold++) {
    const at = z - side * fold * 0.003;
    box(fold % 2 ? steel : charcoal, 0, 0.207, at, 0.098, 0.006, 0.002);
    for (const x of [-0.049, 0.049]) box(charcoal, x, 0.153, at, 0.006, 0.110, 0.002);
  }
  box(steel, 0, 0.072, z - side * 0.004, 0.030, 0.018, 0.011);
}

export function trainCabFace({ add, box }: TrainParts, z: number, side: number, mask: boolean) {
  for (const facing of [-1, 1]) {
    const x = facing * (mask ? 0.050 : 0.055);
    box(aluminum, x, 0.150, z - side * 0.002, 0.025, 0.005, 0.006);
    if (mask) {
      add(new BoxGeometry(0.039, 0.005, 0.004).rotateZ(facing * 0.37)
        .translate(x * 0.8, 0.196, z - side * 0.006), charcoal);
    }
  }
  for (let notch = 0; notch < 8; notch++) {
    box(notch % 3 ? charcoal : steel, (notch - 3.5) * 0.008, 0.101, z - side * 0.005, 0.004, 0.012, 0.005);
  }
}

export function trainPantograph({ add, box }: TrainParts) {
  const bar = (from: [number, number, number], to: [number, number, number]) => {
    const origin = new Vector3(...from);
    const axis = new Vector3(...to).sub(origin);
    const member = new CylinderGeometry(0.004, 0.004, axis.length(), 7)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis.clone().normalize()));
    add(member.translate(...origin.addScaledVector(axis, 0.5).toArray()), "#9b6e74");
  };
  for (const x of [-0.034, 0.034]) {
    bar([x, 0.291, -0.097], [x, 0.318, -0.024]);
    bar([x, 0.318, -0.024], [x, 0.340, -0.064]);
    bar([x, 0.291, -0.025], [x, 0.318, -0.098]);
    bar([x, 0.318, -0.098], [x, 0.340, -0.064]);
    for (const z of [-0.098, -0.033]) {
      add(new CylinderGeometry(0.011, 0.012, 0.020, 8).translate(x, 0.293, z), charcoal);
      for (const y of [0.290, 0.298, 0.304]) {
        add(new CylinderGeometry(0.012, 0.012, 0.003, 8).translate(x, y, z), aluminum);
      }
    }
  }
  box(charcoal, 0, 0.343, -0.064, 0.139, 0.007, 0.017);
  box(steel, 0, 0.348, -0.064, 0.120, 0.004, 0.008);
}

export function detailedTank({ add, box }: TrainParts) {
  for (const z of [-0.124, -0.090, 0.090, 0.124]) {
    add(new TorusGeometry(0.083, 0.0025, 5, 24).translate(0, 0.177, z), steel);
  }
  box(charcoal, 0, 0.263, 0.027, 0.051, 0.006, 0.148);
  for (let tread = 0; tread < 11; tread++) {
    box(aluminum, 0, 0.269, -0.040 + tread * 0.013, 0.048, 0.003, 0.007);
  }
  for (const side of [-1, 1]) {
    for (const z of [-0.037, 0.038, 0.099]) {
      box(steel, side * 0.028, 0.269, z, 0.004, 0.016, 0.004);
    }
    box(aluminum, side * 0.028, 0.276, 0.031, 0.004, 0.004, 0.141);
    box(steel, side * 0.071, 0.104, 0, 0.008, 0.010, 0.190);
  }
}

export function detailedContainer({ box }: TrainParts, rib: string, cap: string) {
  for (let index = 0; index < 19; index++) {
    const z = -0.151 + index * 0.0168;
    box(index % 4 ? rib : cap, 0, 0.263, z, 0.173, 0.006, 0.007);
  }
  for (const side of [-1, 1]) {
    for (const z of [-0.151, 0.151]) {
      box(cap, side * 0.093, 0.179, z, 0.010, 0.152, 0.012);
      box(aluminum, side * 0.096, 0.101, z, 0.007, 0.020, 0.016);
    }
    for (let ribIndex = 0; ribIndex < 20; ribIndex++) {
      box(rib, side * 0.094, 0.178, -0.151 + ribIndex * 0.0159, 0.006, 0.144, 0.007);
    }
    box(steel, side * 0.073, 0.176, -0.170, 0.005, 0.136, 0.006);
    for (const height of [0.129, 0.166, 0.220]) {
      box(aluminum, side * 0.040, height, -0.173, 0.051, 0.006, 0.005);
    }
  }
}
