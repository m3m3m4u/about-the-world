import { MeshStandardMaterial, Vector2, Vector4, type Vector3 } from "three";

export type VesselWake = { x: number; z: number; dx: number; dz: number; strength: number; length: number };
export type WaterWakes = Map<string, VesselWake>;

const MAX_WAKES = 8;

export function createWaterMaterial(wakes: WaterWakes) {
  const cityWaterTime = { value: 0 };
  const cityWakeCount = { value: 0 };
  const cityWakePose = { value: Array.from({ length: MAX_WAKES }, () => new Vector4()) };
  const cityWakeTrail = { value: Array.from({ length: MAX_WAKES }, () => new Vector2()) };
  const visibleWakes: VesselWake[] = [];
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.53 });

  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { cityWaterTime, cityWakeCount, cityWakePose, cityWakeTrail });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `
      #include <common>
      attribute float cityBankDistance;
      varying vec2 cityWaterPosition;
      varying float cityWaterBank;
    `).replace("#include <begin_vertex>", `
      #include <begin_vertex>
      cityWaterPosition = (modelMatrix * vec4(position, 1.0)).xz;
      cityWaterBank = cityBankDistance;
    `);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `
      #include <common>
      uniform float cityWaterTime;
      uniform int cityWakeCount;
      uniform vec4 cityWakePose[${MAX_WAKES}];
      uniform vec2 cityWakeTrail[${MAX_WAKES}];
      varying vec2 cityWaterPosition;
      varying float cityWaterBank;

      float cityWakeFoam() {
        float foam = 0.0;
        for (int i = 0; i < ${MAX_WAKES}; ++i) {
          if (i >= cityWakeCount) break;
          vec4 pose = cityWakePose[i];
          vec2 offset = cityWaterPosition - pose.xy;
          float behind = -dot(offset, pose.zw);
          float trailLength = cityWakeTrail[i].x;
          if (behind <= 0.0 || behind >= trailLength) continue;
          float across = abs(dot(offset, vec2(-pose.w, pose.z)));
          float spread = 0.11 + 0.29 * behind;
          float edge = 1.0 - smoothstep(0.014, 0.051, abs(across - spread));
          float scallops = 0.48 + 0.52 * smoothstep(-0.2, 0.8, sin(behind * 15.0 - cityWaterTime * 5.0));
          float wash = (1.0 - smoothstep(0.018, 0.116, across)) * (1.0 - smoothstep(0.04, trailLength * 0.65, behind));
          float fade = smoothstep(0.0, 0.062, behind) * (1.0 - smoothstep(trailLength * 0.30, trailLength, behind));
          foam = max(foam, (edge * scallops + wash * 0.57) * fade * cityWakeTrail[i].y);
        }
        return foam;
      }
    `).replace("#include <color_fragment>", `
      #include <color_fragment>
      float gust = sin(dot(cityWaterPosition, vec2(2.05, 1.67)) - cityWaterTime * 0.19);
      float drift = sin(dot(cityWaterPosition, vec2(-1.6, 2.4)) + cityWaterTime * 0.23);
      float phase = dot(cityWaterPosition, vec2(13.0, 5.0)) + 1.6 * gust + 1.4 * drift - cityWaterTime * 1.2;
      float crossWave = sin(dot(cityWaterPosition, vec2(-5.3, 14.4)) + drift + cityWaterTime * 0.84);
      float patches = smoothstep(-0.32, 0.71, 0.68 * gust * drift + 0.61 * crossWave);
      float crest = smoothstep(0.70, 0.99, sin(phase)) * patches;
      crest *= 1.0 - smoothstep(0.27, 0.85, fwidth(phase));
      diffuseColor.rgb *= 0.98 + (0.023 + 0.024 * patches) * sin(phase) + 0.028 * crossWave;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.54, 0.78, 0.80), crest * 0.085);

      float shoreline = 0.092 + 0.017 * sin(dot(cityWaterPosition, vec2(8.7, 7.3)) - cityWaterTime * 1.25);
      float lap = 1.0 - smoothstep(0.006, 0.031, abs(cityWaterBank - shoreline));
      float gaps = smoothstep(-0.55, 0.78, sin(dot(cityWaterPosition, vec2(9.8, -8.1)) + cityWaterTime * 0.75));
      float shoreFoam = lap * gaps * 0.23;
      float wakeFoam = cityWakeFoam() * smoothstep(0.044, 0.16, cityWaterBank) * 0.50;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.89, 0.87), max(shoreFoam, wakeFoam));
    `);
  };

  function updateWakes(camera: Vector3) {
    visibleWakes.length = 0;
    for (const wake of wakes.values()) {
      if (wake.strength > 0) visibleWakes.push(wake);
    }
    if (visibleWakes.length > MAX_WAKES) {
      const distance = (wake: VesselWake) => (wake.x - camera.x) ** 2 + (wake.z - camera.z) ** 2;
      visibleWakes.sort((a, b) => distance(a) - distance(b));
    }
    cityWakeCount.value = Math.min(visibleWakes.length, MAX_WAKES);
    for (let i = 0; i < cityWakeCount.value; i++) {
      const wake = visibleWakes[i];
      cityWakePose.value[i].set(wake.x, wake.z, wake.dx, wake.dz);
      cityWakeTrail.value[i].set(wake.length, wake.strength);
    }
  }

  return { material, cityWaterTime, updateWakes };
}
