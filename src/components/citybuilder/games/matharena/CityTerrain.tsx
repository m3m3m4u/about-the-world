"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Color, CylinderGeometry, IcosahedronGeometry, Object3D, type InstancedMesh } from "three";
import CityGrass from "@/components/arena/CityGrass";
import { coloredGeometry } from "./cityColoredGeometry";
import { createCityGroundGeometry, createCityOutskirtsGeometry, getOutskirtsTrees, outskirtsHeight, outskirtsTreeKinds, type OutskirtsTree } from "./cityScenery";

function treeGeometry(kind: OutskirtsTree["kind"]) {
  const { add, box, finish } = coloredGeometry();
  if (kind === "pine") {
    add(new CylinderGeometry(0.049, 0.063, 0.54, 7).translate(0, 0.265, 0), "#635648");
    for (const [radius, tip, y, h, color] of [
      [0.42, 0.153, 0.62, 0.51, "#365849"],
      [0.34, 0.106, 0.87, 0.47, "#416651"],
      [0.256, 0.065, 1.10, 0.43, "#4e7458"],
      [0.183, 0.008, 1.33, 0.45, "#648462"],
    ] as const) {
      add(new CylinderGeometry(tip, radius, h, 8).rotateY(y * 1.2).translate(0, y, 0), color);
    }
  } else if (kind === "birch") {
    add(new CylinderGeometry(0.028, 0.048, 0.92, 7).translate(0, 0.451, 0), "#dbd6bc");
    add(new CylinderGeometry(0.019, 0.034, 0.51, 6).rotateZ(-0.49).translate(0.109, 0.654, 0), "#b3b19c");
    for (const [x, y, z] of [[0.033, 0.202, 0], [-0.029, 0.348, 0.014], [0.018, 0.471, 0.029]]) {
      box("#847d69", x, y, z, 0.025, 0.018, 0.012, y * 4);
    }
    add(new IcosahedronGeometry(1, 1).scale(0.29, 0.48, 0.27).translate(-0.045, 1.055, 0), "#8fa36a");
    add(new IcosahedronGeometry(1, 1).scale(0.265, 0.36, 0.23).translate(0.21, 0.94, 0.063), "#779665");
    add(new IcosahedronGeometry(1, 1).scale(0.185, 0.26, 0.185).translate(-0.18, 0.927, -0.128), "#86a173");
  } else {
    add(new CylinderGeometry(0.056, 0.089, 0.68, 7).translate(0, 0.33, 0), "#715b46");
    for (const [x, y, z, w, h, d, color] of [
      [0, 0.92, -0.085, 0.455, 0.435, 0.45, "#688856"],
      [-0.27, 0.82, 0.11, 0.342, 0.30, 0.348, "#52734b"],
      [0.27, 0.854, 0.145, 0.336, 0.32, 0.335, "#597b4e"],
      [0.045, 1.135, 0.024, 0.27, 0.261, 0.31, "#78955d"],
    ] as const) {
      add(new IcosahedronGeometry(1, 1).scale(w, h, d).translate(x, y, z), color);
    }
  }
  return finish();
}

function TreeGrove({ kind, trees, size, elevation }: {
  kind: OutskirtsTree["kind"]; trees: OutskirtsTree[]; size: number; elevation: number;
}) {
  const instances = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => treeGeometry(kind), [kind]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useLayoutEffect(() => {
    const mesh = instances.current;
    if (!mesh) return;
    const transform = new Object3D();
    const tint = new Color();
    trees.forEach((tree, index) => {
      transform.position.set(tree.x, elevation + outskirtsHeight(size, tree.x, tree.z) - 0.085, tree.z);
      transform.rotation.y = tree.turn;
      transform.scale.setScalar(tree.size);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
      mesh.setColorAt(index, tint.setScalar(tree.tone));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [trees, size, elevation]);

  return <instancedMesh ref={instances} args={[geometry, undefined, trees.length]} castShadow receiveShadow raycast={() => null}>
    <meshStandardMaterial vertexColors flatShading roughness={1} />
  </instancedMesh>;
}

export default function CityTerrain({ size, color, outsideColor, elevation = -0.014, outerSize = size + 96 }: {
  size: number; color: string; outsideColor?: string; elevation?: number; outerSize?: number;
}) {
  const exterior = useMemo(() => outsideColor ?? new Color(color).offsetHSL(0.014, -0.033, -0.045), [color, outsideColor]);
  const terrain = useMemo(() => createCityOutskirtsGeometry(size, outerSize), [size, outerSize]);
  const ground = useMemo(() => createCityGroundGeometry(size), [size]);
  const groves = useMemo(() => {
    const forest = getOutskirtsTrees(size);
    return outskirtsTreeKinds.map(kind => ({ kind, trees: forest.filter(tree => tree.kind === kind) }));
  }, [size]);
  useEffect(() => () => terrain.dispose(), [terrain]);
  useEffect(() => () => ground.dispose(), [ground]);

  return (
    <>
      <CityGrass size={size} color={color} elevation={elevation} outskirts={{ size: outerSize, color: exterior, geometry: terrain, ground }} />
      {groves.map(({ kind, trees }) => <TreeGrove key={kind} kind={kind} trees={trees} size={size} elevation={elevation} />)}
    </>
  );
}
