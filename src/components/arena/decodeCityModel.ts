import { gunzipSync } from "three/addons/libs/fflate.module.js";

const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) {
    value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
  }
  return value;
});

export function decodeCityModel(buffer: ArrayBuffer): ArrayBuffer {
  const bytes = new Uint8Array(buffer);
  // Some hosts have already decoded the gzip Content-Encoding.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return buffer;
  if (bytes.length < 18) throw new Error("Truncated city model");

  const data = gunzipSync(bytes);
  const footer = new DataView(buffer, bytes.length - 8);
  let crc = 0xffffffff;
  for (const byte of data) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];

  // fflate inflates the data without verifying the gzip checksum. A malformed
  // model can otherwise load with scrambled vertices that cover the scene.
  if (((crc ^ 0xffffffff) >>> 0) !== footer.getUint32(0, true) || data.byteLength !== footer.getUint32(4, true)) {
    throw new Error("Damaged city model");
  }
  return data.buffer as ArrayBuffer;
}
