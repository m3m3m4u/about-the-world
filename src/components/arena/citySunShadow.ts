import { Vector3 } from "three";

export type SunPosition = [number, number, number];

export function getCitySunShadow(size: number, position: SunPosition, level: number) {
  const towardSun = new Vector3(...position).normalize();
  const right = new Vector3(0, 1, 0).cross(towardSun).normalize();
  const up = towardSun.clone().cross(right);
  const edge = size / 2 + 3;
  const height = 7;
  const horizontalExtent = (axis: Vector3) => edge * (Math.abs(axis.x) + Math.abs(axis.z));
  const width = horizontalExtent(right);
  const rise = horizontalExtent(up);
  const depth = horizontalExtent(towardSun);
  const distance = Math.max(new Vector3(...position).length(), depth + height * towardSun.y + 3);

  return {
    position: towardSun.multiplyScalar(distance).toArray(),
    camera: [-width, width, rise + height * up.y, -rise - 1, 1, distance + depth + 2] as const,
    resolution: level >= 3 ? 2048 : level === 2 ? 1536 : 0,
  };
}

const raisedStreets = new Set(["road-bridge", "road-slant", "road-slant-down", "road-highway-ramp", "road-highway-bridge"]);

export function castsCityBuildingShadow(type: string) {
  // Ground-level asphalt receives shadows but need not be rendered in the depth pass.
  return !type.startsWith("road-") || raisedStreets.has(type);
}
