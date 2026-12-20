import type { RailBuildingType } from "../cityRailTypes";
import type { HighwayType } from "../cityHighways";
import type { UnderpassTile } from "../cityCrossings";
import type { PrestigeBuildingType } from "../cityPrestige";
import type { PowerPlantType } from "../cityPowerPlants";

export type BuildingType =
  | HighwayType
  | RailBuildingType
  | PrestigeBuildingType
  | PowerPlantType
  | "cargo-port"
  | "ferry-dock"
  | "type-a"
  | "type-b"
  | "type-c"
  | "type-d"
  | "type-e"
  | "type-f"
  | "type-g"
  | "type-h"
  | "type-i"
  | "type-j"
  | "type-k"
  | "type-l"
  | "type-m"
  | "type-n"
  | "type-o"
  | "type-p"
  | "type-q"
  | "type-r"
  | "type-s"
  | "type-t"
  | "type-u"
  | "city-a"
  | "city-b"
  | "city-c"
  | "city-e"
  | "city-f"
  | "city-g"
  | "city-h"
  | "city-i"
  | "city-j"
  | "city-k"
  | "city-l"
  | "city-m"
  | "city-n"
  | "city-library"
  | "city-school"
  | "city-market"
  | "city-skyscraper-a"
  | "city-skyscraper-b"
  | "city-skyscraper-c"
  | "city-skyscraper-d"
  | "city-skyscraper-e"
  | "industry-a"
  | "industry-b"
  | "industry-c"
  | "industry-d"
  | "industry-e"
  | "industry-f"
  | "industry-g"
  | "industry-h"
  | "industry-i"
  | "industry-j"
  | "industry-k"
  | "industry-l"
  | "industry-m"
  | "industry-n"
  | "industry-o"
  | "industry-p"
  | "industry-q"
  | "industry-r"
  | "industry-s"
  | "industry-t"
  | "industry-mega"
  | "industry-solar-workshop"
  | "road-straight"
  | "road-curve"
  | "road-intersection"
  | "road-crossroad"
  | "road-bend"
  | "road-roundabout"
  | "road-split"
  | "road-end"
  | "road-crossing"
  | "road-bridge"
  | "road-slant"
  | "road-slant-down"
  | "water"
  | "light-square"
  | "tree-large"
  | "tree-small"
  | "planter"
  | "park-fountain"
  | "park-playground";

export interface GridCell {
  type: BuildingType | null;
  rotation: number; // 0, 90, 180, 270
  buildingId?: string; // Eindeutige ID für Multi-Tile-Gebäude
  isMainTile?: boolean; // true nur für das Haupt-Tile (erste Zelle)
  occupiedBy?: { x: number; z: number }; // Verweis auf Haupt-Tile Position
  footprintRotated?: true; // Older saves rotate the model but retain the original footprint.
  waterUnderBridge?: true;
  transportUnder?: UnderpassTile;
  naturalWater?: true;
}
