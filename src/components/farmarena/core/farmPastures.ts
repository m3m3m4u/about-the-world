import { FarmGridCell, FarmItemType } from './types';
import { getFarmItemSize } from './farmCatalog';
import { PerimeterFenceSegment, PerimeterPost } from './farmTerritory';

export type AnimalPastureType = 'cow' | 'sheep' | 'chicken';

/** The chicken coop's entrance and ramp face local +Z; positive Y rotation turns it east. */
export function getChickenStallRotation(grid: FarmGridCell[][], x: number, z: number, fallback = 0): number {
  const preferred = ((Math.round(fallback / 90) * 90) % 360 + 360) % 360;
  const sides = [
    { dx: 0, dz: 1, rotation: 0 },
    { dx: 1, dz: 0, rotation: 90 },
    { dx: 0, dz: -1, rotation: 180 },
    { dx: -1, dz: 0, rotation: 270 },
  ].filter(side => grid[z + side.dz]?.[x + side.dx]?.type === 'animal-chicken');
  // Keep a valid existing facing when pasture touches several sides, so it doesn't jitter.
  return sides.find(side => side.rotation === preferred)?.rotation ?? sides[0]?.rotation ?? preferred;
}

export interface PastureAnimalPlacement {
  id: string;
  gridX: number;
  gridZ: number;
  posX: number;
  posZ: number;
  rotationY: number;
  phase: number;
  coatVariant: number;
}

export interface PastureCluster {
  id: string;
  animalType: AnimalPastureType;
  pastureCells: Array<{ x: number; z: number }>;
  stallCells: Array<{ x: number; z: number; isMainTile?: boolean }>;
  totalTiles: number;
  animalCount: number;
  hasStall: boolean;
  stallBonus: number; // z.B. 0.40 für +40 % Erlös
  fenceSegments: PerimeterFenceSegment[];
  fencePosts: PerimeterPost[];
  animals: PastureAnimalPlacement[];
}

/** Ermittelt, ob ein Item-Typ eine Weidefläche ist */
export function isPastureTile(type: FarmItemType | null | undefined): boolean {
  return type === 'animal-cow' || type === 'animal-sheep' || type === 'animal-chicken';
}

/** Ermittelt, ob ein Item-Typ ein Stallgebäude ist */
export function isStallTile(type: FarmItemType | null | undefined): boolean {
  return type === 'stall-cow' || type === 'stall-sheep' || type === 'stall-chicken';
}

/** Gibt die zugehörige Tierart für eine Weide oder einen Stall zurück */
export function getPastureAnimalType(type: FarmItemType | null | undefined): AnimalPastureType | null {
  if (type === 'animal-cow' || type === 'stall-cow') return 'cow';
  if (type === 'animal-sheep' || type === 'stall-sheep') return 'sheep';
  if (type === 'animal-chicken' || type === 'stall-chicken') return 'chicken';
  return null;
}

/** Berechnet die maximal erlaubten Tiere für eine Weidegröße */
export function computePastureAnimalCount(animalType: AnimalPastureType, pastureTileCount: number): number {
  if (pastureTileCount <= 0) return 0;
  if (animalType === 'cow') {
    // 1 Kuh pro 2 Weidekacheln (mind. 1 Kuh schon ab 1 Kachel)
    return Math.max(1, Math.floor((pastureTileCount + 1) / 2));
  }
  if (animalType === 'sheep') {
    // 1 Schaf pro 2 Weidekacheln
    return Math.max(1, Math.floor((pastureTileCount + 1) / 2));
  }
  // Hühner: 2 Hühner pro Auslaufkachel
  return Math.max(2, pastureTileCount * 2);
}

/** Stall-Bonusprozente */
export function getStallBonusPercentage(animalType: AnimalPastureType): number {
  if (animalType === 'cow') return 0.4; // +40 % Milch-Erlös
  if (animalType === 'sheep') return 0.35; // +35 % Woll-Erlös
  return 0.3; // +30 % Eier-Erlös
}

/**
 * Durchsucht das gesamte Spielfeld nach zusammenhängenden Weideflächen und Ställen.
 * Fasst verbundene Kacheln zu Clustern zusammen und berechnet deren individuellen Zaun sowie Tier-Population.
 */
