import { BoxGeometry, BufferAttribute, BufferGeometry, Color } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function coloredGeometry() {
  const parts: BufferGeometry[] = [];
  function add(shape: BufferGeometry, color: string) {
    const piece = shape.index ? shape.toNonIndexed() : shape;
    if (piece !== shape) shape.dispose();
    piece.deleteAttribute("uv");
    const count = piece.getAttribute("position").count;
    const vertexColors = new Uint8Array(count * 3);
    const { r, g, b } = new Color(color);
    for (let i = 0; i < vertexColors.length; i += 3) {
      vertexColors[i] = Math.round(r * 255);
      vertexColors[i + 1] = Math.round(g * 255);
      vertexColors[i + 2] = Math.round(b * 255);
    }
    piece.setAttribute("color", new BufferAttribute(vertexColors, 3, true));
    parts.push(piece);
  }
  function box(color: string, x: number, y: number, z: number, w: number, h: number, d: number, rotation = 0, pitch = 0) {
    add(new BoxGeometry(w, h, d).rotateZ(pitch).rotateY(rotation).translate(x, y, z), color);
  }
  function finish() {
    const geometry = mergeGeometries(parts);
    parts.forEach(part => part.dispose());
    return geometry;
  }
  return { add, box, finish };
}
