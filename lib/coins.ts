import type { Board, Person, Point, Piece } from "./types.ts";
import { handful } from "./heap.ts";
export const GRIP_MS = 7200;
export const validSize = (n: number) => [1, 5, 10, 50].includes(n);
export const validZone = (g: Board, n: number) => Number.isInteger(n) && n >= -1 && n < g.piles.length;
export const slots = 15;
export function bank(total: number) {
  return Array.from({ length: total }, (_, i): Piece => ({ zone: -1, slot: Math.floor(i / 5) }));
}

// Older rooms retain their piles during a rolling deployment. Assign the
// physical IDs once, with the original values and the original seal.
export function hydrate(g: Board) {
  let changed = false;
  if (!g.pieces || g.pieces.length !== g.total) {
    g.pieces = bank(g.total);
    let i = 0;
    for (const [zone, n] of g.piles.entries()) {
      for (let j = 0; j < n; j++) g.pieces[i++] = { zone, slot: defaultSlot(j) };
    }
    changed = true;
  }
  if (!g.hands) {
    g.hands = [];
    changed = true;
  }
  if (g.pieces.some((p) => p.zone >= 0 && !p.heap)) {
    for (const zone of g.piles.keys()) {
      const floor = g.pieces.flatMap((p) => (p.zone === zone && p.heap ? [p.heap] : []));
      g.pieces.forEach((p, id) => {
        if (p.zone === zone && !p.heap) p.heap = handful(g.round, zone, floor, p.slot)(id);
      });
    }
    changed = true;
  }
  if (typeof g.fixed !== "boolean") g.fixed = false;
  return changed;
}
export function readyHand(g: Board, people: Person[], t: number) {
  const init = hydrate(g);
  const before = g.hands.length;
  g.hands =
    g.phase === "bet" ? g.hands.filter((h) => h.expires > t && people.some((p) => p.id === h.player)) : [];
  return init || before !== g.hands.length;
}
export function renew(g: Board, p: Person, point: Point | null, t: number) {
  const hand = g.hands.find((h) => h.player === p.id);
  if (!hand || !point || hand.grip !== point.grip || t >= hand.expires) return false;
  if (hand.expires - t < GRIP_MS * 0.56) {
    hand.point = point;
    hand.expires = t + GRIP_MS;
    return true;
  }
  return false;
}
export function freeIds(g: Board, from: number) {
  const busy = new Set(g.hands.flatMap((h) => h.ids));
  return g.pieces.flatMap((p, i) => (p.zone === from && !busy.has(i) ? [i] : []));
}
export function pickCoins(g: Board, from: number, size: number, id?: number) {
  const ids = freeIds(g, from);
  if (id !== undefined && !ids.includes(id)) return [];
  const piece = g.pieces[id ?? ids[0]];
  if (!piece) return [];
  if (piece.heap) {
    const [x, y] = piece.heap;
    const score = (other: number) => {
      if (other === id) return -1;
      const [u, v, order] = g.pieces[other].heap!;
      return id === undefined ? -order : ((u - x) * 2.2) ** 2 + (v - y) ** 2;
    };
    return ids.sort((a, b) => score(a) - score(b)).slice(0, g.n === 8 ? g.total : size);
  }
  const order = (other: number) => {
    const p = g.pieces[other];
    if (other === id) return -100;
    const cell =
      from === -1
        ? Math.abs(p.slot - piece.slot)
        : Math.abs((p.slot % 5) - (piece.slot % 5)) +
          Math.abs(Math.floor(p.slot / 5) - Math.floor(piece.slot / 5));
    return cell * 100 - other;
  };
  return ids.sort((a, b) => order(a) - order(b)).slice(0, g.n === 8 ? g.total : size);
}
function defaultSlot(i: number) {
  return [7, 6, 8, 2, 12, 1, 3, 11, 13, 5, 9, 0, 4, 10, 14][Math.floor(i / 5) % slots];
}
export function settle(g: Board, ids: number[], to: number, slot?: number, point?: Point | null) {
  // Compute an entire replacement before committing. A rejected drop never
  // removes money from either the original position or a player's hand.
  const next = g.pieces.slice();
  const taken = new Set(ids);
  let count = next.reduce((n, p, i) => n + (p.zone === to && !taken.has(i) ? 1 : 0), 0);
  const start = slot !== undefined && Number.isInteger(slot) && slot >= 0 && slot < slots ? slot : -1;
  const land =
    to < 0
      ? null
      : handful(
          g.round,
          to,
          next.flatMap((p, id) => (p.zone === to && p.heap && !taken.has(id) ? [p.heap] : [])),
          start,
          point,
        );
  // Keep the old 15-sector address for open tabs from before the update.
  // It no longer limits the shape, height or location of the actual heap.
  const cells = Array.from({ length: slots }, (_, i) => i);
  if (start >= 0) {
    const dist = (i: number) =>
      Math.abs((i % 5) - (start % 5)) + Math.abs(Math.floor(i / 5) - Math.floor(start / 5)) * 1.4;
    cells.sort((a, b) => dist(a) - dist(b));
  }
  const stack = cells.map(
    (i) => next.filter((p, j) => p.zone === to && p.slot === i && !taken.has(j)).length,
  );
  for (const id of ids) {
    let cell = defaultSlot(count++);
    if (to >= 0) {
      const index = start < 0 ? cells.indexOf(cell) : 0;
      const chosen = stack[index] < 5 ? index : stack.findIndex((n) => n < 5);
      if (chosen >= 0) {
        cell = cells[chosen];
        stack[chosen]++;
      }
    }
    next[id] = land ? { zone: to, slot: cell, heap: land(id) } : { zone: -1, slot: Math.floor(id / 5) };
  }
  const piles = g.piles.map(() => 0);
  for (const piece of next) if (piece.zone >= 0) piles[piece.zone]++;
  if (piles.every(Boolean)) return "Garde au moins une trappe vide.";
  g.pieces = next;
  g.piles = piles;
  if (g.n <= 4 && g.seal) {
    if (!piles[g.on]) g.fixed = false;
    if (!g.fixed) g.on = piles.some(Boolean) ? piles.indexOf(Math.max(...piles)) : -1;
  }
}
export function pointOf(point?: Point | null): Point | null {
  if (
    !point ||
    typeof point.zone !== "string" ||
    !/^([a-z0-9-]{1,14})$/.test(point.zone) ||
    ![point.x, point.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1)
  )
    return null;
  return {
    zone: point.zone,
    x: +point.x.toFixed(4),
    y: +point.y.toFixed(4),
    drag: Number.isInteger(point.drag) && point.drag! > 0 && point.drag! <= 50 ? point.drag : 0,
    grip: typeof point.grip === "string" && point.grip.length <= 40 ? point.grip : undefined,
  };
}
