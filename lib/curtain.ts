import { curtainRise } from "./victory.ts";
import type { Board } from "./types.ts";
import type { Acting } from "./lines.ts";

// Same register in solo and in a team. These short asides fit over the
// question. The accountant's line is always separate from the punchline.
export const curtainWords = {
  last: [
    "Une seule ! Pas un geste…",
    "Ouf… Il en reste une !",
    "Celle-là, je la couve !",
    "Une dernière irréductible !",
    "Une pièce… et on respire !",
  ],
  guard: ["Elle est encore là !", "Increvable, cette pièce !", "Bravo, petite !"],
  clean: [
    "Tout sauvé ! Chapeau !",
    "Chou blanc pour les trappes !",
    "Même pas une miette !",
    "Pas une de perdue !",
    "Ah ! Du grand art !",
  ],
  chain: ["Encore un sans-faute !", "Deux de suite ! Mes respects !", "Ça devient une habitude !"],
  escape: ["Hé ! Une fugueuse !", "Il en manque une…", "Une seule de perdue !"],
  half: ["Pile la moitié !", "On a coupé la poire en deux !", "Moitié pour nous !"],
  heavy: [
    "Aïe… J’ai mal au coffre !",
    "Je recompte, hein ?",
    "Ça fait cher, la leçon !",
    "Ouh… Ma pauvre moustache !",
  ],
  saved: ["On sauve les meubles !", "Le thé sera sans sucre !", "Ouf… On s’en tire !"],
  bust: [
    "Ah… Ça résonne !",
    "Rendez-moi mon or !",
    "Même pas la poussière ?",
    "Je n’entends plus rien…",
    "Quelqu’un a une corde ?",
  ],
  tardy: ["On attendait le printemps ?", "Il fallait miser, voyons !"],
  duet: ["Ah, ce duo !", "À deux, c’est du grand art !", "Duo de choc !"],
  team: ["Quel travail d’équipe !", "Tous ensemble ! Bravo !", "Une vraie armée !"],
  snatch: ["Sauvée au dernier souffle !", "Sur le fil du sabre !", "Juste à temps !"],
  win: ["Victoire ! Je m’incline.", "Du thé pour tout le monde !", "Place aux champions !"],
  double: ["Deux coffres ! Mes reins…", "Et hop ! Le double !", "Il va falloir deux porteurs !"],
  jackpot: ["Un demi-million !", "Cinq cent mille ! Bravo !", "Un demi-million… Porteur !"],
} as const;
export type Finale = keyof typeof curtainWords;
export const intonation: Record<Finale, Acting> = {
  last: "murmur",
  guard: "coin",
  clean: "rally",
  chain: "approve",
  escape: "aside",
  half: "challenge",
  heavy: "sigh",
  saved: "present",
  bust: "wonder",
  tardy: "challenge",
  duet: "approve",
  team: "rally",
  snatch: "wonder",
  win: "salute",
  double: "rally",
  jackpot: "wonder",
};

export type Curtain = {
  kind: Finale;
  // Tray to follow, and the moment the coins start falling, relative to the reveal.
  focus: number;
  impact: number;
  // Stage seats, left to right. No account data is attached to a gesture.
  players: number[];
  amplitude: number;
  variant: number;
  outcome?: "win" | "loss";
};

type Tally = Pick<Board, "history" | "total" | "piles" | "correct" | "n" | "won">;
export type Hands = Record<number, { by: string; late: boolean }>;
export function situation(g: Tally, count = 0, rescue = false): Finale {
  const saved = g.piles[g.correct];
  if (!saved) return g.piles.some(Boolean) ? "bust" : "tardy";
  if (g.n === 8 && g.won > saved) return g.won === 100 ? "jackpot" : "double";
  if (g.n === 8) return "win";
  if (saved === 1) return g.total === 1 ? "guard" : "last";
  if (rescue && saved >= g.total * 0.6) return "snatch";
  if (saved === g.total && count >= 2) return count === 2 ? "duet" : "team";
  if (saved === g.total) {
    const previous = g.history.at(-1);
    return previous?.skip ? "chain" : "clean";
  }
  if (saved === g.total - 1) return "escape";
  if (saved * 2 === g.total) return "half";
  return saved <= g.total * 0.35 ? "heavy" : "saved";
}

