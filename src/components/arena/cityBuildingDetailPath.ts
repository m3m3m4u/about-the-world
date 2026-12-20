const standaloneBuildings = new Set(["cargo-port", "ferry-dock", "park-fountain", "park-playground"]);

export function getCityBuildingDetailPath(type: string, modelPath: string) {
  const building = /^(?:type|city|industry|power|prestige)-/.test(type) || standaloneBuildings.has(type);
  if (!building || !modelPath.startsWith("/citybuilder/models/")) return null;
  return modelPath.replace(/\.glb$/, "-detail.glb.gz");
}
