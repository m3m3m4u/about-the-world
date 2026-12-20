"use client";

import { Suspense, useEffect, useMemo } from "react";
import { useLoader, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { BuildingType } from "./types";
import { modelPathMap } from "./buildingModelPaths";
import { cityLotModelPath } from "../cityLotModelPath";
import { getLegacyHighwaySize } from "../cityHighways";
import CityBuildingDetail from "../CityBuildingDetail";
import CityFountainWater from "../CityFountainWater";
import CityPlaygroundSwings from "../CityPlaygroundSwings";
import CityWindRotors from "../CityWindRotors";
import CityHydroFlow from "../CityHydroFlow";
import CityCargoCrane from "../CityCargoCrane";
import CityAirportRadar from "../CityAirportRadar";
import CityStadiumPlay from "../CityStadiumPlay";
import { fountainStillWaterName } from "../cityFountainLayout.mjs";
import { playgroundSwingSeats } from "../cityPlaygroundLayout.mjs";
import { windStationTurbines } from "../cityWindLayout.mjs";
import { hydroStillFoamName, hydroSurfaceName } from "../cityHydroLayout.mjs";
import { cargoCraneSections } from "../cityCargoCraneLayout.mjs";
import { airportRadar } from "../cityAirportLayout.mjs";
import { getCityBuildingDetailPath } from "../cityBuildingDetailPath";
import { castsCityBuildingShadow } from "../citySunShadow";
import cityScale from "../cityModelScale.json";
import { buildingData, getBuildingSize } from "./buildingData";
import type { InfrastructureStyle } from "@/components/citybuilder/games/matharena/cityInfrastructureStyles";

interface BuildingModelProps {
  type: BuildingType;
  position: [number, number, number];
  rotation: number;
  onRightClick?: (event: ThreeEvent<MouseEvent>) => void;
  isPreview?: boolean;
  isInvalid?: boolean;
  legacyCivic?: boolean;
  legacyHighway?: boolean;
  fitScale?: number;
  infrastructureStyle?: InfrastructureStyle;
}

function RenderBuilding({ type, scene, position, rotation, onRightClick, fitScale = 1, isPreview = false, isInvalid = false, detailed = false }:
  BuildingModelProps & { scene: THREE.Group; detailed?: boolean }) {
  const { object, previewMaterials, podiumGeometries } = useMemo(() => {
    const object = scene.clone();
    const previewMaterials = new Map<THREE.Material, THREE.Material>();
    const podiumGeometries: THREE.BufferGeometry[] = [];

    // Nur Wohnhäuser benötigen den Podest-Schnitt. Bei den übrigen Modellen
    // gehören bodennahe Details wie Marktständer und Eingangsstufen zum Bauwerk.
    const landscaped = object.getObjectByProperty("name", type === "type-a" ? "red-house" : type)?.userData.landscapedLot;
    const removeBuildingPodium = type.startsWith("type-") && !landscaped;

    function getPreviewMaterial(material: THREE.Material) {
      const existing = previewMaterials.get(material);
      if (existing) return existing;
      const preview = material.clone();
      preview.transparent = true;
      preview.opacity = Math.min(material.opacity, 0.72);
      if (preview instanceof THREE.MeshStandardMaterial) {
        if (isInvalid) preview.vertexColors = false;
        preview.color.lerp(new THREE.Color(isInvalid ? "#e6514d" : "#c2efda"), isInvalid ? 0.85 : 0.28);
        preview.emissive.set(isInvalid ? "#29120f" : "#16372a");
      }
      previewMaterials.set(material, preview);
      return preview;
    }

    object.traverse(child => {
      if (!(child instanceof THREE.Mesh)) return;
      if (removeBuildingPodium) {
        const geometry = child.geometry.clone();
        const positionAttribute = geometry.getAttribute("position");
        if (positionAttribute && positionAttribute.count >= 3) {
          geometry.computeBoundingBox();
          const bounds = geometry.boundingBox;
          if (bounds) {
            const cutoff = bounds.min.y + (bounds.max.y - bounds.min.y) * 0.08;
            const sourceIndex = geometry.getIndex();
            const indices: number[] = sourceIndex
              ? Array.from(sourceIndex.array, Number)
              : Array.from({ length: positionAttribute.count }, (_, index) => index);
            const kept: number[] = [];
            for (let index = 0; index + 2 < indices.length; index += 3) {
              const a = indices[index];
              const b = indices[index + 1];
              const c = indices[index + 2];
              if (positionAttribute.getY(a) > cutoff || positionAttribute.getY(b) > cutoff || positionAttribute.getY(c) > cutoff) {
                kept.push(a, b, c);
              }
            }
            geometry.setIndex(kept);
            child.geometry = geometry;
            podiumGeometries.push(geometry);
          }
        }
      }
      child.castShadow = !isPreview && castsCityBuildingShadow(type) && child.name !== "HouseGlass" && child.name !== "BuildingGlass" && child.name !== fountainStillWaterName;
      child.receiveShadow = !isPreview;
      if (isPreview) {
        child.material = Array.isArray(child.material)
          ? child.material.map(getPreviewMaterial)
          : getPreviewMaterial(child.material);
      }
    });
    const isObstacle = !isPreview && buildingData[type]?.category !== "road" && type !== "water";
    object.userData.cityObstacleType = isObstacle ? type : undefined;
    return { object, previewMaterials, podiumGeometries };
  }, [scene, type, isPreview, isInvalid]);

  // GLTFLoader caches geometry and textures across buildings. Only the ghost owns new materials.
  useEffect(() => () => {
    previewMaterials.forEach(material => material.dispose());
    podiumGeometries.forEach(geometry => geometry.dispose());
  }, [podiumGeometries, previewMaterials]);

  const fountain = type === "park-fountain" && detailed && !isPreview ? object.getObjectByName(fountainStillWaterName) : undefined;
  const swings = type === "park-playground" && detailed && !isPreview && object.getObjectByName(playgroundSwingSeats[0].name);
  const wind = (type === "power-wind" || type === "power-wind-park") && detailed && !isPreview && object.getObjectByName(windStationTurbines[0].name);
  const hydro = type === "power-water" && detailed && !isPreview;
  const channel = hydro ? object.getObjectByName(hydroSurfaceName) : undefined;
  const foam = hydro ? object.getObjectByName(hydroStillFoamName) : undefined;
  const crane = type === "cargo-port" && detailed && !isPreview && object.getObjectByName(cargoCraneSections.load);
  const radar = type === "prestige-airport" && detailed && !isPreview ? object.getObjectByName(airportRadar.name) : undefined;
  return <primitive object={object} position={position} rotation={[0, THREE.MathUtils.degToRad(rotation), 0]} scale={fitScale} onContextMenu={onRightClick}>
    {fountain && <CityFountainWater still={fountain} />}
    {swings && <CityPlaygroundSwings model={object} />}
    {wind && <CityWindRotors model={object} park={type === "power-wind-park"} />}
    {channel instanceof THREE.Mesh && channel.material instanceof THREE.MeshStandardMaterial && foam &&
      <CityHydroFlow surface={channel} foam={foam} />}
    {crane && <CityCargoCrane model={object} />}
    {radar && <CityAirportRadar antenna={radar} />}
    {type === "prestige-stadium" && detailed && !isPreview && <CityStadiumPlay />}
  </primitive>;
}

function Placeholder({ type, position, rotation, onRightClick, isPreview, isInvalid, legacyCivic, legacyHighway, fitScale = 1 }: BuildingModelProps) {
  const { width, depth } = (legacyHighway && getLegacyHighwaySize(type)) || getBuildingSize(type, 0, legacyCivic);
  const category = buildingData[type]?.category;
  const road = category === "road";
  const height = road ? 0.035 : category === "decoration" ? 0.28 : 0.8;
  const color = isInvalid ? "#db5252" : road ? "#515d66" : category === "decoration" ? "#729359" : "#b69676";
  const isObstacle = !isPreview && buildingData[type]?.category !== "road" && type !== "water";
  return (
    <group position={position} rotation={[0, THREE.MathUtils.degToRad(rotation), 0]} scale={fitScale} onContextMenu={onRightClick}
      userData={isObstacle ? { cityObstacleType: type } : undefined}>
      <mesh position={[0, height / 2, 0]} castShadow={!road && !isPreview} receiveShadow>
        <boxGeometry args={[road ? width : width * 0.68, height, road ? depth * 0.72 : depth * 0.68]} />
        <meshStandardMaterial color={color} transparent={isPreview} opacity={isPreview ? 0.65 : 1} />
      </mesh>
    </group>
  );
}

const LEGACY_STARTER_HOUSE = "/citybuilder/models/legacy-starter.glb";

// A missing model is missing content, not a fatal error for the Three canvas.
class CityModelLoader extends THREE.Loader<THREE.Group | null> {
  private readonly gltf = new GLTFLoader(this.manager);

  override load(url: string, onLoad: (scene: THREE.Group | null) => void, onProgress?: (event: ProgressEvent) => void) {
    const resolve = ({ scene }: { scene: THREE.Group }) => onLoad(scene);
    this.gltf.load(url, resolve, onProgress, () => {
      if (url === modelPathMap["type-a"]) {
        this.gltf.load(LEGACY_STARTER_HOUSE, resolve, onProgress, () => onLoad(null));
      } else {
        onLoad(null);
      }
    });
  }
}

function LoadedBuildingModel({ path, ...props }: BuildingModelProps & { path: string }) {
  const scene = useLoader(CityModelLoader, path);
  if (!scene) return <Placeholder {...props} />;
  const detailPath = !props.isPreview && getCityBuildingDetailPath(props.type, path);
  if (detailPath) {
    return <CityBuildingDetail detailPath={detailPath} scene={scene} position={props.position} scale={props.fitScale}
      render={model => <RenderBuilding {...props} scene={model} detailed={model !== scene} />} />;
  }
  return <RenderBuilding {...props} scene={scene} />;
}

export default function BuildingModel(props: BuildingModelProps) {
  const currentPath = modelPathMap[props.type];
  const path = props.legacyCivic || props.legacyHighway ? currentPath?.replace(/\.glb$/, "-legacy.glb") : currentPath;
  if (!path) return <Placeholder {...props} />;
  const rotation = props.type === "road-slant-down" ? props.rotation + 180 : props.rotation;
  const modelScale = props.legacyCivic ? cityScale.neighbourhood : props.type === "light-square" ? cityScale.streetLamp : 1;
  return (
    <Suspense fallback={<Placeholder {...props} />}>
      <LoadedBuildingModel {...props} rotation={rotation} path={cityLotModelPath(path, props.type, props.position, props.infrastructureStyle)}
        fitScale={(props.fitScale ?? 1) * modelScale} />
    </Suspense>
  );
}

