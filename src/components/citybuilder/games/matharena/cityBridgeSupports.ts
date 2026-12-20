// Coordinates are local to the deck (along X). Corner piers leave room for
// ships to cross in either direction and to turn or dock under a wet span.
export function getBridgeSupportBoxes(underside: number, span: 'ground' | 'overland' | 'water' = 'ground') {
  const foundation = 0.055;
  const bearing = 0.037;
  const pierHeight = underside - foundation - bearing;
  const positions = span === 'water'
    ? [-0.46, 0.46].flatMap(x => [-0.329, 0.329].map(z => ({ x, z })))
    : (span === 'overland' ? [-0.453, 0.453] : [0]).map(x => ({ x, z: 0 }));
  const widths = span === 'water' ? [0.072, 0.052, 0.072] : span === 'overland' ? [0.09, 0.064, 0.09] : [0.28, 0.17, 0.23];
  const depths = span === 'water' ? [0.076, 0.054, 0.075] : [0.49, 0.38, 0.46];
  return positions.flatMap(position => [
    { ...position, y: (foundation - 0.02) / 2, width: widths[0], height: foundation + 0.02, depth: depths[0], color: '#8d8a7f' },
    { ...position, y: foundation + pierHeight / 2, width: widths[1], height: pierHeight, depth: depths[1], color: '#b5afa0' },
    { ...position, y: underside - bearing / 2, width: widths[2], height: bearing, depth: depths[2], color: '#979487' },
  ]);
}
