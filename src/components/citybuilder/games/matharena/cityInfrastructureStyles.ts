import { isCityBuildingAnchor, type CityPopulationCell } from "./cityPopulation";

export const infrastructureStyles = [0, 1, 2] as const;
export type InfrastructureStyle = typeof infrastructureStyles[number];

type Cell = { x: number; z: number };
type StyledTile = NonNullable<CityPopulationCell> & { rotation: number };
type InfrastructureGrid = readonly (readonly (StyledTile | null | undefined)[])[];
type Preview = Cell & { type: string; rotation: number };

const styledTypes = new Set(["rail-station", "rail-stop", "cargo-port", "road-bridge", "rail-bridge"]);
const axis = (rotation: number) => ((rotation % 180) + 180) % 180;
const key = (x: number, z: number) => `${x}:${z}`;

export function getCityInfrastructureStyles(grid: InfrastructureGrid, preview?: Preview) {
  const styles = new Map<string, InfrastructureStyle>();
  const counts = new Map<string, number>();
  const at = (x: number, z: number): StyledTile | null | undefined =>
    preview?.x === x && preview.z === z ? preview : grid[z]?.[x];

  // Map order rotates the designs predictably even in saves with no building IDs.
  grid.forEach((row, z) => row.forEach((_, x) => {
    const tile = at(x, z);
    if (!isCityBuildingAnchor(tile) || !styledTypes.has(tile.type) || styles.has(key(x, z))) return;
    const count = counts.get(tile.type) ?? 0;
    const style = infrastructureStyles[count % infrastructureStyles.length];
    counts.set(tile.type, count + 1);
    styles.set(key(x, z), style);

    // Consecutive pieces along the travel axis form one bridge, not separate designs.
    const road = tile.type === "road-bridge";
    if (!road && tile.type !== "rail-bridge") return;
    const alongX = axis(tile.rotation) === (road ? 90 : 0);
    const stepX = alongX ? 1 : 0;
    const stepZ = alongX ? 0 : 1;
    for (let nextX = x + stepX, nextZ = z + stepZ; ; nextX += stepX, nextZ += stepZ) {
      const next = at(nextX, nextZ);
      if (next?.type !== tile.type || (next.rotation - tile.rotation) % 180 !== 0) break;
      styles.set(key(nextX, nextZ), style);
    }
  }));
  return styles;
}

export function getCityInfrastructurePreviewStyle(grid: InfrastructureGrid, cell: Cell | null, type: string | null, rotation: number) {
  if (!cell || !type || !styledTypes.has(type)) return undefined;
  return getCityInfrastructureStyles(grid, { ...cell, type, rotation }).get(key(cell.x, cell.z));
}