export function computePastureClusters(
  grid: FarmGridCell[][],
  gridSize: number
): PastureCluster[] {
  const clusters: PastureCluster[] = [];
  const visited = new Set<string>();

  for (let z = 0; z < gridSize; z++) {
    const row = grid[z];
    if (!row) continue;
    for (let x = 0; x < row.length; x++) {
      const cell = row[x];
      if (!cell?.type || visited.has(`${x}_${z}`)) continue;

      const animalType = getPastureAnimalType(cell.type);
      if (!animalType) continue;

      // Neues Cluster per Breitensuche (BFS) erfassen
      const clusterPastureCells: Array<{ x: number; z: number }> = [];
      const clusterStallCells: Array<{ x: number; z: number; isMainTile?: boolean }> = [];
      const clusterCellSet = new Set<string>();

      const queue: Array<{ x: number; z: number }> = [{ x, z }];
      visited.add(`${x}_${z}`);
      clusterCellSet.add(`${x}_${z}`);

      while (queue.length > 0) {
        const curr = queue.shift()!;
        const cCell = grid[curr.z]?.[curr.x];
        if (!cCell?.type) continue;

        if (isPastureTile(cCell.type)) {
          clusterPastureCells.push({ x: curr.x, z: curr.z });
        } else if (isStallTile(cCell.type)) {
          clusterStallCells.push({ x: curr.x, z: curr.z, isMainTile: cCell.isMainTile });
        }

        // 4 Nachbarn prüfen
        const neighbors = [
          { x: curr.x, z: curr.z - 1 },
          { x: curr.x, z: curr.z + 1 },
          { x: curr.x - 1, z: curr.z },
          { x: curr.x + 1, z: curr.z },
        ];

        for (const n of neighbors) {
          if (n.x < 0 || n.x >= gridSize || n.z < 0 || n.z >= gridSize) continue;
          const key = `${n.x}_${n.z}`;
          if (visited.has(key)) continue;

          const nCell = grid[n.z]?.[n.x];
          if (!nCell?.type) continue;

          const nType = getPastureAnimalType(nCell.type);
          if (nType === animalType) {
            visited.add(key);
            clusterCellSet.add(key);
            queue.push(n);
          }
        }
      }

      // Weidefläche und Stallstatus ermitteln
      const pastureCount = clusterPastureCells.length;
      const stallMainCount = clusterStallCells.filter((c) => c.isMainTile).length;
      const hasStall = stallMainCount > 0;
      const stallBonus = hasStall ? getStallBonusPercentage(animalType) : 0;
      const animalCount = computePastureAnimalCount(animalType, pastureCount);

      // Berechne individuellen Weidezaun um alle Kacheln dieses Clusters
      const fenceSegments: PerimeterFenceSegment[] = [];
      const postKeys = new Set<string>();
      const fencePosts: PerimeterPost[] = [];

      const addPost = (px: number, pz: number) => {
        const pKey = `${px}_${pz}`;
        if (!postKeys.has(pKey)) {
          postKeys.add(pKey);
          fencePosts.push({
            key: `p-post-${pKey}`,
            posX: px - gridSize / 2,
            posZ: pz - gridSize / 2,
          });
        }
      };

      for (const pCell of [...clusterPastureCells, ...clusterStallCells]) {
        const cx = pCell.x;
        const cz = pCell.z;

        // Wenn diese Kachel ein Stall ist, keine Zäune an Außenkanten errichten, wenn der Stall selbst eine Wand hat
        const cCell = grid[cz]?.[cx];
        const isStall = isStallTile(cCell?.type);

        // Nord-Kante (z - 1)
        if (!clusterCellSet.has(`${cx}_${cz - 1}`)) {
          if (!isStall) {
            fenceSegments.push({
              key: `pfence-n-${cx}-${cz}`,
              edge: 'north',
              x: cx,
              z: cz,
              posX: cx - gridSize / 2 + 0.5,
              posZ: cz - gridSize / 2,
              rotation: 0,
              isRoadOpening: false,
            });
            addPost(cx, cz);
            addPost(cx + 1, cz);
          }
        }

        // Süd-Kante (z + 1)
        if (!clusterCellSet.has(`${cx}_${cz + 1}`)) {
          if (!isStall) {
            fenceSegments.push({
              key: `pfence-s-${cx}-${cz}`,
              edge: 'south',
              x: cx,
              z: cz,
              posX: cx - gridSize / 2 + 0.5,
              posZ: cz - gridSize / 2 + 1,
              rotation: 0,
              isRoadOpening: false,
            });
            addPost(cx, cz + 1);
            addPost(cx + 1, cz + 1);
          }
        }

        // West-Kante (x - 1)
        if (!clusterCellSet.has(`${cx - 1}_${cz}`)) {
          if (!isStall) {
            fenceSegments.push({
              key: `pfence-w-${cx}-${cz}`,
              edge: 'west',
              x: cx,
              z: cz,
              posX: cx - gridSize / 2,
              posZ: cz - gridSize / 2 + 0.5,
              rotation: Math.PI / 2,
              isRoadOpening: false,
            });
            addPost(cx, cz);
            addPost(cx, cz + 1);
          }
        }

        // Ost-Kante (x + 1)
        if (!clusterCellSet.has(`${cx + 1}_${cz}`)) {
          if (!isStall) {
            fenceSegments.push({
              key: `pfence-e-${cx}-${cz}`,
              edge: 'east',
              x: cx,
              z: cz,
              posX: cx - gridSize / 2 + 1,
              posZ: cz - gridSize / 2 + 0.5,
              rotation: Math.PI / 2,
              isRoadOpening: false,
            });
            addPost(cx + 1, cz);
            addPost(cx + 1, cz + 1);
          }
        }
      }

      // Tiere deterministisch und organisch auf den Weidekacheln verteilen
      const animals: PastureAnimalPlacement[] = [];
      if (clusterPastureCells.length > 0) {
        for (let i = 0; i < animalCount; i++) {
          const tile = clusterPastureCells[i % clusterPastureCells.length];
          // Pseudo-Zufalls-Verschiebung innerhalb der Kachel (bleibt stabil)
          const seed = (tile.x * 37 + tile.z * 17 + i * 29) % 100;
          const jitterX = ((seed % 10) - 4.5) * 0.055;
          const jitterZ = (((seed * 7) % 10) - 4.5) * 0.055;
          const rotY = ((seed * 13) % 628) / 100;

          animals.push({
            id: `animal-${animalType}-${tile.x}-${tile.z}-${i}`,
            gridX: tile.x,
            gridZ: tile.z,
            posX: tile.x - gridSize / 2 + 0.5 + jitterX,
            posZ: tile.z - gridSize / 2 + 0.5 + jitterZ,
            rotationY: rotY,
            phase: (seed % 60) / 10,
            coatVariant: seed % 3,
          });
        }
      }

      clusters.push({
        id: `pasture-${animalType}-${x}-${z}`,
        animalType,
        pastureCells: clusterPastureCells,
        stallCells: clusterStallCells,
        totalTiles: pastureCount + clusterStallCells.length,
        animalCount,
        hasStall,
        stallBonus,
        fenceSegments,
        fencePosts,
        animals,
      });
    }
  }

  return clusters;
}

