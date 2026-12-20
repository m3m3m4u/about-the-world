"use client";

import { useCallback, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Mesh, type Object3D } from "three";
import { cargoCrane, cargoCraneCableLength, cargoCranePose, cargoCraneSections } from "./cityCargoCraneLayout.mjs";
import { useCitySceneryMotion } from "./useCitySceneryMotion";

export default function CityCargoCrane({ model }: { model: Object3D }) {
  const active = useRef(false);
  const clock = useRef(0);
  const rig = useMemo(() => {
    const trolley = model.getObjectByName(cargoCraneSections.trolley);
    const cables = model.getObjectByName(cargoCraneSections.cables);
    const load = model.getObjectByName(cargoCraneSections.load);
    if (!(trolley instanceof Mesh) || !(cables instanceof Mesh) || !(load instanceof Mesh)) return null;

    // As with the swings, collision uses the neutral model, not the moving scenery.
    const parts = [trolley, cables, load].map(still => {
      const moving = still.clone();
      moving.name = `${still.name}Motion`;
      moving.userData.cityVisualOnly = true;
      moving.visible = false;
      return { still, moving };
    });
    return { parts, trolley: parts[0].moving, cables: parts[1].moving, load: parts[2].moving };
  }, [model]);

  const setActive = useCallback((animate: boolean) => {
    active.current = animate;
    for (const { still, moving } of rig?.parts ?? []) {
      Object.assign(still, { visible: !animate });
      Object.assign(moving, { visible: animate });
    }
  }, [rig]);
  useCitySceneryMotion(setActive);

  useFrame((_, delta) => {
    if (!active.current || !rig) return;
    clock.current += Math.min(delta, 0.06);
    const { travel, lift } = cargoCranePose(clock.current);
    for (const { moving, still } of rig.parts) moving.position.setZ(still.position.z + travel);
    rig.load.position.setY(lift);
    // Shorten the lines from below so they stay attached to the winch as the load rises.
    const stretch = 1 - lift / cargoCraneCableLength;
    rig.cables.scale.setY(stretch);
    rig.cables.position.setY(cargoCrane.cableTopY * (1 - stretch));
  });

  return <>{rig?.parts.map(({ moving }) => <primitive key={moving.name} object={moving} />)}</>;
}
