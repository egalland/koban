import type { Box, CoinPose } from "./placement.ts";

// Lighting cues use only the public phase. A bet must never disclose
// which door will stay up. The verdict tint is available after the drop.
export function lightCue(phase: string, mood = 0) {
  switch (phase) {
    case "welcome":
      return { night: 0.03, lamps: 0.64, suspense: 0, victory: 0 };
    case "lobby":
    case "theme":
      return { night: 0.41, lamps: 0.87, suspense: 0, victory: 0 };
    case "think":
      return { night: 0.54, lamps: 1, suspense: 0, victory: 0 };
    case "bet":
      return { night: 0.73, lamps: 1.13, suspense: 0, victory: 0 };
    case "suspense":
      return { night: 1, lamps: 1.28, suspense: 1, victory: 0 };
    case "answer":
    case "end": {
      if (mood < -0.48) return { night: 0.94, lamps: 0.68, suspense: 0, victory: -1 };
      const share = Math.max(0, Math.min(1, (mood + 0.25) / 0.67));
      return {
        night: 0.73 - 0.57 * share,
        lamps: 0.93 + 0.49 * share,
        suspense: 0,
        victory: 0.14 + 0.86 * share,
      };
    }
    default:
      return { night: 0.4, lamps: 0.83, suspense: 0, victory: 0 };
  }
}
export const easeLight = (from: number, to: number, dt: number, still: boolean) =>
  still ? to : from + (to - from) * (1 - Math.exp(-4.3 * Math.max(0, dt)));
export const bloomSize = (width: number, height: number) => {
  const d = Math.min(0.25, Math.sqrt(60000 / Math.max(1, width * height)));
  return [Math.max(1, Math.floor(width * d)), Math.max(1, Math.floor(height * d))] as const;
};
export function sweep(t: number) {
  const elapsed = t % 8.64;
  // One narrow glimmer across all the stacks, separated by a long rest.
  return elapsed < 2.22 ? -0.18 + 1.36 * (elapsed / 2.22) : 1.18;
}

// Oblique orthographic projection of a reflected coin onto its local
// lacquer. Clip against the inside of that particular rim, not the UI.
export function reflection(
  k: Omit<CoinPose, "id">,
  doors: readonly Box[],
  angles: readonly number[],
  tray?: Box,
) {
  if (k.shade < 0.78 || k.w < 2) return;
  const inside = (r: Box) => k.x >= r.x && k.x < r.x + r.w && k.y >= r.y && k.y < r.y + r.h;
  const index = doors.findIndex(inside);
  const plane = index < 0 ? tray : doors[index];
  if (!plane || (index < 0 && (!inside(plane) || k.float < 0.05)) || (index >= 0 && angles[index] > 0.02))
    return;
  const inset =
    index < 0
      ? Math.min(5, plane.w / 120, plane.h * 0.061) * 1.95
      : Math.max(2.2, Math.min(plane.w / 52, plane.h / 19, 6)) * 2.04;
  const depth = (0.34 + 0.054 * Math.min(k.layer, 5) + k.float * 0.54) * k.w;
  return {
    left: plane.x + inset,
    top: plane.y + inset,
    right: plane.x + plane.w - inset,
    bottom: plane.y + plane.h - inset,
    x: k.x - 0.16 * depth,
    y: k.y + depth,
    opacity: (0.286 - 0.026 * Math.min(k.layer, 5)) * (1 - 0.05 * k.float),
  };
}

// A repeatable micro-surface for the finely brushed metal and lacquer.
// RG encode slopes, B encodes the grain and A the local micro-roughness.
export function grainMap(n = 256) {
  const data = new Uint8Array(n * n * 4),
    relief = new Float32Array(n * n);
  let seed = 1709;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const wrap = (v: number) => ((v % n) + n) % n;
  const cell = (x: number, y: number) => wrap(y) * n + wrap(x);
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const tau = 2 * Math.PI;
  for (let y = 0; y < n; y++) {
    const line = rand();
    for (let x = 0; x < n; x++) {
      const u = (x / n) * tau,
        v = (y / n) * tau;
      const rings = Math.sin(v * 11 + 0.36 * Math.sin(2 * u + v) + 0.8 * Math.sin(3 * v + Math.sin(u)));
      const grain =
        0.52 * rings +
        0.21 * Math.sin(v * 82 + 1.81 * rings + Math.sin(u * 2)) +
        0.32 * (line - 0.5) +
        0.46 * (rand() - 0.5);
      const i = cell(x, y);
      data[4 * i + 2] = byte(129 + grain * 101);
      data[4 * i + 3] = byte(123 + 50 * grain + 41 * (rand() - 0.5));
      relief[i] = 0.134 * (rand() - 0.5) + grain * 0.071;
    }
  }
  for (let i = 0; i < 320; i++) {
    const x = rand() * n,
      y = rand() * n;
    const length = 3 + rand() ** 3 * 40,
      angle = rand() > 0.24 ? 0.22 * (rand() - 0.5) : rand() * tau;
    for (let j = 0; j < length; j++) {
      const w = cell(Math.floor(x + j * Math.cos(angle)), Math.floor(y + j * Math.sin(angle)));
      const cut = Math.sin((Math.PI * j) / length) * (0.17 + 0.18 * rand());
      relief[w] -= cut;
      data[w * 4 + 3] = byte(data[w * 4 + 3] + cut * 230);
    }
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = cell(x, y) * 4;
      data[i] = byte(128 + (relief[cell(x - 1, y)] - relief[cell(x + 1, y)]) * 224);
      data[i + 1] = byte(128 + (relief[cell(x, y - 1)] - relief[cell(x, y + 1)]) * 224);
    }
  return data;
}
