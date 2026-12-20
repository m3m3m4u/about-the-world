'use client';

import { useMemo } from 'react';
import { ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';

type Surface = 'wood' | 'stone' | 'roof' | 'plaster' | 'soil' | 'bark' | 'metal';
const textures = new Map<Surface, THREE.DataTexture>();
const RELIEF: Record<Surface, number> = { metal: 0.002, plaster: 0.004, soil: 0.018, wood: 0.007, stone: 0.012, roof: 0.009, bark: 0.014 };

/** Small, seamless, shared relief maps; no downloads or per-object textures. */
function surfaceTexture(surface: Surface) {
  const existing = textures.get(surface);
  if (existing) return existing;
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const noise = ((x * 73 + y * 179 + x * y * 13) % 101) / 101;
      let value = 235 + noise * 20;
      if (surface === 'wood' || surface === 'bark') {
        // A periodic knot bends the grain inside a board without adding texture seams.
        const dx = ((x - 48 + 192) % 128) - 64;
        const dy = ((y - 67 + 192) % 128) - 64;
        const knotRadius = Math.hypot(dx * 1.5, dy * 0.48);
        const knot = surface === 'wood' ? Math.exp(-knotRadius * knotRadius / 100) : 0;
        const grain = Math.sin(x * Math.PI / 8 + Math.sin(y * Math.PI / 64) * 0.9 + knot * 2)
          + Math.sin(x * Math.PI / 3 + y * Math.PI / 64) * 0.25;
        value = 235 + grain * 7 + noise * 7 + Math.sin(Math.floor(x / 32) * 2.1) * 4;
        value += knot * (Math.cos(knotRadius * 1.8) * 10 - 13);
        if (surface === 'bark') value -= Math.pow(Math.max(0, -grain), 3) * 9;
        if (x % 32 < 2) value = surface === 'bark' ? 172 : 205;
      } else if (surface === 'stone' || surface === 'roof') {
        const row = Math.floor(y / 32);
        const joint = y % 32 < 2 || (x + (row % 2) * 16) % 32 < 2;
        const block = Math.floor((x + (row % 2) * 16) / 32);
        value = joint ? 194 : 236 + noise * 8 + Math.sin(row * 4 + block * 2.7) * 5;
        if (surface === 'roof' && y % 32 > 28) value -= 10;
      } else if (surface === 'metal') {
        value = 238 + Math.cos(x * Math.PI / 8) * 5 + noise * 6;
        if (x % 32 === 0) value = 218;
      } else if (surface === 'soil') {
        value = 205 + noise * 45;
      }
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = Math.max(0, Math.min(255, Math.round(value)));
      data[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  textures.set(surface, texture);
  return texture;
}

export default function FarmSurfaceMaterial({
  surface,
  ...props
}: ThreeElements['meshStandardMaterial'] & { surface: Surface }) {
  const texture = useMemo(() => surfaceTexture(surface), [surface]);
  return <meshStandardMaterial {...props} map={texture} bumpMap={texture}
    bumpScale={RELIEF[surface]} />;
}
