"use client";

import { useCallback, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, IcosahedronGeometry, Matrix4, MeshBasicMaterial, MeshStandardMaterial, QuadraticBezierCurve3, Quaternion,
  RingGeometry, Vector3, type Group, type InstancedMesh, type Object3D } from "three";
import { fountainJet, fountainLocalPoint } from "./cityFountainLayout.mjs";
import { useCitySceneryMotion } from "./useCitySceneryMotion";

const up = new Vector3(0, 1, 0);
const bead = new IcosahedronGeometry(1, 0);
const ripple = new RingGeometry(0.90, 1, 24).rotateX(-Math.PI / 2);
const beadMaterial = new MeshStandardMaterial({ color: "#91dce7", emissive: "#37859b", emissiveIntensity: 0.28,
  roughness: 0.27, metalness: 0.12 });
const rippleMaterial = new MeshBasicMaterial();
const rippleLight = new Color("#d2f3ec");
const rippleWater = new Color("#55b7cd");
const noRaycast = () => null;
const dropsPerJet = 9;
const plumeDrops = 15;

const jets = Array.from({ length: 4 }, (_, index) => {
  const angle = index * Math.PI / 2;
  const at = ([radius, height]: readonly number[]) => new Vector3(...fountainLocalPoint(radius, height, angle));
  return new QuadraticBezierCurve3(at(fountainJet.start), at(fountainJet.arc), at(fountainJet.splash));
});
const sprayCount = jets.length * dropsPerJet + plumeDrops;

export default function CityFountainWater({ still }: { still: Object3D }) {
  const group = useRef<Group>(null);
  const drops = useRef<InstancedMesh>(null);
  const rings = useRef<InstancedMesh>(null);
  const time = useRef(0);
  const scratch = useMemo(() => ({ position: new Vector3(), tangent: new Vector3(), scale: new Vector3(),
    rotation: new Quaternion(), matrix: new Matrix4(), color: new Color() }), []);
  const setActive = useCallback((active: boolean) => {
    if (group.current) group.current.visible = active;
    Object.assign(still, { visible: !active });
  }, [still]);
  useCitySceneryMotion(setActive);

  useFrame((_, delta) => {
    const spray = drops.current;
    const surface = rings.current;
    if (!group.current?.visible || !spray || !surface) return;
    time.current += Math.min(delta, 0.06);
    const { position, tangent, rotation, scale, matrix, color } = scratch;
    const t = time.current;
    for (const [index, jet] of jets.entries()) {
      for (let drop = 0; drop < dropsPerJet; drop++) {
        const phase = (t * 1.57 + drop / dropsPerJet + index * 0.21) % 1;
        jet.getPoint(phase, position);
        jet.getTangent(phase, tangent);
        rotation.setFromUnitVectors(up, tangent);
        const width = 0.0038 + Math.sin(phase * Math.PI) * 0.0025;
        spray.setMatrixAt(index * dropsPerJet + drop, matrix.compose(position, rotation, scale.set(width, 0.011 + width, width)));
      }
      for (let ring = 0; ring < 2; ring++) {
        const phase = (t * 1.37 + index * 0.18 + ring / 2) % 1;
        position.copy(jet.v2);
        position.setY(position.y + 0.004 + ring * 0.0004);
        const radius = 0.008 + phase * 0.031;
        matrix.makeScale(radius, 1, radius).setPosition(position);
        const instance = index * 2 + ring;
        surface.setMatrixAt(instance, matrix);
        surface.setColorAt(instance, color.copy(rippleWater).lerp(rippleLight, (1 - phase) ** 1.7));
      }
    }
    for (let drop = 0; drop < plumeDrops; drop++) {
      const angle = drop * 2.4;
      const phase = (t * 1.28 + drop / plumeDrops) % 1;
      const radius = 0.012 + phase * 0.071;
      position.fromArray(fountainLocalPoint(radius, 0.524 + 0.26 * 4 * phase * (1 - phase), angle));
      rotation.identity();
      spray.setMatrixAt(jets.length * dropsPerJet + drop, matrix.compose(position, rotation, scale.set(0.0045, 0.011 - 0.005 * phase, 0.0045)));
    }
    spray.instanceMatrix.needsUpdate = true;
    surface.instanceMatrix.needsUpdate = true;
    if (surface.instanceColor) surface.instanceColor.needsUpdate = true;
  });

  return <group name="CityFountainWater" ref={group} visible={false}>
    <instancedMesh name="CityFountainDroplets" ref={drops} args={[bead, beadMaterial, sprayCount]} frustumCulled={false} raycast={noRaycast} />
    <instancedMesh name="CityFountainRipples" ref={rings} args={[ripple, rippleMaterial, jets.length * 2]} frustumCulled={false} raycast={noRaycast} />
  </group>;
}
