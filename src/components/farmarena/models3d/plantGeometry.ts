import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CropGrowthState, FarmItemType } from '../core/types';
import { addSunflowers } from './sunflowerGeometry';
import { addFieldCrops } from './fieldCropGeometry';

type Vec3 = [number, number, number];

/** Bake the small botanical parts into one vertex-coloured mesh per plot. */
export class PlantGeometryBuilder {
  private parts: THREE.BufferGeometry[] = [];

  add(geometry: THREE.BufferGeometry, color: string, position: Vec3, scale: Vec3 = [1, 1, 1], rotation: Vec3 = [0, 0, 0]) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    if (part !== geometry) geometry.dispose();
    part.deleteAttribute('uv');
    part.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(...position),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
      new THREE.Vector3(...scale),
    ));
    const tint = new THREE.Color(color);
    const colors = new Float32Array(part.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) {
      colors[i] = tint.r; colors[i + 1] = tint.g; colors[i + 2] = tint.b;
    }
    part.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.parts.push(part);
  }

  ball(position: Vec3, scale: Vec3, color: string, rotation: Vec3 = [0, 0, 0]) {
    this.add(new THREE.SphereGeometry(1, 8, 6), color, position, scale, rotation);
  }

  stem(from: Vec3, to: Vec3, radius: number, color: string) {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const delta = end.clone().sub(start);
    const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize()));
    this.add(new THREE.CylinderGeometry(radius * 0.6, radius, delta.length(), 5), color,
      start.add(end).multiplyScalar(0.5).toArray() as Vec3, [1, 1, 1], [rotation.x, rotation.y, rotation.z]);
  }

  /** Pointed, cupped leaf with a raised central vein, rather than a flat box. */
  leaf(origin: Vec3, length: number, width: number, angle: number, color: string, lift = 0.5) {
    const vertices: number[] = [];
    for (let row = 0; row < 7; row++) {
      const t = row / 6;
      const spread = Math.sin(t * Math.PI) * width;
      for (const side of [-1, 0, 1]) {
        vertices.push(side * spread, Math.sin(t * Math.PI) * length * 0.14 * (side === 0 ? 1 : 0.3), t * length);
      }
    }
    const indices: number[] = [];
    for (let row = 0; row < 6; row++) for (let col = 0; col < 2; col++) {
      const a = row * 3 + col;
      indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    this.add(geometry, color, origin, [1, 1, 1], [-lift, angle, 0]);
  }

  flower(position: Vec3, radius: number, color: string, petals = 5) {
    const [x, y, z] = position;
    for (let i = 0; i < petals; i++) {
      const angle = i / petals * Math.PI * 2;
      this.ball([x + Math.sin(angle) * radius * 0.65, y, z + Math.cos(angle) * radius * 0.65],
        [radius * 0.35, radius * 0.13, radius * 0.65], color, [0, angle, 0]);
    }
    this.ball([x, y + radius * 0.12, z], [radius * 0.3, radius * 0.2, radius * 0.3], '#d6a530');
  }

  finish() {
    const result = mergeGeometries(this.parts, false) ?? new THREE.BufferGeometry();
    this.parts.forEach(part => part.dispose());
    this.parts = [];
    result.computeBoundingSphere();
    return result;
  }
}

export function createFieldPlants(type: FarmItemType, state: CropGrowthState) {
  const b = new PlantGeometryBuilder();
  if (type === 'crop-sunflower') {
    const openHeads = addSunflowers(b, state), geometry = b.finish();
    geometry.userData = { species: 'sunflower', state, openHeads };
    return geometry;
  }
  addFieldCrops(b, type, state);
  const geometry = b.finish();
  geometry.userData = { species: type.replace('crop-', ''), state };
  return geometry;
}
