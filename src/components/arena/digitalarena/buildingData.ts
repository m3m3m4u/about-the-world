import civicFootprints from '../civicFootprints.json';
import { getLegacyCivicSize } from '../civicPlots';
import { prestigeBuildings } from '../cityPrestige';
import { powerPlantBuildings, powerPlantTypes } from '../cityPowerPlants';
import { BuildingType } from "./types";
import { highwayBuildings } from "../cityHighways";

export interface BuildingData {
  name: string;
  category: "building" | "road" | "rail" | "port" | "path" | "decoration" | "terrain";
  subcategory?: "residential" | "commercial" | "industrial" | "prestige"; // für Gebäude
  size: { width: number; depth: number }; // in Grid-Feldern
  description?: string;
  price: number; // Münzen
  points: number; // Punkte pro Jahr
  yearlyIncome?: number; // Grundbetrag in Münzen, nicht aus Gebäudepunkten berechnet
  population?: number; // Einwohner (nur für Wohngebäude)
  powerOutput?: number; // Energieeinheiten für das stadtweite Netz
  greenery?: true;
  maxInstances?: number; // Maximale Anzahl (für Freischaltungen)
}

export const buildingData: Record<BuildingType, BuildingData> = {
  ...highwayBuildings,
  ...prestigeBuildings,
  ...powerPlantBuildings,
  // Wohngebäude (Vorstadt) - Einstieg: 200-3000 Münzen
  "type-a": { name: "Rotes Einfamilienhaus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 200, points: 5, population: 4 },
  "type-b": { name: "Modernes Stadthaus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 300, points: 7, population: 5 },
  "type-c": { name: "Gemütliches Cottage", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 250, points: 6, population: 3 },
  "type-d": { name: "Villa mit Garten", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 600, points: 12, population: 6 },
  "type-e": { name: "Weißes Landhaus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 400, points: 8, population: 4 },
  "type-f": { name: "Kleines Reihenhaus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 350, points: 7, population: 5 },
  "type-g": { name: "Blaues Familienhaus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 450, points: 9, population: 5 },
  "type-h": { name: "Rustikaler Bungalow", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 500, points: 10, population: 4 },
  "type-i": { name: "Grünes Vorstadthaus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 350, points: 7, population: 4 },
  "type-j": { name: "Elegantes Stadthaus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 700, points: 14, population: 7 },
  "type-k": { name: "Gelbes Wohnhaus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 375, points: 7, population: 5 },
  "type-l": { name: "Kompaktes Apartment", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 550, points: 11, population: 8 },
  "type-m": { name: "Traditionelles Haus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 425, points: 8, population: 4 },
  "type-n": { name: "Moderne Villa", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 1200, points: 24, population: 10 },
  "type-o": { name: "Kleines Holzhaus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 280, points: 6, population: 3 },
  "type-p": { name: "Graues Wohnhaus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 475, points: 9, population: 5 },
  "type-q": { name: "Dreistöckiges Haus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 900, points: 18, population: 12 },
  "type-r": { name: "Eckhaus mit Balkon", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 750, points: 15, population: 8 },
  "type-s": { name: "Buntes Stadthaus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 650, points: 13, population: 7 },
  "type-t": { name: "Großes Familienhaus", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 1500, points: 30, population: 15 },
  "type-u": { name: "Luxuriöse Villa", category: "building", subcategory: "residential", size: { width: 2, depth: 2 }, price: 3000, points: 60, population: 20 },
  
  // City Gebäude - mittlere Preise: 2000-25000 Münzen
  "city-a": { name: "Bürogebäude City-Center", category: "building", subcategory: "commercial", size: { width: 2, depth: 2 }, price: 2000, points: 40 },
  "city-b": { name: "Bank & Finanzhaus", category: "building", subcategory: "commercial", size: { width: 2, depth: 2 }, price: 4000, points: 80 },
  "city-c": { name: "Shopping Center", category: "building", subcategory: "commercial", size: civicFootprints['city-c'], price: 3500, points: 70 },
  "city-library": { name: "Stadtbibliothek", category: "building", subcategory: "commercial", size: { width: 2, depth: 2 }, price: 650, points: 18 },
  "city-school": { name: "Schule", category: "building", subcategory: "commercial", size: { width: 2, depth: 2 }, price: 350, points: 12 },
  "city-market": { name: "Wochenmarkt", category: "building", subcategory: "commercial", size: { width: 2, depth: 2 }, price: 450, points: 14 },
  "city-e": { name: "Hotel Stadtblick", category: "building", subcategory: "commercial", size: civicFootprints['city-e'], price: 5000, points: 100 },
  "city-f": { name: "Polizeistation", category: "building", subcategory: "commercial", size: { width: 2, depth: 2 }, price: 3000, points: 60 },
  "city-g": { name: "Feuerwache", category: "building", subcategory: "commercial", size: civicFootprints['city-g'], price: 4500, points: 90 },
  "city-h": { name: "Krankenhaus", category: "building", subcategory: "commercial", size: civicFootprints['city-h'], price: 7000, points: 140 },
  "city-i": { name: "Bibliothek", category: "building", subcategory: "commercial", size: civicFootprints['city-i'], price: 2500, points: 50 },
  "city-j": { name: "Post & Paketdienst", category: "building", subcategory: "commercial", size: { width: 2, depth: 2 }, price: 2200, points: 44 },
  "city-k": { name: "Restaurant Stadtkrone", category: "building", subcategory: "commercial", size: { width: 2, depth: 2 }, price: 2800, points: 56 },
  "city-l": { name: "Apotheke am Markt", category: "building", subcategory: "commercial", size: { width: 2, depth: 2 }, price: 1800, points: 36 },
  "city-m": { name: "Autohaus Stadtmitte", category: "building", subcategory: "commercial", size: civicFootprints['city-m'], price: 3800, points: 76 },
  "city-n": { name: "Große Markthalle", category: "building", subcategory: "commercial", size: civicFootprints['city-n'], price: 6000, points: 120 },
  "city-skyscraper-a": { name: "Business Tower Alpha", category: "building", subcategory: "commercial", size: civicFootprints['city-skyscraper-a'], price: 15000, points: 300 },
  "city-skyscraper-b": { name: "City Plaza Hochhaus", category: "building", subcategory: "commercial", size: civicFootprints['city-skyscraper-b'], price: 12000, points: 240 },
  "city-skyscraper-c": { name: "Wolkenkratzer Prime", category: "building", subcategory: "commercial", size: civicFootprints['city-skyscraper-c'], price: 20000, points: 400 },
  "city-skyscraper-d": { name: "Luxus-Apartmentturm", category: "building", subcategory: "commercial", size: civicFootprints['city-skyscraper-d'], price: 10000, points: 200 },
  "city-skyscraper-e": { name: "Konzernzentrale", category: "building", subcategory: "commercial", size: civicFootprints['city-skyscraper-e'], price: 25000, points: 500 },
  
  // Industrie Gebäude - höhere Preise: 1500-100000 Münzen (teuerste Kategorie)
  "industry-a": { name: "Autowerkstatt", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 1500, points: 30 },
  "industry-b": { name: "Chemische Fabrik", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 12000, points: 240 },
  "industry-c": { name: "Maschinenbau GmbH", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 8000, points: 160 },
  "industry-solar-workshop": { name: "Solarwerkstatt", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 950, points: 26 },
  "industry-d": { name: "Textilfabrik", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 5000, points: 100 },
  "industry-e": { name: "Elektrowerk", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 9000, points: 180 },
  "industry-f": { name: "Möbelfabrik", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 3500, points: 70 },
  "industry-g": { name: "Bäckerei Großbetrieb", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 2500, points: 50 },
  "industry-h": { name: "Getränkefabrik", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 6500, points: 130 },
  "industry-i": { name: "Papierfabrik", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 4500, points: 90 },
  "industry-j": { name: "Metallverarbeitung", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 15000, points: 300 },
  "industry-k": { name: "Pharmazeutik AG", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 35000, points: 700 },
  "industry-l": { name: "Logistikzentrum", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 7000, points: 140 },
  "industry-m": { name: "Recyclinghof", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 3000, points: 60 },
  "industry-n": { name: "Kraftwerk", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 50000, points: 1000, powerOutput: 80 },
  "industry-o": { name: "Zementwerk", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 18000, points: 360 },
  "industry-p": { name: "Druckerei", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 4000, points: 80 },
  "industry-q": { name: "Große Schmiede", category: "building", subcategory: "industrial", size: { width: 3, depth: 2 }, price: 10000, points: 200 },
  "industry-r": { name: "Chemiefabrik XXL", category: "building", subcategory: "industrial", size: { width: 3, depth: 2 }, price: 75000, points: 1500 },
  "industry-s": { name: "Montage-Halle", category: "building", subcategory: "industrial", size: { width: 3, depth: 2 }, price: 25000, points: 500 },
  "industry-t": { name: "Spedition & Transport", category: "building", subcategory: "industrial", size: { width: 2, depth: 2 }, price: 5500, points: 110 },
  
  // ULTIMATIVES GEBÄUDE - das teuerste mit 100.000 Münzen
  "industry-mega": { name: "Mega-Technologiezentrum", category: "building", subcategory: "industrial", size: { width: 3, depth: 3 }, price: 100000, points: 2000 },
  
  // Straßen und Infrastruktur - beschreibende Namen
  "road-straight": { name: "Straße", category: "road", size: { width: 1, depth: 1 }, price: 200, points: 0 },
  "road-curve": { name: "Große Kurve", category: "road", size: { width: 2, depth: 2 }, price: 400, points: 0 },
  "road-intersection": { name: "Kreuzung", category: "road", size: { width: 1, depth: 1 }, price: 300, points: 0 },
  "road-crossroad": { name: "Große Kreuzung", category: "road", size: { width: 1, depth: 1 }, price: 250, points: 0 },
  "road-bend": { name: "Straßenbiegung", category: "road", size: { width: 1, depth: 1 }, price: 200, points: 0 },
  "road-roundabout": { name: "Kreisverkehr", category: "road", size: { width: 3, depth: 3 }, price: 1000, points: 0 },
  "road-split": { name: "Straßengabelung", category: "road", size: { width: 1, depth: 2 }, price: 400, points: 0 },
  "road-end": { name: "Sackgasse", category: "road", size: { width: 1, depth: 1 }, price: 160, points: 0 },
  "road-crossing": { name: "Zebrastreifen", category: "road", size: { width: 1, depth: 1 }, price: 240, points: 0 },
  "road-slant": { name: "Brückenauffahrt", category: "road", size: { width: 1, depth: 1 }, price: 300, points: 0 },
  "road-bridge": { name: "Brückenteil", category: "road", size: { width: 1, depth: 1 }, price: 600, points: 0 },
  "road-slant-down": { name: "Brückenabfahrt", category: "road", size: { width: 1, depth: 1 }, price: 300, points: 0 },
  "rail-track": { name: "Schienen", category: "rail", size: { width: 1, depth: 1 }, price: 30, points: 0 },
  "rail-station": { name: "Bahnhof", category: "rail", size: { width: 2, depth: 2 }, price: 260, points: 0 },
  "rail-stop": { name: "Haltestelle", category: "rail", size: { width: 1, depth: 1 }, price: 130, points: 0 },
  "rail-bridge": { name: "Eisenbahnbrücke", category: "rail", size: { width: 1, depth: 1 }, price: 140, points: 0 },
  "rail-ramp": { name: "Eisenbahnrampe", category: "rail", size: { width: 2, depth: 1 }, price: 80, points: 0 },
  "rail-crossing": { name: "Bahnübergang mit Schranken", category: "rail", size: { width: 1, depth: 1 }, price: 180, points: 0 },
  "light-square": { name: "Straßenlaterne", category: "decoration", size: { width: 1, depth: 1 }, price: 100, points: 0 },

  "water": { name: "Wasserfläche", category: "terrain", size: { width: 1, depth: 1 }, price: 25, points: 0 },
  "cargo-port": { name: "Frachthafen", category: "port", size: { width: 2, depth: 1 }, price: 280, points: 0 },
  "ferry-dock": { name: "Fähranleger", category: "port", size: { width: 1, depth: 1 }, price: 160, points: 0 },
  
  // Dekoration - natürliche Elemente und Stadtmöbel
  "tree-large": { name: "Großer Baum", category: "decoration", size: { width: 1, depth: 1 }, price: 40, points: 0, greenery: true },
  "tree-small": { name: "Kleiner Baum", category: "decoration", size: { width: 1, depth: 1 }, price: 25, points: 0, greenery: true },
  "planter": { name: "Blumenkübel", category: "decoration", size: { width: 1, depth: 1 }, price: 15, points: 0, greenery: true },
  "park-fountain": { name: "Brunnengarten", category: "decoration", size: { width: 2, depth: 2 }, price: 130, points: 0, greenery: true },
  "park-playground": { name: "Spielplatz", category: "decoration", size: { width: 2, depth: 2 }, price: 150, points: 0, greenery: true },
};

export const getBuildingsBySize = (width: number, depth: number): BuildingType[] => {
  return Object.entries(buildingData)
    .filter(([, data]) => data.size.width === width && data.size.depth === depth)
    .map(([type]) => type as BuildingType);
};

export const getBuildingSize = (type: BuildingType, rotation = 0, legacyCivic = false): { width: number; depth: number } => {
  const legacy = legacyCivic ? getLegacyCivicSize(type, rotation) : undefined;
  if (legacy) return legacy;
  const size = buildingData[type]?.size || { width: 1, depth: 1 };
  return rotation % 180 === 0 ? size : { width: size.depth, depth: size.width };
};

// Wirtschaftssystem Funktionen
export const getBuildingPrice = (type: BuildingType, buildCount: number = 0): number => {
  const base = buildingData[type]?.price || 100;
  const data = buildingData[type];
  
  // Straßen werden nicht teurer bei Wiederholung
  if (data?.category === "road" || data?.category === "rail" || data?.category === "port" || data?.category === "decoration" || data?.category === "terrain") {
    return base;
  }
  
  // Gebäude werden bei jedem Bau teurer (8% Aufschlag pro bereits gebautes Gebäude)
  return Math.round(base * Math.pow(1.08, buildCount));
};

export const getBuildingPoints = (type: BuildingType): number => {
  return buildingData[type]?.points || 0;
};

export const getBuildingCategory = (type: BuildingType): NonNullable<BuildingData["subcategory"]> | "other" => {
  const subcategory = buildingData[type]?.subcategory;
  return subcategory || "other";
};

export const getBuildingPopulation = (type: string): number => {
  return Object.hasOwn(buildingData, type) ? buildingData[type as BuildingType].population ?? 0 : 0;
};

export const getBuildingPower = (type: string): number => {
  return Object.hasOwn(buildingData, type) ? buildingData[type as BuildingType].powerOutput ?? 0 : 0;
};

export const getAvailableBuildings = (unlockedBuildings: string[]): BuildingType[] => {
  return Object.keys(buildingData)
    .filter(type => unlockedBuildings.includes(type))
    .map(type => type as BuildingType);
};

// Standard-Freischaltungen beim Start (3 pro Kategorie)
export function getCityInfrastructure(): BuildingType[] {
  return (Object.keys(buildingData) as BuildingType[]).filter(type => {
    const category = buildingData[type].category;
    return type !== "park-playground" && (category === "road" || category === "rail" || category === "port" || category === "decoration" || category === "terrain");
  });
}

export const getStarterBuildings = (): string[] => {
  const residential = Object.entries(buildingData)
    .filter(([, data]) => data.subcategory === "residential")
    .slice(0, 3)
    .map(([type]) => type);
    
  const commercial = Object.entries(buildingData)
    .filter(([, data]) => data.subcategory === "commercial")
    .slice(0, 3)
    .map(([type]) => type);
    
  const industrial = Object.entries(buildingData)
    .filter(([, data]) => data.subcategory === "industrial")
    .slice(0, 3)
    .map(([type]) => type);
    
  return [...residential, ...commercial, ...industrial, "city-school", ...getCityInfrastructure(), ...powerPlantTypes];
};
