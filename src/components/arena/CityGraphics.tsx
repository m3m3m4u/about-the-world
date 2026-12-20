"use client";

import { createContext, Suspense, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3, type Object3D } from "three";

type GraphicsMode = "auto" | "detail" | "smooth";
type DetailKind = "building" | "vehicle";
type DetailTarget = {
  kind: DetailKind;
  size: number;
  cost: number;
  locate: (point: Vector3) => boolean;
  update: (detail: boolean) => void;
  active: boolean | null;
};

type DetailRegistry = { targets: Set<DetailTarget>; dirty: boolean };
const DetailTargets = createContext<DetailRegistry | null>(null);

export function useCityDetail(kind: DetailKind, size: number, anchor: RefObject<Object3D | null> | readonly number[] | null,
  { centerY = 0.13, cost = 1 }: { centerY?: number; cost?: number } = {}) {
  const registry = useContext(DetailTargets);
  const invalidate = useThree(state => state.invalidate);
  const [active, setActive] = useState(false);
  const object = anchor && "current" in anchor ? anchor : null;
  const x = anchor && !("current" in anchor) ? anchor[0] : undefined;
  const y = anchor && !("current" in anchor) ? anchor[1] : undefined;
  const z = anchor && !("current" in anchor) ? anchor[2] : undefined;
  useEffect(() => {
    if (!registry) return;
    const position = x === undefined || y === undefined || z === undefined ? null : new Vector3(x, y, z);
    if (!object && !position) return;
    const target: DetailTarget = {
      kind, size, cost, active: null, update: setActive,
      locate(point) {
        if (object) {
          if (!object.current) return false;
          object.current.getWorldPosition(point);
        } else if (position) point.copy(position);
        point.y += centerY;
        return true;
      },
    };
    registry.targets.add(target);
    Object.assign(registry, { dirty: true });
    invalidate();
    return () => {
      registry.targets.delete(target);
      Object.assign(registry, { dirty: true });
      invalidate();
    };
  }, [kind, size, registry, invalidate, object, x, y, z, centerY, cost]);
  return active && registry !== null && anchor !== null;
}

const budgets = [
  { building: 0, vehicle: 0 },
  { building: 5, vehicle: 4 },
  { building: 14, vehicle: 8 },
  { building: 24, vehicle: 14 },
];

export function CityGraphicsScene({ mode, level, onAutoLevelChange, children }: {
  mode: GraphicsMode;
  level: number;
  onAutoLevelChange: (level: number) => void;
  children: ReactNode;
}) {
  const [registry] = useState<DetailRegistry>(() => ({ targets: new Set(), dirty: true }));
  const { targets } = registry;
  const invalidate = useThree(state => state.invalidate);
  const clock = useRef({ lastScan: -Infinity, average: 1 / 24, slow: 0, fast: 0 });
  const [point] = useState(() => new Vector3());
  const [projected] = useState(() => new Vector3());

  useEffect(() => {
    clock.current = { lastScan: -Infinity, average: 1 / 24, slow: 0, fast: 0 };
    invalidate();
  }, [level, mode, invalidate]);

  useFrame(({ camera, size, clock: frameClock }, delta) => {
    if (mode === "auto" && targets.size && !document.hidden && delta > 0 && delta < 0.45) {
      const sample = clock.current;
      // Water traffic intentionally redraws at 24 Hz. Average its 33/50 ms
      // frame gaps so normal cadence isn't mistaken for a struggling GPU.
      sample.average += (Math.min(delta, 0.15) - sample.average) * 0.12;
      sample.slow = sample.average > 0.047 ? sample.slow + delta : Math.max(0, sample.slow - delta * 0.5);
      sample.fast = sample.average < 0.045 ? sample.fast + delta : Math.max(0, sample.fast - delta * 2);
      if (sample.slow >= 1.4 && level > 0) onAutoLevelChange(level - 1);
      else if (sample.fast >= 16 && level < 2) onAutoLevelChange(level + 1);
    }
    const now = frameClock.elapsedTime;
    if (!registry.dirty && now - clock.current.lastScan < 0.09) return;
    Object.assign(registry, { dirty: false });
    clock.current.lastScan = now;
    const budget = budgets[level];
    const ranked: Record<DetailKind, { target: DetailTarget; score: number }[]> = { building: [], vehicle: [] };
    if (level) {
      camera.updateMatrixWorld();
      const scale = size.height * camera.projectionMatrix.elements[5] / 2;
      for (const target of targets) {
        if (!target.locate(point)) continue;
        projected.copy(point).applyMatrix4(camera.matrixWorldInverse);
        const depth = -projected.z;
        if (depth <= 0) continue;
        const pixels = scale * target.size / depth;
        const threshold = target.kind === "building" ? 78 : 32;
        const minimum = threshold * (level === 1 ? 1.35 : level === 3 ? 0.70 : 1);
        if (pixels < minimum * (target.active ? 0.82 : 1)) continue;
        projected.copy(point).project(camera);
        if (Math.abs(projected.x) > 1.16 || Math.abs(projected.y) > 1.18 || Math.abs(projected.z) > 1) continue;
        const score = pixels / (1 + 0.25 * (projected.x ** 2 + projected.y ** 2));
        ranked[target.kind].push({ target, score: score * (target.active ? 1.12 : 1) });
      }
    }
    const selected = new Set<DetailTarget>();
    for (const kind of ["building", "vehicle"] as const) {
      ranked[kind].sort((a, b) => b.score - a.score);
      let available = budget[kind];
      for (const { target } of ranked[kind]) {
        if (!available) break;
        if (target.cost > available) continue;
        selected.add(target);
        available -= target.cost;
      }
    }
    for (const target of targets) {
      const active = selected.has(target);
      if (target.active === active) continue;
      Object.assign(target, { active });
      target.update(active);
    }
  });
  return <DetailTargets.Provider value={registry}><Suspense fallback={null}>{children}</Suspense></DetailTargets.Provider>;
}