/**
 * Validiert die Platzierung eines neuen Stallgebäudes:
 * - Stall muss direkt an eine passende Weidefläche grenzen.
 * - Mindestens 2 Weidekacheln pro Stall erforderlich.
 * - Pro verbundener Weidefläche ist nur 1 Stall (bzw. max. 1 Stall je 6 Weidekacheln) erlaubt.
 */
export function validateStallPlacement(
  grid: FarmGridCell[][],
  x: number,
  z: number,
  stallType: FarmItemType,
  gridSize: number,
  rotation = 0
): { valid: boolean; reason?: string } {
  const animalType = getPastureAnimalType(stallType);
  if (!animalType) return { valid: true };

  // Finde alle Weidekacheln der gleichen Tierart, die an die Baufläche grenzen
  const matchingPastureType: FarmItemType =
    animalType === 'cow' ? 'animal-cow' : animalType === 'sheep' ? 'animal-sheep' : 'animal-chicken';

  const stallName = animalType === 'cow' ? 'Kuhstall' : animalType === 'sheep' ? 'Schafunterstand' : 'Hühnerstall';
  const pastureName = animalType === 'cow' ? 'Kuhweide' : animalType === 'sheep' ? 'Schafweide' : 'Hühnerauslauf';

  // 1x1 oder 2x1 Stall-Dimensionen
  const { width, depth } = getFarmItemSize(stallType, rotation);

  const adjacentPastureCells = new Set<string>();

  for (let dz = 0; dz < depth; dz++) {
    for (let dx = 0; dx < width; dx++) {
      const cx = x + dx;
      const cz = z + dz;

      const neighbors = [
        { x: cx, z: cz - 1 },
        { x: cx, z: cz + 1 },
        { x: cx - 1, z: cz },
        { x: cx + 1, z: cz },
      ];

      for (const n of neighbors) {
        if (n.x < 0 || n.x >= gridSize || n.z < 0 || n.z >= gridSize) continue;
        const nCell = grid[n.z]?.[n.x];
        if (nCell?.type === matchingPastureType) {
          adjacentPastureCells.add(`${n.x},${n.z}`);
        }
      }
    }
  }

  if (adjacentPastureCells.size === 0) {
    return {
      valid: false,
      reason: `Ein ${stallName} muss direkt an eine ${pastureName} grenzen. Baue zuerst eine Weidefläche!`,
    };
  }

  // Ermittle die Größe und vorhandene Ställe der angrenzenden Weide
  const clusters = computePastureClusters(grid, gridSize);
  const targetClusters = clusters.filter(cluster =>
    cluster.pastureCells.some(cell => adjacentPastureCells.has(`${cell.x},${cell.z}`)));

  if (targetClusters.length) {
    const existingStalls = targetClusters.reduce((sum, cluster) => sum + cluster.stallCells.filter(cell => cell.isMainTile).length, 0);
    const pastureCount = targetClusters.reduce((sum, cluster) => sum + cluster.pastureCells.length, 0);

    if (pastureCount < 2) {
      return {
        valid: false,
        reason: `Für einen ${stallName} werden mindestens 2 zusammenhängende Weidekacheln benötigt (aktuell: ${pastureCount}).`,
      };
    }

    // Maximal 1 Stall pro 6 Weidekacheln
    const maxAllowedStalls = Math.max(1, Math.floor(pastureCount / 6));
    if (existingStalls >= maxAllowedStalls) {
      return {
        valid: false,
        reason: `Diese Weide hat bereits einen Stall (${existingStalls}/${maxAllowedStalls}). Vergrößere die Weidefläche für einen weiteren Stall!`,
      };
    }
  }

  return { valid: true };
}
