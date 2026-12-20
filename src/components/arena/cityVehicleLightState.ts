export type VehicleLightState = { braking: boolean; reversing: boolean; indicator?: "turn-left" | "turn-right" };

export function getPlayerVehicleLights(previousSpeed: number, speed: number, throttle: number, brake: boolean): VehicleLightState {
  const wasMoving = Math.abs(previousSpeed) > 0.045;
  return {
    braking: brake || (wasMoving && (previousSpeed * throttle < 0 || speed === 0)),
    reversing: speed < -0.02,
  };
}
