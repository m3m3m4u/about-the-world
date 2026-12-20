"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";

const { clamp, lerp, smoothstep } = THREE.MathUtils;

function hash(x: number, z: number) {
  const seed = Math.imul(x, 374761393) + Math.imul(z, 668265263);
  return (Math.imul(seed ^ (seed >>> 13), 1274126177) >>> 0) / 4294967296;
}

function meadowNoise(x: number, z: number) {
  const left = Math.floor(x);
  const top = Math.floor(z);
  const across = smoothstep(x - left, 0, 1);
  const down = smoothstep(z - top, 0, 1);
  return lerp(
    lerp(hash(left, top), hash(left + 1, top), across),
    lerp(hash(left, top + 1), hash(left + 1, top + 1), across),
    down,
  );
}

function makeGrassTexture(size: number, color: THREE.Color, outskirts: boolean) {
  const resolution = outskirts ? 256 : 512;
  const pixels = new Uint8Array(resolution * resolution * 4);
  const colorSpace = THREE.SRGBColorSpace;
  const { h, s, l } = color.getHSL({ h: 0, s: 0, l: 0 }, colorSpace);
  const moss = new THREE.Color().setHSL(lerp(h, 0.37, 0.32), s, l - 0.11, colorSpace);
  const straw = new THREE.Color().setHSL(lerp(h, 0.13, 0.72), s + 0.08, l + 0.11, colorSpace);
  const ground = color.getRGB({ r: 0, g: 0, b: 0 }, colorSpace);
  const cool = moss.getRGB({ r: 0, g: 0, b: 0 }, colorSpace);
  const warm = straw.getRGB({ r: 0, g: 0, b: 0 }, colorSpace);
  const patchSize = Math.max(1, size / 128);
  const unitsPerPixel = size / resolution;
  const contrast = outskirts ? 0.72 : 1;

  for (let z = 0; z < resolution; z++) {
    const worldZ = size / 2 - (z + 0.5) * unitsPerPixel;
    const v = worldZ / patchSize;
    for (let x = 0; x < resolution; x++) {
      const worldX = (x + 0.5) * unitsPerPixel - size / 2;
      const u = worldX / patchSize;
      // Overlapping patches follow the terrain, not the square construction grid.
      const broad = meadowNoise(u / 7.5 + 13.2, v / 7.5 - 8.6);
      const small = meadowNoise(u / 2.4 - 31.7, v / 2.4 + 19.3);
      const fringe = meadowNoise(u / 0.85 + 42.8, v / 0.85 - 26.4);
      const blend = (broad - 0.5) * 1.65 + (small - 0.5) * 0.65 + (fringe - 0.5) * 0.24;
      const tint = blend < 0 ? cool : warm;
      const strength = Math.min(1, Math.abs(blend)) * contrast;
      const grain = (hash(x + 390, z - 873) - 0.5) * 0.038
        + (meadowNoise(u / 0.16 - 71.8, v / 0.34 + 59.4) - 0.5) * 0.052;
      const index = (x + z * resolution) * 4;
      pixels[index] = clamp(lerp(ground.r, tint.r, strength) + grain, 0, 1) * 255;
      pixels[index + 1] = clamp(lerp(ground.g, tint.g, strength) + grain, 0, 1) * 255;
      pixels[index + 2] = clamp(lerp(ground.b, tint.b, strength) + grain, 0, 1) * 255;
      pixels[index + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, resolution, resolution);
  texture.colorSpace = colorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

type Outskirts = { size: number; color: THREE.ColorRepresentation; geometry: THREE.BufferGeometry; ground: THREE.BufferGeometry };

export default function CityGrass({ size, color, elevation, outskirts }: {
  size: number;
  color: THREE.ColorRepresentation;
  elevation: number;
  outskirts?: Outskirts;
}) {
  const outsideSize = outskirts?.size;
  const outsideColor = outskirts?.color;
  const nearSize = outsideSize ? size + 12 : size;
  const texture = useMemo(() => {
    const map = makeGrassTexture(nearSize, new THREE.Color(color), false);
    const scale = size / nearSize;
    map.repeat.setScalar(scale);
    map.offset.setScalar((1 - scale) / 2);
    return map;
  }, [nearSize, size, color]);
  const outsideMap = useMemo(() => outsideSize && outsideColor !== undefined
    ? makeGrassTexture(outsideSize, new THREE.Color(outsideColor), true) : null, [outsideSize, outsideColor]);
  const outsideMaterial = useMemo(() => {
    if (!outsideMap) return null;
    const material = new THREE.MeshStandardMaterial({ map: outsideMap, roughness: 1, vertexColors: true });
    material.onBeforeCompile = shader => {
      shader.uniforms.nearMeadow = { value: texture };
      shader.uniforms.nearMeadowSize = { value: nearSize };
      shader.uniforms.cityMeadowEdge = { value: size / 2 };
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `
        #include <common>
        varying vec2 cityMeadowPoint;
      `).replace("#include <begin_vertex>", `
        #include <begin_vertex>
        cityMeadowPoint = position.xz;
      `);
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `
        #include <common>
        varying vec2 cityMeadowPoint;
        uniform sampler2D nearMeadow;
        uniform float nearMeadowSize;
        uniform float cityMeadowEdge;
      `).replace("#include <map_fragment>", `
        vec2 nearUV = vec2(cityMeadowPoint.x, -cityMeadowPoint.y) / nearMeadowSize + 0.5;
        float distanceFromCity = max(abs(cityMeadowPoint.x), abs(cityMeadowPoint.y)) - cityMeadowEdge;
        vec4 meadow = texture2D(map, vMapUv);
        diffuseColor *= mix(texture2D(nearMeadow, nearUV), meadow, smoothstep(0.25, 5.3, distanceFromCity));
      `);
    };
    return material;
  }, [outsideMap, nearSize, size, texture]);
  useEffect(() => () => texture.dispose(), [texture]);
  useEffect(() => () => outsideMap?.dispose(), [outsideMap]);
  useEffect(() => () => outsideMaterial?.dispose(), [outsideMaterial]);

  return (
    <>
      {outskirts && outsideMaterial && <mesh geometry={outskirts.geometry} material={outsideMaterial}
        position={[0, elevation, 0]} receiveShadow raycast={() => null} />}
      <mesh rotation={outskirts ? [0, 0, 0] : [-Math.PI / 2, 0, 0]} position={[0, elevation, 0]} receiveShadow>
        {outskirts ? <primitive object={outskirts.ground} attach="geometry" /> : <planeGeometry args={[size, size]} />}
        <meshStandardMaterial map={texture} roughness={1} />
      </mesh>
    </>
  );
}
