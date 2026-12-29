import { sum, type Board, type Tally } from "./types.ts";

export type Chapter = {
  n: number;
  theme: string;
  start: number;
  kept: number;
  lost: number;
  unbet: number;
  bonus: number;
  skipped: boolean;
  tally?: Tally;
};

// Follow physical pieces, not the monetary prize. The seal is applied
// after the final wager, so it must never look like pieces fell upwards.
export function chronicle(g: Board) {
  const chapters: Chapter[] = [];
  const start = g.history[0]?.tally?.total ?? 50;
  let bank = start,
    unbet = 0,
    unknown = 0,
    bonus = 0;
  for (const r of g.history) {
    // Rooms already open during the update only have totals for earlier
    // turns. The final board itself always contains the last distribution.
    const tally =
      r.tally ??
      (r.n === g.n && g.phase === "end"
        ? {
            total: g.total,
            question: g.question,
            options: g.options,
            piles: g.piles,
            correct: g.correct,
            fact: g.fact,
          }
        : undefined);
    const before = tally?.total ?? bank;
    const kept = tally?.piles[tally.correct] ?? Math.min(before, r.saved);
    const lost = before - kept;
    const left = tally ? before - sum(tally.piles) : 0;
    const extra = r.saved - kept;
    if (!tally) unknown += lost;
    chapters.push({
      n: r.n,
      theme: r.theme,
      start: before,
      kept,
      lost,
      unbet: left,
      bonus: extra,
      skipped: false,
      tally,
    });
    bank = kept;
    unbet += left;
    bonus += extra;
    if (r.skip && r.n < g.n) {
      chapters.push({
        n: r.n + 1,
        theme: "Sautée",
        start: kept,
        kept,
        lost: 0,
        unbet: 0,
        bonus: 0,
        skipped: true,
      });
    }
  }
  return {
    chapters,
    start,
    kept: bank,
    lost: start - bank,
    fallen: start - bank - unbet - unknown,
    unbet,
    unknown,
    bonus,
  };
}
