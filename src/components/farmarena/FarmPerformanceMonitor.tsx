'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { FarmGraphicsLevel, FarmPerformanceSample } from './core/farmGraphics';

export default function FarmPerformanceMonitor({ level, onSample }: {
  level: FarmGraphicsLevel;
  onSample: (sample: FarmPerformanceSample) => void;
}) {
  const { gl } = useThree();
  const windowRef = useRef({ warmup: 3, elapsed: 0, times: [] as number[], calls: 0, triangles: 0 });
  useEffect(() => {
    const reset = () => { windowRef.current = { warmup: 3, elapsed: 0, times: [], calls: 0, triangles: 0 }; };
    reset();
    document.addEventListener('visibilitychange', reset);
    return () => document.removeEventListener('visibilitychange', reset);
  }, [level]);

  useFrame((_, delta) => {
    const sample = windowRef.current;
    if (document.hidden || delta <= 0 || delta > 2) return;
    if (sample.warmup > 0) { sample.warmup -= delta; return; }
    sample.elapsed += delta;
    sample.times.push(delta * 1000);
    // useFrame runs before rendering; renderer.info describes the preceding complete frame.
    sample.calls += gl.info.render.calls;
    sample.triangles += gl.info.render.triangles;
    if (sample.elapsed < 2) return;
    const count = sample.times.length;
    sample.times.sort((a, b) => a - b);
    onSample({
      fps: Math.round(count / sample.elapsed * 10) / 10,
      frameMs: Math.round(sample.elapsed * 1000 / count * 10) / 10,
      p95FrameMs: sample.times[Math.floor(count * 0.95)],
      drawCalls: Math.round(sample.calls / count), triangles: Math.round(sample.triangles / count),
      dpr: gl.getPixelRatio(), width: gl.domElement.width, height: gl.domElement.height, level,
    });
    sample.elapsed = 0; sample.times = []; sample.calls = 0; sample.triangles = 0;
  });
  return null;
}
