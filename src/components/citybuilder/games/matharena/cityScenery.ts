import { BufferGeometry, Float32BufferAttribute, MathUtils } from "three";

const { smoothstep } = MathUtils;

export function outskirtsHeight(size: number, x: number, z: number) {
  const distance = Math.max(Math.abs(x), Math.abs(z)) - size / 2;
  const rise = smoothstep(distance, 3.2, 15);
  const ridge = 0.5 + 0.5 * Math.sin(x * 0.122 + Math.sin(z * 0.095 + 0.3));
  const hollow = 0.5 + 0.5 * Math.sin(z * 0.146 - x * 0.057 + 2.2);
  return rise * (0.28 + 2.45 * ridge ** 2 + 1.25 * hollow ** 2);
}

function fromSide(side: number, across: number, edge: number): [number, number] {
  switch (side) {
    case 0: return [across, -edge];
    case 1: return [edge, across];
    case 2: return [-across, edge];
    default: return [-edge, -across];
  }
}

function squarePerimeter(size: number, edge: number) {
  const steps = Math.max(12, Math.ceil(size / 1.45));
  return Array.from({ length: steps * 4 }, (_, step) =>
    fromSide(Math.floor(step / steps), (2 * (step % steps) / steps - 1) * edge, edge));
}

export function createCityGroundGeometry(size: number) {
  // The flat interior uses exactly the same vertices as the inner edge of the hills.
  const border = squarePerimeter(size, size / 2);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute([0, 0, 0, ...border.flatMap(([x, z]) => [x, 0, z])], 3));
  geometry.setAttribute("uv", new Float32BufferAttribute([0.5, 0.5, ...border.flatMap(([x, z]) => [0.5 + x / size, 0.5 - z / size])], 2));
  geometry.setIndex(border.flatMap((_, index) => [0, (index + 1) % border.length + 1, index + 1]));
  geometry.computeVertexNormals();
  return geometry;
}

export function createCityOutskirtsGeometry(size: number, outerSize: number) {
  // Sample the nearby hills more densely than the distant ground. All four sides
  // share one indexed perimeter so the corners shade continuously.
  const margin = (outerSize - size) / 2;
  const offsets = [0, 3.2, 4.5, 6, 8, 10, 12, 14, 16, 18, 21, 24, 28, 33, 39, 46, 56, 70, 90, 120, 160, 205]
    .filter(offset => offset < margin);
  offsets.push(margin);
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  offsets.forEach((offset, ring) => {
    const perimeter = squarePerimeter(size, size / 2 + offset);
    const ringSteps = perimeter.length;
    for (const [step, [x, z]] of perimeter.entries()) {
      const y = outskirtsHeight(size, x, z);
      positions.push(x, y, z);
      uvs.push(0.5 + x / outerSize, 0.5 - z / outerSize);
      const variation = 0.5 + 0.5 * Math.sin(0.28 * x + 0.16 * z + Math.sin(0.34 * z));
      const shade = 1 - smoothstep(offset, 0, 8) * (0.11 * variation + 0.04 * (1 - smoothstep(y, 0, 2.9)));
      colors.push(shade, shade, shade * (1 - 0.035 * smoothstep(y, 1, 3.4)));
      if (ring === offsets.length - 1) continue;
      const a = ring * ringSteps + step;
      const b = ring * ringSteps + (step + 1) % ringSteps;
      indices.push(a, b, a + ringSteps, b, b + ringSteps, a + ringSteps);
    }
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export const outskirtsTreeKinds = ["oak", "birch", "pine"] as const;
export type OutskirtsTree = { kind: typeof outskirtsTreeKinds[number]; x: number; z: number; size: number; turn: number; tone: number };

function sample(seed: number) {
  const a = Math.imul(seed ^ (seed >>> 16), 0x7feb352d);
  const b = Math.imul(a ^ (a >>> 15), 0x846ca68b);
  return ((b ^ (b >>> 16)) >>> 0) / 4294967296;
}

export function getOutskirtsTrees(size: number): OutskirtsTree[] {
  const edge = size / 2;
  const groves = Math.max(4, Math.round(size / 7));
  const trees: OutskirtsTree[] = [];
  for (let side = 0; side < 4; side++) {
    for (let grove = 0; grove < groves; grove++) {
      const seed = 193 + 569 * side + 31 * grove;
      const across = ((grove + 0.5) / groves - 0.5) * (size + 11) + (sample(seed + 2) - 0.5) * 5.2;
      const setback = 6.9 + sample(seed + 3) * 11.6 + (grove % 3 === 2 ? 4.8 : 0);
      const predominant = (grove + side * 2) % outskirtsTreeKinds.length;
      const count = 5 + Math.floor(sample(seed + 5) * 4);
      for (let tree = 0; tree < count; tree++) {
        const variation = seed + (tree + 1) * 1129;
        const turn = tree * 2.399963 + sample(seed + 6) * Math.PI * 2;
        const radius = 1.38 * Math.sqrt(tree) + sample(variation) * 0.63;
        const [x, z] = fromSide(side, across + Math.cos(turn) * radius,
          edge + Math.max(4.1, setback + Math.sin(turn) * radius));
        const kind = outskirtsTreeKinds[sample(variation + 2) < 0.68 ? predominant : (predominant + 1 + tree % 2) % outskirtsTreeKinds.length];
        trees.push({ kind, x, z, size: 0.58 + sample(variation + 3) * 0.66,
          turn: sample(variation + 4) * Math.PI * 2, tone: 0.83 + sample(variation + 5) * 0.22 });
      }
    }
  }
  return trees;
}
