import { highwayModelPaths } from "./cityHighways";

// Ground roads share an embedded palette and need no media-server requests.
export const cityRoadModelPaths = {
  ...highwayModelPaths,
  "road-straight": "/citybuilder/models/road-straight.glb",
  "road-curve": "/citybuilder/models/road-curve.glb",
  "road-intersection": "/citybuilder/models/road-intersection.glb",
  "road-crossroad": "/citybuilder/models/road-crossroad.glb",
  "road-bend": "/citybuilder/models/road-bend.glb",
  "road-roundabout": "/citybuilder/models/road-roundabout.glb",
  "road-split": "/citybuilder/models/road-split.glb",
  "road-end": "/citybuilder/models/road-end.glb",
  "road-crossing": "/citybuilder/models/road-crossing.glb",
  "road-bridge": "/citybuilder/models/road-bridge.glb",
  "road-slant": "/citybuilder/models/road-slant-high.glb",
} as const;
