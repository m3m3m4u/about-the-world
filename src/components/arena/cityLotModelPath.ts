import type { InfrastructureStyle } from "@/components/citybuilder/games/matharena/cityInfrastructureStyles";

const houseSuffixes = ['', '-orchard', '-patio'];
const cargoPortSuffixes = ['', '-brick', '-steel'];
const gardenSuffixes: Partial<Record<string, readonly string[]>> = {
  'tree-large': ['', '-fir'],
  'tree-small': ['', '-blossom'],
  planter: ['', '-lavender'],
};

export function cityGardenModelPaths(path: string, type: string) {
  return gardenSuffixes[type]?.map(suffix => path.replace(/\.glb$/, suffix + '.glb')) ?? [path];
}

export function cargoPortModelPaths(path: string) {
  return cargoPortSuffixes.map(suffix => path.replace(/\.glb$/, suffix + '.glb'));
}

// Derive the look from the lot, not render order. Old saves and placement previews
// therefore agree without storing any additional game data.
export function cityLotModelPath(path: string, type: string, position: readonly number[], infrastructureStyle: InfrastructureStyle = 0) {
  if (type === 'cargo-port') return path.replace(/\.glb$/, cargoPortSuffixes[infrastructureStyle] + '.glb');
  if (type === 'type-a') return path;
  const house = type.startsWith('type-');
  const suffixes = house ? houseSuffixes : gardenSuffixes[type];
  if (!suffixes) return path;
  const x = Math.round(position[0] * 2);
  const z = Math.round(position[2] * 2);
  const seed = house ? type.charCodeAt(5) : type.length;
  let hash = Math.imul(x, 73856093) ^ Math.imul(z, 19349663) ^ seed;
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  const variant = (hash ^ (hash >>> 16)) >>> 0;
  return path.replace(/\.glb$/, suffixes[variant % suffixes.length] + '.glb');
}
