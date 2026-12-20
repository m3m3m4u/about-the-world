import modelScale from './cityModelScale.json' with { type: 'json' };

export const fountainStillWaterName = 'FountainStillWater';
export const fountainGround = 0.09;
export const fountainBasinScale = 0.73;
export const fountainModelScale = fountainBasinScale * modelScale.neighbourhood;

export const fountainJet = {
  start: [0.13, 0.50],
  arc: [0.31, 0.65],
  splash: [0.40, 0.258],
};

/** @returns {[number, number, number]} */
export function fountainLocalPoint(radius, height, angle) {
  return [Math.sin(angle) * radius * fountainModelScale,
    (height - fountainGround) * fountainModelScale, Math.cos(angle) * radius * fountainModelScale];
}
