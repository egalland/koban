import type { Call } from "./opening.ts";
import type { Carry } from "./gesture.ts";
import type { Board, Point, View } from "./types.ts";
import { freeIds } from "./coins.ts";
export type Box = { x: number; y: number; w: number; h: number };
export type Location = { x: number; y: number };
export type Pick = {
  index: number;
  pointer: number;
  start: Location;
  grip: string;
  ids: number[];
  point: Point;
  moved: boolean;
  pending: boolean;
};
export type Field = { view: View; local: Pick | null; hover: number; carrying?: Carry[] };
export type Slot = Location & { w: number; angle: number; layer: number };
export type CoinPose = Slot & { id: number; float: number; tilt: number; face: number; shade: number };
export type Frame = {
  occupied?: boolean[];
  call?: Call;
  focus?: number;
  doors: number[];
  winning: number;
  coins: CoinPose[];
  time: number;
  emphasis: number;
  hover: number;
};
export type Draw = {
  resize: (width: number, height: number, pits: Box[], bank: Box | undefined, ratio: number) => void;
  render: (frame: Frame) => void;
  close: () => void;
};
export const clip = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));
export const cell = (x: number, y: number) =>
  Math.floor(clip(x, 0, 0.9999) * 5) + 5 * Math.floor(clip(y, 0, 0.9999) * 3);
export const zoneId = (z: string) =>
  z === "bank" || z === "gold" ? -1 : /^tray[0-3]$|^option[0-3]$/.test(z) ? Number(z.slice(-1)) : -2;
export const box = (r: DOMRect, origin?: DOMRect): Box => ({
  x: r.x - (origin?.x || 0),
  y: r.y - (origin?.y || 0),
  w: r.width,
  h: r.height,
});
export function rested(g: Board, id: number, rect: Box): Slot {
  const { zone, slot } = g.pieces[id];
  if (zone < 0) {
    const lane = rect.w / 10;
    const width = Math.min(lane * 0.473, rect.h * 0.373);
    const layer = id % 5,
      k = layer - 2;
    return {
      x: rect.x + lane * (slot + 0.5) + width * k * 0.199,
      y: rect.y + rect.h * 0.5 + width * k * 0.144,
      w: width,
      angle: -0.177 - k * 0.046,
      layer,
    };
  }
  let layer = 0;
  for (let i = 0; i < id; i++) if (g.pieces[i].zone === zone && g.pieces[i].slot === slot) layer++;
  const w = Math.min(rect.w * 0.13, rect.h * 0.241);
  const x = rect.x + rect.w * (0.163 + (slot % 5) * 0.169) + layer * w * 0.036;
  const y = rect.y + rect.h * (0.265 + Math.floor(slot / 5) * 0.255) - layer * w * 0.054;
  return { x, y, w, angle: 0.166 * Math.sin(id * 5.31) - 0.2, layer: Math.floor(slot / 5) * 5 + layer };
}
// The top of a stack wins a hit. In empty space take the closest free stack,
// so even small coins stay easy to catch with a thumb.
export function hit(g: Board, zone: number, x: number, y: number, rect: Box) {
  const candidates = freeIds(g, zone).map((id) => {
    const a = rested(g, id, rect);
    const dx = x - a.x,
      dy = y - a.y;
    const rx = dx * Math.cos(a.angle) - dy * Math.sin(a.angle);
    const ry = dy * Math.cos(a.angle) + dx * Math.sin(a.angle);
    const d = Math.hypot(rx, ry * 0.603) / a.w;
    return { id, d, layer: a.layer };
  });
  const inside = candidates.filter((c) => c.d <= 0.536).sort((a, b) => b.layer - a.layer || a.d - b.d);
  return inside[0]?.id ?? candidates.sort((a, b) => a.d - b.d)[0]?.id;
}
