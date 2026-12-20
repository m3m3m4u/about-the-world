export interface FarmLandscapeBounds { minX: number; maxX: number; minZ: number; maxZ: number }

/** World-space chunks follow the visible area rather than stopping at the owned farm. */
export function getFarmLandscapeBounds(x: number, z: number, distance: number, aspect: number): FarmLandscapeBounds {
  const centerX = Math.round(x / 16) * 16, centerZ = Math.round(z / 16) * 16;
  const radius = Math.min(80, Math.max(48, Math.ceil((distance * 0.7 * Math.max(1, aspect) + 16) / 16) * 16));
  return { minX: centerX - radius, maxX: centerX + radius, minZ: centerZ - radius, maxZ: centerZ + radius };
}
