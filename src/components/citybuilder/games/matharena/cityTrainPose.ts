import { Matrix4, Object3D, Vector3 } from "three";
import { RAIL_SURFACE } from "./cityRailPaths";
import { bogieAxleOffset, trainAxleHeight, trainWheelRadius } from "./cityTrainGeometry";
import type { TrainTimetable } from "./cityTrainMotion";

type TrainPath = TrainTimetable["trips"][number]["path"];

function sampleRail({ distances, points }: TrainPath, distance: number, target: Vector3) {
  let low = 1;
  let high = distances.length - 1;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (distances[mid] < distance) low = mid + 1;
    else high = mid;
  }
  const a = points[low - 1];
  const b = points[low];
  // Extrapolate onto the unused half of the terminal platform, as before.
  const t = (distance - distances[low - 1]) / (distances[low] - distances[low - 1]);
  target.set(a.x + (b.x - a.x) * t, RAIL_SURFACE - 0.008 + a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
}

function faceTrack(object: Object3D, rear: Vector3, front: Vector3) {
  const dx = front.x - rear.x;
  const dy = front.y - rear.y;
  const dz = front.z - rear.z;
  object.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, "YXZ");
  object.updateMatrix();
}

// Reuse the fitting transforms for all cars of one train. Each bogie is a rigid
// chord between its two rail samples, while the body spans the bogie pivots.
export function createTrainPoseSampler() {
  const body = new Object3D();
  const trucks = [new Object3D(), new Object3D()];
  const bogies = trucks.map(() => new Matrix4());
  const wheels = Array.from({ length: 4 }, () => new Matrix4());
  const rear = new Vector3();
  const front = new Vector3();
  const inverseBody = new Matrix4();
  const roll = new Matrix4();

  function sample(path: TrainPath, distance: number, mounts: readonly [number, number]) {
    trucks.forEach((truck, index) => {
      const pivot = distance + mounts[index];
      sampleRail(path, pivot - bogieAxleOffset, rear);
      sampleRail(path, pivot + bogieAxleOffset, front);
      truck.position.addVectors(rear, front).multiplyScalar(0.5);
      faceTrack(truck, rear, front);
    });
    const [back, nose] = trucks;
    body.position.lerpVectors(back.position, nose.position, -mounts[0] / (mounts[1] - mounts[0]));
    faceTrack(body, back.position, nose.position);
    inverseBody.copy(body.matrix).invert();

    roll.makeRotationX(distance / trainWheelRadius);
    trucks.forEach((truck, index) => {
      const bogie = bogies[index].multiplyMatrices(inverseBody, truck.matrix);
      wheels[index * 2].multiplyMatrices(bogie, roll.setPosition(0, trainAxleHeight, -bogieAxleOffset));
      wheels[index * 2 + 1].multiplyMatrices(bogie, roll.setPosition(0, trainAxleHeight, bogieAxleOffset));
    });
  }

  return { sample, body, bogies, wheels };
}
