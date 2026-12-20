export type FarmGraphicsLevel = 'low' | 'balanced' | 'high';
export type FarmGraphicsMode = 'auto' | FarmGraphicsLevel;

export const FARM_GRAPHICS_STORAGE_KEY = 'farmarena:graphics:v1';
export const FARM_GRAPHICS_LEVELS: FarmGraphicsLevel[] = ['low', 'balanced', 'high'];
export const FARM_GRAPHICS_PRESETS = {
  low: { label: 'Sparsam', dpr: 0.75, shadows: false, shadowMapSize: 512 },
  balanced: { label: 'Ausgewogen', dpr: 1, shadows: true, shadowMapSize: 1024 },
  high: { label: 'Hoch', dpr: 2, shadows: true, shadowMapSize: 2048 },
} as const;

export function parseFarmGraphicsMode(value: unknown): FarmGraphicsMode {
  return value === 'low' || value === 'balanced' || value === 'high' ? value : 'auto';
}

export interface FarmPerformanceSample {
  fps: number;
  frameMs: number;
  p95FrameMs: number;
  drawCalls: number;
  triangles: number;
  dpr: number;
  width: number;
  height: number;
  level: FarmGraphicsLevel;
}

/** Separate telemetry subscriptions keep the complete farm from rerendering every two seconds. */
export function createFarmPerformanceStore() {
  let snapshot: FarmPerformanceSample | null = null;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    publish: (sample: FarmPerformanceSample) => { snapshot = sample; for (const listener of listeners) listener(); },
  };
}
export type FarmPerformanceStore = ReturnType<typeof createFarmPerformanceStore>;

export function createFarmQualityController() {
  return { level: 'balanced' as FarmGraphicsLevel, ceiling: 2, slowWindows: 0, fastWindows: 0, cooldownUntil: 0 };
}

/** Two-second measurement windows, hysteresis and a cooldown avoid visible quality oscillation. */
export function adaptFarmQuality(
  previous: ReturnType<typeof createFarmQualityController>, fps: number, now: number,
): ReturnType<typeof createFarmQualityController> {
  if (!Number.isFinite(fps) || fps <= 0 || now < previous.cooldownUntil) return previous;
  const state = { ...previous };
  state.slowWindows = fps < 38 ? state.slowWindows + 1 : 0;
  state.fastWindows = fps >= 55 ? state.fastWindows + 1 : 0;
  const index = FARM_GRAPHICS_LEVELS.indexOf(state.level);
  if (index > 0 && (fps < 22 || state.slowWindows >= 2)) {
    state.level = FARM_GRAPHICS_LEVELS[index - 1];
    // Do not retry a tier that has already proved too expensive in this session.
    state.ceiling = Math.min(state.ceiling, index - 1);
  } else if (index < state.ceiling && state.fastWindows >= 4) {
    state.level = FARM_GRAPHICS_LEVELS[index + 1];
  }
  if (state.level !== previous.level) {
    state.cooldownUntil = now + 8000;
    state.slowWindows = 0;
    state.fastWindows = 0;
  }
  return state;
}
