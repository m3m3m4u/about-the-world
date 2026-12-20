export const CITY_RAIL_TOOLS = ["rail-track", "rail-station", "rail-stop", "rail-bridge", "rail-ramp", "rail-crossing"] as const;
export type RailBuildingType = typeof CITY_RAIL_TOOLS[number];

export function isRailBuilding(type: string | null | undefined): type is RailBuildingType {
  return CITY_RAIL_TOOLS.some(tool => tool === type);
}

export function isRailStop(type: RailBuildingType) {
  return type === "rail-station" || type === "rail-stop";
}

export const RAIL_DESCRIPTIONS: Record<RailBuildingType, string> = {
  "rail-track": "Zweigleisig · Kurven und Weichen entstehen automatisch",
  "rail-station": "Empfangsgebäude neben einem 1×2-Felder-Gleisstreifen · höherer Linienbonus",
  "rail-stop": "Kompakter Halt mit zwei Gleisen",
  "rail-bridge": "Zweigleisiges Brückenteil über Wasser oder einer geraden Straße",
  "rail-ramp": "Zwei Felder lang · verbindet Bodengleis und Eisenbahnbrücke",
  "rail-crossing": "Bahnübergang mit Schranken · Straße und Gleise kreuzen sich auf gleicher Höhe",
};
