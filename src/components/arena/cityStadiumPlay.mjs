export const stadiumPitch = { surface: 0.069, halfLength: 1.26, halfWidth: 0.77, centerZ: -0.13 };
export const stadiumKitColors = ['#b74636', '#267d9a'];
export const stadiumBallRadius = 0.027;

const positions = [
  [-0.74, 0.31, 0],
  [-0.23, -0.07, 0],
  [-0.70, -0.60, 0],
  [0.18, -0.55, 1],
  [0.86, -0.25, 1],
  [0.42, 0.36, 1],
];
const passDuration = 1.65;
export const stadiumPlayDuration = positions.length * passDuration;
export const stadiumPlayers = positions.map(([x, z, team], index) => {
  const [nextX, nextZ] = positions[(index + 1) % positions.length];
  const yaw = Math.atan2(nextX - x, nextZ - z);
  return { x, z, team, yaw, kickX: x + Math.sin(yaw) * 0.060, kickZ: z + Math.cos(yaw) * 0.060 };
});

export function stadiumBallPose(clock) {
  const time = clock % stadiumPlayDuration;
  const pass = Math.floor(time / passDuration);
  const from = stadiumPlayers[pass];
  const to = stadiumPlayers[(pass + 1) % stadiumPlayers.length];
  const progress = Math.max(0, Math.min(1, (time - pass * passDuration - 0.30) / 0.95));
  const distance = progress * (2 - progress);
  return {
    x: from.kickX + (to.kickX - from.kickX) * distance,
    y: stadiumPitch.surface + stadiumBallRadius + 0.018 * Math.sin(Math.PI * progress),
    z: from.kickZ + (to.kickZ - from.kickZ) * distance,
  };
}

export function stadiumPlayerPose(clock, index) {
  const time = clock % stadiumPlayDuration;
  const player = stadiumPlayers[index];
  const turn = (time - index * passDuration + stadiumPlayDuration * 1.5) % stadiumPlayDuration - stadiumPlayDuration / 2;
  // The receiving player plants their feet before the pass arrives and until it leaves.
  const shift = Math.min(1, Math.max(0, (Math.abs(turn) - 0.48) / 0.60));
  const activity = shift * shift * (3 - 2 * shift);
  const phase = time * 6 * Math.PI / stadiumPlayDuration + index * 1.71;
  return {
    x: player.x + 0.13 * activity * Math.sin(phase),
    z: player.z + 0.064 * activity * Math.cos(phase),
    yaw: player.yaw + 0.35 * activity * Math.sin(phase + 0.50),
    stride: activity * Math.sin(time * 48 * Math.PI / stadiumPlayDuration + index * 1.28),
  };
}
