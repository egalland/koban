import type { Board } from "./types.ts";
import { taunts, type Mischief } from "./banter.ts";
import { lineKey } from "./lines.ts";

// Only the referee remembers who returned what. Clear the movement log at
// each new question. Only the line budget and its recent history persist.
export type Memory = {
  lines: string[];
  last: number;
  lastKind: Mischief;
};
type Watch = {
  tried: Mischief[];
  switches: number;
  last?: { who: string; to: number; at: number };
  returns: Record<number, { from: number; at: number }>;
  shortcut?: { who: string; from: number; at: number };
};
export type Backstage = { memory?: Memory; watch?: Watch };
type Table = Pick<Board, "taunt" | "until" | "piles" | "total" | "round" | "n"> & Backstage;
type Deposit = { who: string; ids: number[]; from: number; to: number; at: number };
const chance = { sweep: 56, late: 79, shuffle: 34, split: 30, undo: 27, duo: 40 };
const ticket = (s: string) => parseInt(lineKey(s), 36);

function react(g: Table, at: number, kind: Mischief) {
  const tried = g.watch!.tried;
  if (tried.includes(kind)) return;
  tried.push(kind);
  const recent = g.memory;
  // A given situation gets only one draw, including when a player spams
  // a button. Rolling in the room keeps the whole team on the same line.
  const odds = chance[kind] * (recent?.lastKind === kind ? 0.64 : 1);
  if (ticket("chambrage:" + g.round + ":" + kind) % 100 >= odds) return;
  const lines = recent?.lines ?? [];
  const choices = taunts[kind].filter((text) => !lines.includes(text));
  const text = choices[ticket("plique:" + g.round) % choices.length];
  g.taunt = { at, kind, text };
  g.memory = { lastKind: kind, last: at, lines: [...lines, text] };
}

function watching(g: Table, at: number) {
  if (
    g.n === 8 ||
    g.taunt ||
    !g.until ||
    at >= g.until ||
    (g.memory && (g.memory.lines.length >= 3 || at - g.memory.last < 15000))
  )
    return;
  return (g.watch ??= { tried: [], switches: 0, returns: {} });
}

// A reset can affect several trays at once. Preserve the actual origin of
// each coin, including when the reset is followed by a last-second shortcut.
export function observeReset(g: Table, pieces: Board["pieces"], at: number) {
  const placed = pieces.flatMap(({ zone }, id) => (zone < 0 ? [] : [{ from: zone, id }]));
  if (!placed.length) return;
  const w = watching(g, at);
  if (!w) return;
  for (const { id, from } of placed) w.returns[id] = { from, at };
  delete w.last;
  delete w.shortcut;
  if (g.until - at > 4000 && placed.length >= Math.max(2, g.total / 2)) react(g, at, "undo");
}

// Called only after settle has committed an actual change of zone.
// Neither the right answer nor the money saved is accessible here.
export function observeDeposit(g: Table, { who, ids, from, to, at }: Deposit) {
  if (from === to || !ids.length) return;
  const w = watching(g, at);
  if (!w) return;
  const previous = w.last;
  if (to < 0) {
    for (const id of ids) w.returns[id] = { from, at };
    w.shortcut = { who, from, at };
    delete w.last;
    if (g.until - at > 4000 && ids.length >= Math.max(2, g.total / 2) && g.piles.every((n) => !n))
      react(g, at, "undo");
    return;
  }
  w.last = { who, to, at };
  const returning = ids.some((id) => {
    const back = w.returns[id];
    return back && back.from !== to && at - back.at <= 4500;
  });
  const shortcut = w.shortcut;
  const changed =
    from >= 0 ||
    returning ||
    (shortcut && shortcut.who === who && shortcut.from !== to && at - shortcut.at <= 2400);
  for (const id of ids) delete w.returns[id];
  if (shortcut?.who === who) delete w.shortcut;
  if (changed) w.switches++;
  if (changed && g.until - at <= 4000) return react(g, at, "late");
  if (from === -1 && ids.length === g.total && g.total > 1) return react(g, at, "sweep");
  if (g.until - at <= 4000) return;
  if (previous && previous.who !== who && previous.to === to && at - previous.at <= 950)
    return react(g, at, "duo");
  if (changed && w.switches >= 3) return react(g, at, "shuffle");
  if (g.total >= 4 && g.piles.filter((n) => n === g.total / 2).length === 2) react(g, at, "split");
}