const odds: Record<Finale, number> = {
  last: 0.88,
  guard: 0.65,
  clean: 0.62,
  chain: 0.78,
  escape: 0.62,
  half: 0.49,
  heavy: 0.59,
  saved: 0.29,
  bust: 0.55,
  tardy: 0.38,
  duet: 0.71,
  team: 0.72,
  snatch: 0.74,
  win: 0.68,
  double: 0.79,
  jackpot: 0.91,
};

// Run once, in the same room update that seals the result. A reconnect
// reads that draw. No target, line or mood is staged before the doors move.
type PresenterTable = Tally & Pick<Board, "taunt" | "pieces"> & { said?: string[]; placements?: Hands };
function castResult(g: PresenterTable, seats: readonly { id: string }[], random: () => number) {
  // A coin belongs to the last player to change its tray. A lift alone
  // (or a cancelled drag) never becomes a contribution.
  const credit = new Map<string, number>();
  let rescued = 0;
  g.pieces.forEach((piece, id) => {
    const placement = g.placements?.[id];
    if (piece.zone !== g.correct || !placement) return;
    if (placement.late) rescued++;
    credit.set(placement.by, (credit.get(placement.by) || 0) + 1);
  });
  const players = seats
    .map(({ id }, index) => ({
      seat: seats.length < 2 ? 0 : (index * 2) / (seats.length - 1) - 1,
      count: credit.get(id) || 0,
    }))
    .filter((p) => p.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((p) => p.seat);
  const kind = situation(g, players.length, rescued > 0 && rescued * 2 >= g.piles[g.correct]);
  let amount = 0,
    index = -1;
  for (const [i, n] of g.piles.entries())
    if (i !== g.correct && n > amount) {
      amount = n;
      index = i;
    }
  const first = index === -1 ? (g.correct === 0 ? 1 : 0) : index;
  const saved = g.piles[g.correct];
  const cue: Curtain = {
    kind,
    focus: (index === -1 ? g.correct : index) / Math.max(g.piles.length - 1, 1),
    // The triumphant upswing peaks just as the proclamation appears.
    impact: g.n === 8 && saved ? curtainRise / 1000 - 0.27 : 0.274 + first * 0.138,
    players,
    amplitude: saved === g.total ? 0.9 + (0.1 * saved) / 50 : 0.57 + 0.43 * (1 - saved / g.total),
    variant: Math.floor(random() * 4),
  };

  if (!saved || g.n === 8) cue.outcome = saved ? "win" : "loss";
  return cue;
}
// Optional asides can be skipped. The physical response is independent
// of their cooldown and always uses the same placements in every client.
function aside(g: PresenterTable, at: number, kind: Finale, random: () => number) {
  const recent = g.history.slice(-2);
  if (g.taunt && at - g.taunt.at < 5350) return;
  if (recent.length === 2 && recent.every((h) => h.encore)) return;
  if (g.history.filter((h) => h.encore).length >= (g.n === 8 ? 4 : 3)) return;

  const previous = recent.at(-1)?.encore;
  if (random() >= odds[kind] * (previous === kind ? 0.35 : previous ? 0.73 : 1)) return;
  const lines: readonly string[] = curtainWords[kind];
  const fresh = lines.filter((text) => !g.said?.includes(text));
  const options = fresh.length ? fresh : lines.filter((text) => text !== g.said?.[0]);
  const text = options[Math.floor(random() * options.length)];

  return text;
}
export function stageResult(
  g: PresenterTable,
  at: number,
  seats: readonly { id: string }[],
  random = Math.random,
) {
  const cue = castResult(g, seats, random);
  const text = aside(g, at, cue.kind, random);
  if (!text && !cue.outcome) cue.amplitude *= 0.811;
  return { cue, text };
}
export function drawCurtain(
  g: PresenterTable,
  at: number,
  seats: readonly { id: string }[],
  random = Math.random,
) {
  const { cue, text } = stageResult(g, at, seats, random);
  return text ? { cue, text } : undefined;
}
