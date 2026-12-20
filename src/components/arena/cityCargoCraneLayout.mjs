export const cargoCraneSections = {
  trolley: 'CargoCraneTrolley',
  cables: 'CargoCraneCables',
  load: 'CargoCraneLoad',
};

export const cargoCrane = {
  x: 0.54,
  landZ: 0.136,
  quayZ: 0.298,
  deckY: 0.102,
  containerWidth: 0.36,
  containerHeight: 0.105,
  containerDepth: 0.143,
  liftHeight: 0.40,
  cableTopY: 0.804,
  spreaderOffset: 0.078,
  spreaderHeight: 0.022,
};

export const cargoCraneRestY = cargoCrane.deckY + cargoCrane.containerHeight / 2;
export const cargoCraneCableLength = cargoCrane.cableTopY - cargoCraneRestY -
  cargoCrane.spreaderOffset - cargoCrane.spreaderHeight / 2;

const { landZ, quayZ, liftHeight } = cargoCrane;
const cycle = [
  [0, landZ, 0],
  [0.8, landZ, 0],
  [2.4, landZ, liftHeight],
  [4.1, quayZ, liftHeight],
  [5.7, quayZ, 0],
  [6.9, quayZ, 0],
  [8.5, quayZ, liftHeight],
  [10.2, landZ, liftHeight],
  [11.8, landZ, 0],
];

export function cargoCranePose(clock) {
  const time = clock % cycle[cycle.length - 1][0];
  const end = cycle.findIndex(([at]) => time < at);
  const [startTime, startZ, startLift] = cycle[end - 1];
  const [endTime, endZ, endLift] = cycle[end];
  const progress = (time - startTime) / (endTime - startTime);
  const eased = progress * progress * (3 - 2 * progress);
  return {
    travel: startZ + (endZ - startZ) * eased - landZ,
    lift: startLift + (endLift - startLift) * eased,
  };
}
