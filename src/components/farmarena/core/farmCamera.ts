export const FARM_CAMERA_MIN_DISTANCE = 5;

export function getFarmCameraMaxDistance(gridSize: number) {
  return Math.max(120, gridSize * 2.5);
}
