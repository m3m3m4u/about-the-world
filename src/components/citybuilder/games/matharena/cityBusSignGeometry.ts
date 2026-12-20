import type { BufferGeometry } from "three";
import { drawCityLettering } from "@/components/arena/cityModelLettering.mjs";
import { coloredGeometry } from "./cityColoredGeometry";
import type { BusModel } from "./cityTransit";

const signs = new Map<string, BufferGeometry>();

export function getBusSignGeometry(model: BusModel, line: number) {
  const key = `${model}:${line}`;
  const cached = signs.get(key);
  if (cached) return cached;

  const { box, finish } = coloredGeometry();
  const city = model === "cityBus";
  const route = String(line);
  const tint = city ? "#ffd68a" : "#ffe7bb";
  const label = city ? "STADT" : "REGION";

  function sign(x: number, y: number, z: number, yaw: number, width: number, height: number, destination?: string) {
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const badgeWidth = destination ? width * 0.30 : width;
    const badgeCenter = -width / 2 + badgeWidth / 2;
    const place = (color: string, right: number, up: number, forward: number, w: number, h: number, d: number) => {
      box(color, x + right * cos + forward * sin, y + up, z - right * sin + forward * cos, w, h, d, yaw);
    };
    place(city ? "#3e595b" : "#725238", 0, 0, 0, width, height, 0.009);
    place("#162327", 0, 0, 0.005, width - 0.010, height - 0.010, 0.004);
    if (destination) place(tint, -width / 2 + badgeWidth, 0, 0.008, 0.002, height * 0.55, 0.002);
    const stroke = (offset: number) => (color: string, dx: number, dy: number, w: number, h: number) => {
      place(color, dx + offset, dy, 0.009, w, h, 0.003);
    };
    const digitsWidth = Math.min(badgeWidth * 0.78, (route.length * 4 - 1) * height * 0.135);
    drawCityLettering(stroke(badgeCenter), route, tint, digitsWidth, height * 0.68);
    if (destination) drawCityLettering(stroke(badgeWidth / 2), destination, tint, width - badgeWidth - 0.018, height * 0.53);
  }

  sign(0, city ? 0.427 : 0.251, city ? 0.766 : 0.791, 0, city ? 0.315 : 0.277, 0.058, label);
  sign(0, city ? 0.426 : 0.294, city ? -0.744 : -0.793, Math.PI, 0.112, 0.063);
  for (const side of [-1, 1]) {
    sign(side * (city ? 0.286 : 0.290), city ? 0.424 : 0.263, city ? 0.279 : -0.025, side * Math.PI / 2,
      city ? 0.263 : 0.276, city ? 0.039 : 0.049, label);
  }
  const geometry = finish();
  signs.set(key, geometry);
  return geometry;
}
