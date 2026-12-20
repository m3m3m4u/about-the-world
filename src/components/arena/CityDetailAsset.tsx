"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import { useLoader } from "@react-three/fiber";
import { FileLoader, Loader, Mesh, type Group } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { decodeCityModel } from "./decodeCityModel";

// Missing or incomplete detail downloads must never replace a playable city with a blank canvas.
class CityDetailLoader extends Loader<Group | null> {
  private readonly gltf = new GLTFLoader(this.manager);

  override load(url: string, resolve: (scene: Group | null) => void) {
    // Bypass cached copies from before the binary assets were repaired.
    new FileLoader(this.manager).setResponseType("arraybuffer").load(`${url}?v=2`, response => {
      try {
        const data = decodeCityModel(response as ArrayBuffer);
        this.gltf.parse(data, "", ({ scene }) => resolve(scene), () => resolve(null));
      } catch {
        resolve(null);
      }
    }, undefined, () => resolve(null));
  }
}

type Props = {
  scene: Group;
  detailPath: string;
  render: (scene: Group) => ReactNode;
};

const visibleModels = new WeakMap<Group, number>();

function DetailedScene({ scene, detailPath, render }: Props) {
  const detailed = useLoader(CityDetailLoader, detailPath);
  useEffect(() => {
    if (!detailed) return;
    visibleModels.set(detailed, (visibleModels.get(detailed) ?? 0) + 1);
    return () => {
      const users = (visibleModels.get(detailed) ?? 1) - 1;
      if (users) visibleModels.set(detailed, users);
      else {
        visibleModels.delete(detailed);
        // Keep the parsed model cached, but release GPU buffers when no instance uses them.
        detailed.traverse(object => {
          if (object instanceof Mesh) object.geometry.dispose();
        });
      }
    };
  }, [detailed]);
  return render(detailed ?? scene);
}

export default function CityDetailAsset({ active, scene, detailPath, render }: Props & { active: boolean }) {
  if (!active) return render(scene);
  return (
    <Suspense fallback={render(scene)}>
      <DetailedScene scene={scene} detailPath={detailPath} render={render} />
    </Suspense>
  );
}
