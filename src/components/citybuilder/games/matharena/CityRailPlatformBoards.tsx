"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, type Mesh } from "three";
import { drawCityLettering } from "@/components/arena/cityModelLettering.mjs";
import { getRailCorridor, type RailTile } from "./cityRail";
import { railPlatformKey } from "./cityRailPaths";
import { railPlatformBoard, type PlatformReport } from "./cityRailBoardState";
import { transitVehicles } from "./cityTransit";

const screen = new PlaneGeometry(railPlatformBoard.width - 0.012, railPlatformBoard.height - 0.009);
const idle = new MeshBasicMaterial({ color: "#16232b", toneMapped: false, name: "CityRailBoard-idle" });
const materials = new Map<string, MeshBasicMaterial>();
const noRaycast = () => null;
const sides = [1, -1];

function displayMaterial({ model, state }: PlatformReport) {
  const key = `${model}-${state}`;
  let material = materials.get(key);
  if (material) return material;

  const canvas = document.createElement("canvas");
  canvas.width = 288;
  canvas.height = 90;
  const context = canvas.getContext("2d");
  if (!context) return idle;
  const statusColor = state === "approach" ? "#ffd18a" : "#93dfca";
  context.fillStyle = "#101e27";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#30424c";
  context.fillRect(12, 49, 264, 2);
  context.fillStyle = statusColor;
  context.fillRect(15, 65, 10, 10);

  const line = (text: string, y: number, height: number, maxWidth: number, color: string) => {
    drawCityLettering((shade, x, dy, w, h) => {
      context.fillStyle = shade;
      context.fillRect(canvas.width / 2 + x - w / 2, y - dy - h / 2, w, h);
    }, text, color, Math.min(maxWidth, (text.length * 4 - 1) * height / 5), height);
  };
  line(transitVehicles[model].label.toUpperCase(), 26, 29, 258, "#fff1d2");
  line(state === "approach" ? "EINFAHRT" : "AM GLEIS", 69, 20, 198, statusColor);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  material = new MeshBasicMaterial({ map: texture, toneMapped: false, name: `CityRailBoard-${key}` });
  materials.set(key, material);
  return material;
}

export default function CityRailPlatformBoards({ tile, reports }: { tile: RailTile; reports: RefObject<Map<string, PlatformReport>> }) {
  const screens = useRef<Array<Mesh | null>>([]);
  const track = getRailCorridor(tile);
  const x = tile.type === "rail-station" ? railPlatformBoard.stationX : railPlatformBoard.stopX;
  const depth = railPlatformBoard.z - railPlatformBoard.depth / 2 - 0.001;
  useFrame(() => {
    for (const [index, side] of sides.entries()) {
      const mesh = screens.current[index];
      if (!mesh) continue;
      const report = reports.current.get(railPlatformKey(tile.key, side));
      const material = report ? displayMaterial(report) : idle;
      if (mesh.material !== material) mesh.material = material;
    }
  }, -2);
  return (
    <group position={[track.x + track.width / 2 - tile.x - tile.width / 2, 0, track.z + track.depth / 2 - tile.z - tile.depth / 2]}
      rotation={[0, tile.rotation * Math.PI / 180, 0]}>
      {sides.map((side, index) => <mesh key={side} ref={mesh => { screens.current[index] = mesh; }}
        name={`CityRailPlatform-${railPlatformKey(tile.key, side)}`} position={[x, railPlatformBoard.y, side * depth]}
        rotation={[0, side > 0 ? Math.PI : 0, 0]} geometry={screen} material={idle} raycast={noRaycast} dispose={null} />)}
    </group>
  );
}
