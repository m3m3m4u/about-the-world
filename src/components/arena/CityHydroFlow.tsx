"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { BufferGeometry, Mesh, MeshStandardMaterial, Object3D } from "three";
import { hydroChannel } from "./cityHydroLayout.mjs";
import { useCitySceneryMotion } from "./useCitySceneryMotion";

function createHydroFlow(source: MeshStandardMaterial) {
  const time = { value: 0 };
  const water = source.clone();
  water.name = "CityHydroFlow";
  water.roughness = 0.42;
  water.customProgramCacheKey = () => "city-hydro-channel-v1";
  water.onBeforeCompile = shader => {
    shader.uniforms.cityHydroTime = time;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `
      #include <common>
      varying vec2 hydroPosition;
    `).replace("#include <begin_vertex>", `
      #include <begin_vertex>
      hydroPosition = position.xz;
    `);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `
      #include <common>
      uniform float cityHydroTime;
      varying vec2 hydroPosition;

      float hydroWash(vec2 p, float outlet, float phaseOffset) {
        float distanceFromGate = max(0.0, p.y);
        float drift = sin(6.7 * distanceFromGate - 1.4 * cityHydroTime + phaseOffset) * 0.038;
        float across = abs(p.x - outlet + drift);
        float stream = (1.0 - smoothstep(0.078, 0.21 + distanceFromGate * 0.065, across))
          * smoothstep(0.01, 0.09, p.y) * (1.0 - smoothstep(0.27, 1.38, p.y));
        float flow = p.y * 37.0 - cityHydroTime * 14.0 + phaseOffset - across * 19.0;
        float whitecaps = smoothstep(0.20, 0.94, sin(flow));
        float breakup = 0.34 + 0.66 * smoothstep(-0.49, 0.75, cos(p.x * 47.0 + sin(flow * 0.6) * 1.55));
        return stream * (0.13 + whitecaps * breakup * 0.72) * (1.0 - smoothstep(0.29, 1.05, fwidth(flow)));
      }
    `).replace("#include <color_fragment>", `
      #include <color_fragment>
      float wavePhase = hydroPosition.y * 18.0 - cityHydroTime * 4.1 + sin(hydroPosition.x * 21.0 + cityHydroTime * 0.9) * 1.5;
      float crossWave = sin(hydroPosition.x * 28.0 - hydroPosition.y * 9.0 + cityHydroTime * 2.2);
      float crest = smoothstep(0.67, 1.0, sin(wavePhase)) * smoothstep(0.02, 0.86, crossWave);
      crest *= 1.0 - smoothstep(0.30, 0.90, fwidth(wavePhase));
      diffuseColor.rgb *= 1.0 + 0.081 * sin(wavePhase) + 0.045 * crossWave;
      float foam = max(hydroWash(hydroPosition, ${hydroChannel.gates[0]}, 0.0), hydroWash(hydroPosition, ${hydroChannel.gates[1]}, 1.65));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.69, 0.92, 0.87), max(foam, crest * 0.22));
    `);
  };
  return { water, time };
}

export default function CityHydroFlow({ surface, foam }: { surface: Mesh<BufferGeometry, MeshStandardMaterial>; foam: Object3D }) {
  const { still, water, time } = useMemo(() => ({ still: surface.material, ...createHydroFlow(surface.material) }), [surface]);
  const active = useRef(false);
  useEffect(() => () => water.dispose(), [water]);
  const setActive = useCallback((animate: boolean) => {
    active.current = animate;
    Object.assign(surface, { material: animate ? water : still });
    Object.assign(foam, { visible: !animate });
  }, [foam, still, surface, water]);
  useCitySceneryMotion(setActive);

  useFrame((_, delta) => {
    if (active.current) Object.assign(time, { value: time.value + Math.min(delta, 0.06) });
  });
  return null;
}
