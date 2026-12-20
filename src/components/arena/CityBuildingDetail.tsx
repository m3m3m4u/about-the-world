"use client";

import { useMemo, type ReactNode } from "react";
import { Box3, Vector3, type Group } from "three";
import { useCityDetail } from "./CityGraphics";
import CityDetailAsset from "./CityDetailAsset";

type Props = {
  scene: Group;
  detailPath: string;
  position: readonly number[];
  scale?: number;
  render: (scene: Group) => ReactNode;
};

const sceneSizes = new WeakMap<Group, Vector3>();

export default function CityBuildingDetail({ scene, detailPath, position, scale = 1, render }: Props) {
  const size = useMemo(() => {
    let bounds = sceneSizes.get(scene);
    if (!bounds) {
      bounds = new Box3().setFromObject(scene).getSize(new Vector3());
      sceneSizes.set(scene, bounds);
    }
    return bounds;
  }, [scene]);
  // Keep the near threshold for homes, but evaluate towers, halls and compact
  // structures by how much screen space their base model actually occupies.
  const home = /\/(?:red-house|type-[b-u])(?:-|\.)/.test(detailPath);
  const extent = home ? 1.5 : Math.min(3, Math.max(0.9, Math.max(size.x, size.y, size.z) * scale));
  const centerY = home ? 0.56 : size.y * scale / 2;
  // Compact historic plots can contain the same geometry as the larger building version.
  const cost = extent >= 2.4 || detailPath.endsWith("-legacy-detail.glb.gz") ? 2 : 1;
  const active = useCityDetail("building", extent, position, { centerY, cost });
  return <CityDetailAsset active={active} scene={scene} detailPath={detailPath} render={render} />;
}
