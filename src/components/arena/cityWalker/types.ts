export interface WalkerVehicleCollider {
  x: number;
  y: number;
  z: number;
  yaw: number;
  halfWidth: number;
  halfLength: number;
  height: number;
  vx: number;
  vz: number;
  kind: 'car' | 'bus' | 'train' | 'vessel';
}

export type WalkerVehicleRegistry = {
  current: Map<string, WalkerVehicleCollider>;
};
