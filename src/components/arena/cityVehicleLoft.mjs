import { BufferGeometry, Float32BufferAttribute } from 'three';

/** @typedef {{z: number, width: number, y: number, height: number}} SideWindow */

/** Split a vertical side panel around its window bands, including stacked decks. */
function addWindowPanel(vertices, a, b, side, windows) {
  const [bottom, top] = side === 2 ? [2, 3] : [7, 6];
  const start = a[bottom][2];
  const end = b[bottom][2];
  function edge(z, floor, ceiling) {
    const t = (z - start) / (end - start);
    const x = a[bottom][0] + (b[bottom][0] - a[bottom][0]) * t;
    const low = a[bottom][1] + (b[bottom][1] - a[bottom][1]) * t;
    const high = a[top][1] + (b[top][1] - a[top][1]) * t;
    return [[x, Math.min(high, Math.max(low, floor)), z], [x, Math.max(low, Math.min(high, ceiling)), z]];
  }
  function strip(from, to, floor = -Infinity, ceiling = Infinity) {
    if (to <= from) return;
    const [aBottom, aTop] = edge(from, floor, ceiling);
    const [bBottom, bTop] = edge(to, floor, ceiling);
    if (aBottom[1] === aTop[1] && bBottom[1] === bTop[1]) return;
    if (side === 2) vertices.push(...aBottom, ...aTop, ...bBottom, ...bBottom, ...aTop, ...bTop);
    else vertices.push(...aTop, ...aBottom, ...bTop, ...bTop, ...aBottom, ...bBottom);
  }
  const openings = windows.map(({ z, width, y, height }) => ({
    from: Math.max(start, z - width / 2), to: Math.min(end, z + width / 2),
    bottom: y - height / 2, top: y + height / 2,
  })).filter(opening => opening.to > opening.from).sort((a, b) => a.bottom - b.bottom);
  const cuts = [...new Set([start, end, ...openings.flatMap(({ from, to }) => [from, to])])].sort((a, b) => a - b);
  for (let index = 1; index < cuts.length; index++) {
    const from = cuts[index - 1];
    const to = cuts[index];
    let floor = -Infinity;
    for (const opening of openings) {
      if (opening.from > from || opening.to < to) continue;
      strip(from, to, floor, opening.bottom);
      floor = opening.top;
    }
    strip(from, to, floor);
  }
}

/**
 * Sweeps a chamfered body through successive cross-sections along +Z.
 * @param {readonly [z: number, width: number, bottom: number, top: number, bevel?: number][]} sections
 * @param {readonly SideWindow[]} [windows] Non-overlapping openings on both long sides.
 */
export function createVehicleLoft(sections, windows) {
  const rings = sections.map(([z, width, bottom, top, bevel = 0.16]) => {
    const side = width / 2;
    const inner = side * (1 - 2 * bevel);
    const chamfer = (top - bottom) * bevel;
    return [
      [-inner, bottom, z], [inner, bottom, z], [side, bottom + chamfer, z],
      [side, top - chamfer, z], [inner, top, z], [-inner, top, z],
      [-side, top - chamfer, z], [-side, bottom + chamfer, z],
    ];
  });
  const vertices = [];
  for (let ring = 1; ring < rings.length; ring++) {
    const a = rings[ring - 1];
    const b = rings[ring];
    for (let i = 0; i < a.length; i++) {
      if (windows?.length && (i === 2 || i === 6)) {
        addWindowPanel(vertices, a, b, i, windows);
        continue;
      }
      const next = (i + 1) % a.length;
      vertices.push(...a[i], ...a[next], ...b[i], ...b[i], ...a[next], ...b[next]);
    }
  }
  const first = rings[0];
  const last = rings.at(-1);
  for (let i = 1; i < first.length - 1; i++) {
    vertices.push(...first[0], ...first[i + 1], ...first[i], ...last[0], ...last[i], ...last[i + 1]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}
