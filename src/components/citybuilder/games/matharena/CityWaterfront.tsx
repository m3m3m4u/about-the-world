"use client";

import { useMemo, type ComponentProps } from "react";
import CityWaterSurface, { type WaterGrid } from "./CityWaterSurface";
import CityWaterTraffic from "./CityWaterTraffic";
import type { WaterWakes } from "./cityWaterEffects";

type Props = Omit<ComponentProps<typeof CityWaterTraffic>, "wakes"> & { grid: WaterGrid };

export default function CityWaterfront({ grid, ...traffic }: Props) {
  const wakes = useMemo<WaterWakes>(() => new Map(), []);
  return (
    <>
      <CityWaterSurface grid={grid} size={traffic.gridSize} wakes={wakes} paused={traffic.paused} />
      <CityWaterTraffic {...traffic} wakes={wakes} />
    </>
  );
}
